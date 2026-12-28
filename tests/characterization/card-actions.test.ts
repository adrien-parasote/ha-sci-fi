// @vitest-environment happy-dom
/**
 * What every button of every card does: the services it calls, the events it sends out, and the
 * lines of the outline it changes. Each button is pressed on a card drawn for it alone, one that is
 * disabled said so.
 */
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import '../../src/sci-fi.js';

import {
  type Card,
  type Workbench,
  cards,
  changedLines,
  drawn,
  mount,
  setUpPage,
  settle,
  text,
} from './workbench-page.js';

const EVENTS = [
  'hass-action',
  'hass-more-info',
  'hass-navigate',
  'location-changed',
];

function deepButtons(root: Element | ShadowRoot): HTMLElement[] {
  return [...root.querySelectorAll('*')].flatMap((el) => [
    ...(el.localName === 'button' || el.getAttribute('role') === 'button'
      ? [el as HTMLElement]
      : []),
    ...(el.shadowRoot ? deepButtons(el.shadowRoot) : []),
  ]);
}

function nameOf(button: HTMLElement): string {
  return button.getAttribute('aria-label') ?? button.title ?? text(button);
}

interface Page {
  readonly el: Card;
  readonly done: string[];
}

async function draw(
  card: Workbench,
  scenario: Record<string, unknown>
): Promise<Page> {
  document.body.replaceChildren();
  const done: string[] = [];
  const el = await mount(card, scenario, {
    callService: async (domain: string, service: string, data: unknown) => {
      done.push(`${domain}.${service} ${JSON.stringify(data)}`);
      return {};
    },
  });
  for (const name of EVENTS) {
    el.addEventListener(name, (event) =>
      done.push(`${name} ${JSON.stringify((event as CustomEvent).detail)}`)
    );
  }
  return {el, done};
}

async function everyAction(
  card: Workbench,
  scenario: Record<string, unknown>
): Promise<string> {
  const {el} = await draw(card, scenario);
  const count = deepButtons(el.shadowRoot!).length;
  const lines: string[] = [];
  for (let i = 0; i < count; i++) {
    const {el: fresh, done} = await draw(card, scenario);
    const button = deepButtons(fresh.shadowRoot!)[i]!;
    const before = drawn(fresh);
    button.click();
    await settle();
    lines.push(
      `press ${i} "${nameOf(button)}"${button.hasAttribute('disabled') ? ', disabled' : ''}`,
      ...done.map((line) => `  ${line}`),
      ...changedLines(before, drawn(fresh)).map((line) => `  ${line}`)
    );
  }
  return lines.join('\n');
}

beforeEach(setUpPage);

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('what the buttons of the cards do', () => {
  it.each(cards)('%s', async (_id, card) => {
    expect(
      await everyAction(card, Object.values(card.scenarios)[0]!)
    ).toMatchSnapshot();
  });

  it('tv, switched on, with a source that carries a target', async () => {
    const [, tv] = cards.find(([id]) => id === 'tv')!;
    const sources = [
      ...(tv.config.sources as unknown[]),
      {
        name: 'Arte',
        action: 'perform-action',
        perform_action: 'media_player.play_media',
        data: {media_content_type: 'app', media_content_id: 'tv.arte.plus7'},
        target: {entity_id: 'media_player.bravia_4k_vh22'},
      },
    ];
    expect(
      await everyAction(
        {...tv, config: {...tv.config, sources}},
        tv.scenarios['netflix_active']!
      )
    ).toMatchSnapshot();
  });
});
