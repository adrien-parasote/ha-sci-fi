// @vitest-environment happy-dom
/**
 * What every button of every card does: the services it calls, the events it sends out, and the
 * lines of the outline it changes. Each button is pressed on a card drawn for it alone.
 */
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import '../../src/sci-fi.js';

import {buildMockHass} from '../../dev/modules/mock-hass.js';
import {
  type Card,
  type Workbench,
  cards,
  drawn,
  setUpPage,
  settle,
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
  const text = (button.textContent ?? '').replace(/\s+/g, ' ').trim();
  return button.getAttribute('aria-label') ?? button.title ?? text;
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
  const el = document.createElement(card.tag) as Card;
  el.setConfig(scenario._config ?? card.config);
  el.hass = {
    ...buildMockHass(scenario, 'en'),
    callService: async (domain: string, service: string, data: unknown) => {
      done.push(`${domain}.${service} ${JSON.stringify(data)}`);
      return {};
    },
  };
  for (const name of EVENTS) {
    el.addEventListener(name, (event) =>
      done.push(`${name} ${JSON.stringify((event as CustomEvent).detail)}`)
    );
  }
  document.body.appendChild(el);
  await settle();
  return {el, done};
}

function changed(before: string, after: string): string[] {
  const [a, b] = [before.split('\n'), after.split('\n')];
  const lines = [
    ...a.filter((line) => !b.includes(line)).map((line) => `- ${line.trim()}`),
    ...b.filter((line) => !a.includes(line)).map((line) => `+ ${line.trim()}`),
  ];
  return lines.length > 24
    ? [...lines.slice(0, 24), `… ${lines.length} lines`]
    : lines;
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
      `press ${i} "${nameOf(button)}"`,
      ...done.map((line) => `  ${line}`),
      ...changed(before, drawn(fresh)).map((line) => `  ${line}`)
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
});
