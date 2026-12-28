// @vitest-environment happy-dom
/** The workbench's `ha-icon` draws what it fetches: whatever the answer holds, it is an outline and never markup. */
import {afterEach, beforeAll, describe, expect, it, vi} from 'vitest';

import {registerMockHaIcon} from '../../dev/modules/ha-icon.js';

const HOSTILE = '"/></svg><img src="x" onerror="alert(1)"><svg><path d="';

/** The `ha-icon` named `icon`, once the answer to its request is drawn. */
async function draw(icon: string, answer: () => Promise<Response>) {
  const request = vi.fn(answer);
  vi.stubGlobal('fetch', request);
  const el = document.createElement('ha-icon');
  const placeholder = outline(el);
  document.body.append(el);
  el.setAttribute('icon', icon);
  await new Promise((resolve) => setTimeout(resolve));
  return {el, placeholder, request};
}

function outline(el: Element) {
  return el.shadowRoot!.querySelector('svg path')!.getAttribute('d');
}

const svgFile = (d: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`;

describe('workbench ha-icon', () => {
  beforeAll(() => registerMockHaIcon());

  afterEach(() => {
    vi.unstubAllGlobals();
    document.body.replaceChildren();
  });

  it('draws the outline of the icon it is given', async () => {
    const {el, request} = await draw('mdi:home', () =>
      Promise.resolve(new Response(svgFile('M1,2L3,4Z')))
    );
    expect(request).toHaveBeenCalledExactlyOnceWith(
      'https://unpkg.com/@mdi/svg@7.4.47/svg/home.svg'
    );
    expect(outline(el)).toBe('M1,2L3,4Z');
    expect(el.shadowRoot!.querySelectorAll('svg')).toHaveLength(1);
  });

  it('never reads a fetched outline as markup', async () => {
    const escaped = HOSTILE.replaceAll('"', '&quot;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;');
    const {el} = await draw('mdi:home', () =>
      Promise.resolve(new Response(svgFile(escaped)))
    );
    expect(el.shadowRoot!.querySelector('img')).toBeNull();
    expect(outline(el)).toBe(HOSTILE);
  });

  it.each([
    ['is refused', () => Promise.resolve(new Response('', {status: 404}))],
    ['holds no outline', () => Promise.resolve(new Response('<svg/>'))],
    ['never comes', () => Promise.reject(new Error('offline'))],
  ])('keeps the placeholder when the answer %s', async (_case, answer) => {
    const {el, placeholder} = await draw('mdi:home', answer);
    expect(placeholder).toMatch(/^M12,2A10,10/);
    expect(outline(el)).toBe(placeholder);
  });

  it.each([
    'hass:home',
    'mdi:',
    'home',
    'mdi:../../../other-package@1.0.0/x',
    'mdi:..',
    'mdi:folder/home',
    'mdi:/home',
    'mdi:%2e%2e%2fhome',
    'mdi:home?other',
  ])('asks nothing for %s, which is no mdi icon', async (icon) => {
    const {el, placeholder, request} = await draw(icon, () =>
      Promise.resolve(new Response(svgFile('M1,2Z')))
    );
    expect(request).not.toHaveBeenCalled();
    expect(outline(el)).toBe(placeholder);
  });
});
