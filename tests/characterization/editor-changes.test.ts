// @vitest-environment happy-dom
/**
 * What the card editors show, and what each of their fields and buttons writes in the config: on the
 * workbench config of the card, its lists cut to two entries (enough to tell one entry from its
 * neighbour), then on a config that holds nothing but its type.
 */
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import '../../src/sci-fi.js';

import {
  type Config,
  controls,
  cut,
  everyChange,
  fill,
  open,
  restore,
  sentWhile,
  short,
  told,
} from './editor-page.js';
import {cards, setUpPage} from './workbench-page.js';

/**
 * The bridge editor has a file of its own. Those of lights and climates repeat one field per entity of
 * the house: the tests of `tests/cards/` hold them, the place of the entity taken out included.
 */
const editors = cards.filter(
  ([id]) => id !== 'bridge' && id !== 'lights' && id !== 'climates'
);

beforeEach(setUpPage);

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('what the editors write', () => {
  it.each(editors)('%s, on the workbench config', async (_id, card) => {
    expect(
      await everyChange(card, cut(card.config) as Config)
    ).toMatchSnapshot();
  });

  it('tv, an action emptied one way or another, among others or alone', async () => {
    const [, tv] = cards.find(([id]) => id === 'tv')!;
    const kept = {action: 'navigate', navigation_path: '/kept'};
    const written: string[] = [];
    for (const custom_actions of [
      {home: kept},
      {home: kept, menu: kept},
      {enter: kept, home: kept},
    ]) {
      const config = {type: tv.config.type, custom_actions};
      const editor = await open(tv, config, []);
      for (const id of ['home', 'confirm']) {
        const field = controls(editor, 'sf-editor-action').find(
          (action) => action.getAttribute('element-id') === id
        )!;
        for (const value of [
          undefined,
          {},
          {action: 'none'},
          {action: 'more-info'},
        ]) {
          const sent = await sentWhile(editor, () => fill(field, value));
          written.push(`${id} <- ${short(value)}: ${told(config, sent)}`);
          await restore(editor, config);
        }
      }
    }
    expect(written.join('\n')).toMatchSnapshot();
  });

  it.each(editors)(
    '%s, on a config that holds only its type',
    async (_id, card) => {
      expect(
        await everyChange(card, {type: card.config.type})
      ).toMatchSnapshot();
    }
  );
});
