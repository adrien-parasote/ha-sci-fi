// @vitest-environment happy-dom
/** What the action input and the source list send, field by field, where Home Assistant's selector is absent. */
import {afterEach, describe, expect, it} from 'vitest';

import '../../src/components/editor-inputs/sf-editor-action.js';
import '../../src/components/editor-inputs/sf-editor-source-list.js';

type Input = HTMLElement & {
  value: unknown;
  label: string;
  values: unknown;
  updateComplete: Promise<unknown>;
};

async function open(
  tag: string,
  set: Record<string, unknown>
): Promise<{el: Input; sent: unknown[]}> {
  const el = Object.assign(document.createElement(tag), {
    elementId: 'it',
    label: 'It',
    ...set,
  }) as unknown as Input;
  const sent: unknown[] = [];
  el.addEventListener('input-update', (event) =>
    sent.push(structuredClone((event as CustomEvent<unknown>).detail))
  );
  document.body.appendChild(el);
  await el.updateComplete;
  return {el, sent};
}

const inside = (el: Element, selector: string): Input[] => [
  ...el.shadowRoot!.querySelectorAll<Input>(selector),
];
const type = (field: Input, value: unknown): void => {
  field.dispatchEvent(
    new CustomEvent('input-update', {
      bubbles: true,
      composed: true,
      detail: {id: '', kind: '', value},
    })
  );
};
const fields = (el: Input): unknown[] =>
  inside(el, 'sf-editor-input').map((field) => [
    field.getAttribute('label'),
    field.value,
  ]);

afterEach(() => document.body.replaceChildren());

describe('the action input', () => {
  const CALL = {
    action: 'call-service',
    service: 'light.turn_on',
    data: {entity_id: 'light.a', brightness: 3},
  };

  it.each([
    ['nothing', undefined],
    ['a service', CALL],
    ['a service with no detail', {action: 'call-service'}],
    ['a page', {action: 'navigate', navigation_path: '/a'}],
    ['a page with no path', {action: 'navigate'}],
  ])('shows the fields of %s and writes each', async (_name, value) => {
    const {el} = await open('sf-editor-action', {value});
    const wrote: unknown[] = [];
    for (const i of inside(el, 'sf-editor-input').keys()) {
      for (const typed of ['new', '']) {
        const fresh = await open('sf-editor-action', {value});
        type(inside(fresh.el, 'sf-editor-input')[i]!, typed);
        wrote.push(fresh.sent);
      }
    }
    expect({shown: fields(el), wrote}).toMatchSnapshot();
  });
});

describe('the source list', () => {
  const VALUES = [
    {name: 'One', action: 'navigate', navigation_path: '/1'},
    'HDMI 1',
    {action: 'none'},
  ];

  it('shows the name and the action of each source', async () => {
    const {el} = await open('sf-editor-source-list', {values: VALUES});
    expect({
      names: fields(el),
      actions: inside(el, 'sf-editor-action').map((action) => action.value),
    }).toMatchSnapshot();
  });

  it.each([0, 1, 2])(
    'writes the name and the action of source %i, and removes it alone',
    async (i) => {
      const wrote: unknown[] = [];
      for (const act of [
        (el: Input): void => type(inside(el, 'sf-editor-input')[i]!, 'Renamed'),
        (el: Input): void =>
          type(inside(el, 'sf-editor-action')[i]!, {
            action: 'navigate',
            navigation_path: '/new',
          }),
        (el: Input): void => inside(el, '.delete-btn')[i]!.click(),
      ]) {
        const {el, sent} = await open('sf-editor-source-list', {
          values: VALUES,
        });
        act(el);
        expect(sent).toHaveLength(1);
        wrote.push(sent[0]);
      }
      expect(wrote).toMatchSnapshot();
    }
  );

  it('adds a source, to a list or to none', async () => {
    for (const values of [VALUES, undefined]) {
      const {el, sent} = await open('sf-editor-source-list', {values});
      inside(el, '.add-btn')[0]!.click();
      expect(sent).toMatchSnapshot();
    }
  });
});
