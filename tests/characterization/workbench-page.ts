/**
 * A Home Assistant page holding one card of the workbench, or its editor, and the outline of what
 * it draws: the tags, the attributes and the texts, shadow roots included. The test imports the cards itself.
 */
import {vi} from 'vitest';

import {CARDS} from '../../dev/cards/_registry.js';
import {buildMockHass} from '../../dev/modules/mock-hass.js';
import {setLocale} from '../../src/locales/localization.js';

// The workbench dates its daily forecast when it is imported: on a Sunday, whatever the day of the run.
vi.hoisted(() =>
  vi.useFakeTimers({toFake: ['Date'], now: new Date(2026, 5, 14, 12)})
);
vi.useRealTimers();

export interface Workbench {
  readonly tag: string;
  readonly type?: string;
  readonly config: Record<string, unknown>;
  readonly scenarios: Record<string, Record<string, unknown>>;
}
export type Card = HTMLElement & {
  hass: unknown;
  updateComplete: Promise<unknown>;
  setConfig(config: unknown): void;
};

const NOW = new Date(2026, 5, 15, 12);
const SKIPPED = new Set(['STYLE', 'SCRIPT']);

/** The text an element holds, each run of white space read as one space. */
export const text = (node: Node | null | undefined): string =>
  (node?.textContent ?? '').replace(/\s+/g, ' ').trim();

/** The elements the shadow root of `el` holds for a selector. */
export const all = (el: Element, selector: string): HTMLElement[] => [
  ...el.shadowRoot!.querySelectorAll<HTMLElement>(selector),
];

function openTag(el: Element): string {
  const attributes = [...el.attributes]
    .filter(({name}) => name !== 'style')
    .map(({name, value}) =>
      value === '' ? name : `${name}="${value.replace(/\s+/g, ' ').trim()}"`
    );
  return [el.localName, ...attributes].join(' ');
}

function outline(node: Node, depth = 0): string[] {
  const pad = '  '.repeat(depth);
  if (node.nodeType === Node.TEXT_NODE) {
    const words = text(node);
    return words === '' ? [] : [`${pad}"${words}"`];
  }
  if (!(node instanceof Element) || SKIPPED.has(node.tagName.toUpperCase()))
    return [];
  const line = `${pad}<${openTag(node)}>`;
  if (node.localName === 'svg') return [line];
  const children = [...(node.shadowRoot?.childNodes ?? []), ...node.childNodes];
  return [line, ...children.flatMap((child) => outline(child, depth + 1))];
}

export const drawn = (el: Element): string => outline(el).join('\n');

/** The lines of `lines` that `others` does not hold, a line drawn twice counting twice. */
function linesMissingFrom(
  others: readonly string[],
  lines: readonly string[]
): string[] {
  const left = new Map<string, number>();
  for (const line of others) left.set(line, (left.get(line) ?? 0) + 1);
  return lines.filter((line) => {
    const count = left.get(line) ?? 0;
    left.set(line, count - 1);
    return count <= 0;
  });
}

/** What a second outline changes of a first one: `-` a line it loses, `+` a line it gains. */
export function changedLines(before: string, after: string): string[] {
  const [first, second] = [before.split('\n'), after.split('\n')];
  return [
    ...linesMissingFrom(second, first).map((line) => `- ${line}`),
    ...linesMissingFrom(first, second).map((line) => `+ ${line}`),
  ];
}

/** Changes with each test: a test cut by its time limit goes on running, on the page of the next one. */
let currentPage = {};

/** Moves the clock by five steps. A test that is over stops here, before it touches the next one or its snapshots. */
async function steps(ms: number): Promise<void> {
  const page = currentPage;
  for (let i = 0; i < 5; i++) {
    await vi.advanceTimersByTimeAsync(ms);
    if (page !== currentPage) throw new Error('This test is over');
  }
}
/** Lets the page catch up. */
export const settle = (): Promise<void> => steps(30);
/** Runs what is due now: no clock moves. */
export const now = (): Promise<void> => steps(0);

/** The card on the page, in a scenario; `parts` take the place of those of its `hass`. */
export async function mount(
  card: Workbench,
  scenario: Record<string, unknown>,
  parts: Record<string, unknown> = {}
): Promise<Card> {
  const el = document.createElement(card.tag) as Card;
  el.setConfig(scenario._config ?? card.config);
  el.hass = {...buildMockHass(scenario, 'en'), ...parts};
  document.body.appendChild(el);
  await settle();
  return el;
}

/** `ha-icon` registered, a fixed clock, no chance, in English. */
export async function setUpPage(): Promise<void> {
  currentPage = {};
  if (!customElements.get('ha-icon')) {
    customElements.define(
      'ha-icon',
      class extends HTMLElement {
        set icon(name: string) {
          this.setAttribute('icon', name);
        }
      }
    );
  }
  vi.useFakeTimers({now: NOW});
  vi.spyOn(Math, 'random').mockReturnValue(0.5);
  await setLocale('en');
}

export const cards = Object.entries(
  CARDS as unknown as Record<string, Workbench>
).filter(([, card]) => card.type !== 'iconpicker');
