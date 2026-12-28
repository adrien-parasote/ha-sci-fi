// @vitest-environment happy-dom
/**
 * What every card draws, for each scenario of the workbench: the outline of its DOM, shadow roots
 * included. `ha-icon` is registered, as on a Home Assistant page, so an `mdi:` icon is drawn by it.
 *
 * The outline keeps the tags, the attributes and the texts. It leaves out the inside of an svg,
 * the styles and Lit's comment markers, and writes `#` for a run of digits.
 */
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import '../../src/sci-fi.js';

import {cards, drawn, mount, setUpPage, settle} from './workbench-page.js';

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

/** What a scenario draws, told against the first one: `-` a line it loses, `+` a line it gains. */
function changes(first: readonly string[], lines: readonly string[]): string {
  const lost = linesMissingFrom(lines, first).map((line) => `- ${line}`);
  const gained = linesMissingFrom(first, lines).map((line) => `+ ${line}`);
  return (
    [...lost, ...gained].join('\n') || 'the same lines as the first scenario'
  );
}

beforeEach(setUpPage);

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('what the cards draw', () => {
  it('covers the eleven cards', () => {
    expect(cards).toHaveLength(11);
  });

  // The first scenario is kept whole, each other one by the lines it loses and gains against the first.
  it.each(cards)('%s', async (_id, card) => {
    let first: readonly string[] | undefined;
    for (const [name, scenario] of Object.entries(card.scenarios)) {
      const lines = drawn(await mount(card, scenario)).split('\n');
      expect(first ? changes(first, lines) : lines.join('\n')).toMatchSnapshot(
        name
      );
      first ??= lines;
      document.body.replaceChildren();
    }
  });

  it('the stove opens and closes its wear counters', async () => {
    const stove = cards.find(([id]) => id === 'stove')![1];
    const el = await mount(stove, Object.values(stove.scenarios)[0]!);
    const closed = drawn(el);
    const toggle = (): HTMLElement =>
      el.shadowRoot!.querySelector<HTMLElement>('.wear-toggle')!;
    toggle().click();
    await settle();
    expect(drawn(el)).toMatchSnapshot();
    toggle().click();
    await settle();
    expect(drawn(el)).toBe(closed);
  });

  it('the stove without a wear counter offers no such view, and without a temperature says so', async () => {
    const stove = cards.find(([id]) => id === 'stove')![1];
    const el = await mount(
      {
        ...stove,
        config: {type: stove.config.type, entity: stove.config.entity},
      },
      {
        [stove.config.entity as string]: {
          attributes: {current_temperature: undefined},
        },
      }
    );
    expect(el.shadowRoot!.querySelector('.wear-toggle')).toBeNull();
    expect(drawn(el)).toMatchSnapshot();
  });

  it('a hexagon of the floor navigation shows its floor, and tells it is the shown one', async () => {
    const lights = cards.find(([id]) => id === 'lights')![1];
    const el = await mount(lights, {});
    const floors = (): HTMLElement[] => [
      ...el.shadowRoot!.querySelectorAll<HTMLElement>('.floor-hexa'),
    ];
    const told = (): (string | null)[] =>
      floors().map((floor) => floor.getAttribute('aria-current'));
    expect(told().filter((current) => current === 'true')).toHaveLength(1);
    const other = told().indexOf(null);
    floors()[other]!.click();
    await settle();
    expect(told().map((current, i) => [i === other, current])).toEqual(
      told().map((_, i) => [i === other, i === other ? 'true' : null])
    );
  });
});
