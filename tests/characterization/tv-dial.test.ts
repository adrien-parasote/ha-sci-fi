// @vitest-environment happy-dom
/** What a finger on the volume dial of the tv card sends, and what the dial shows meanwhile. */
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import '../../src/sci-fi.js';

import {type Changes, give, now, toasts} from './plugs-page.js';
import {
  type At,
  Dial,
  FULL,
  SOUND,
  TV,
  at,
  calls,
  home,
  open,
  read,
  setUpCalls,
  tearDownCalls,
  volumes,
  wait,
} from './tv-page.js';
import {type Card, setUpPage} from './workbench-page.js';

const HALF = at(-90);
const LOUD = at(0);
const LOW = at(180);
const CENTER = at(0, 0);
const shown = (el: Card): string => read(el, '.dial-value');

async function dial(
  changes?: Changes,
  config = FULL as object
): Promise<{el: Card; finger: Dial}> {
  const el = await open({...config}, home(changes));
  return {el, finger: new Dial(el)};
}

beforeEach(async () => {
  await setUpPage();
  setUpCalls();
});
afterEach(() => {
  tearDownCalls();
  document.body.replaceChildren();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('the volume of a point of the dial', () => {
  /** The volume a press at that point sends and shows, or that it sends none. */
  const pressed = async (point: At): Promise<unknown> => {
    calls.length = 0;
    const {el, finger} = await dial();
    await finger.play('pointerdown', point);
    const [sent, ...others] = volumes();
    expect(others).toEqual([]);
    expect(shown(el)).toBe(
      sent === undefined ? '35%' : `${Math.round(sent * 100)}%`
    );
    el.remove();
    return sent ?? 'none';
  };

  it.each([
    [135, 0],
    [138, 0.01],
    [157.5, 0.08],
    [180, 0.17],
    [225, 0.33],
    [270, 0.5],
    [315, 0.67],
    [0, 0.83],
    [22.5, 0.92],
    [44, 1],
  ])('at %d degrees is %d', async (degrees, volume) => {
    expect(await pressed(at(degrees))).toBe(volume);
  });

  it.each([
    [46, 1],
    [70, 1],
    [89, 1],
    [91, 0],
    [110, 0],
    [134, 0],
  ])('in the opening, at %d degrees, is %d', async (degrees, volume) => {
    expect(await pressed(at(degrees))).toBe(volume);
  });
  it('at the middle of the opening is the loudest', async () => {
    expect(await pressed([100, 175])).toBe(1);
  });

  it.each([
    [[100, 45], 0.5],
    [[100, 45.1], 'none'],
    [[100, 0], 0.5],
    [[100, -0.1], 'none'],
    [[100, 100], 'none'],
    [[0, 0], 'none'],
    [[200, 0], 'none'],
    [[0, 200], 'none'],
    [[200, 200], 'none'],
  ] as const)('at the point %j is %s', async (point, volume) => {
    expect(await pressed(point)).toBe(volume);
  });

  it.each([{width: 0}, {height: 0}])(
    'is none on a dial with no room: %j',
    async (box) => {
      const {el} = await dial();
      const finger = new Dial(el, box);
      expect(await finger.play('pointerdown', HALF)).toBe(true);
      await finger.play('pointerup', HALF);
      expect(calls).toEqual([]);
    }
  );

  it.each([
    [{width: 0}, [0, 25]],
    [{height: 0}, [100, 0]],
  ] as const)(
    'is none on the edge a dial with no room collapsed to: %j at %j',
    async (box, edge) => {
      const {el} = await dial();
      await new Dial(el, box).play('pointerdown', edge);
      expect(calls).toEqual([]);
    }
  );
});

describe('a finger that slides on the dial', () => {
  it('sends one volume per 80 ms at most, and the last one when it leaves', async () => {
    const {el, finger} = await dial();
    await finger.play('pointerdown', LOW);
    wait(79);
    await finger.play('pointermove', HALF);
    expect(volumes()).toEqual([0.17]);
    expect(shown(el)).toBe('50%');
    wait(1);
    await finger.play('pointermove', at(-45));
    expect(volumes()).toEqual([0.17, 0.67]);
    await finger.play('pointermove', LOUD);
    expect(volumes()).toEqual([0.17, 0.67]);
    expect(shown(el)).toBe('83%');
    await finger.play('pointerup', LOUD);
    expect(volumes()).toEqual([0.17, 0.67, 0.83]);
    expect(shown(el)).toBe('35%');
  });

  it('sends the last volume once', async () => {
    const {finger} = await dial();
    await finger.play('pointerdown', HALF);
    await finger.play('pointermove', LOUD);
    await finger.play('pointermove', HALF);
    await finger.play('pointerup', HALF);
    expect(volumes()).toEqual([0.5]);
  });

  it('sends the lowest volume it kept back', async () => {
    const {finger} = await dial();
    await finger.play('pointerdown', HALF);
    await finger.play('pointermove', at(135));
    await finger.play('pointerup', at(135));
    expect(volumes()).toEqual([0.5, 0]);
  });

  it('counts the 80 ms from one gesture to the next', async () => {
    const {finger} = await dial();
    await finger.play('pointerdown', HALF);
    await finger.play('pointerup', HALF);
    await finger.play('pointerdown', LOUD);
    expect(volumes()).toEqual([0.5]);
    await finger.play('pointerup', LOUD);
    expect(volumes()).toEqual([0.5, 0.83]);
  });

  it('sends again at the end of a gesture the volume of the gesture before', async () => {
    const {finger} = await dial();
    for (let i = 0; i < 2; i++) {
      await finger.play('pointerdown', HALF);
      await finger.play('pointerup', HALF);
    }
    expect(volumes()).toEqual([0.5, 0.5]);
  });

  it('ends the same way when the browser takes the finger back', async () => {
    const {el, finger} = await dial();
    await finger.play('pointerdown', HALF);
    await finger.play('pointermove', LOUD);
    expect(await finger.play('pointercancel', LOUD)).toBe(true);
    expect(volumes()).toEqual([0.5, 0.83]);
    expect(finger.held).toEqual([]);
    await finger.play('pointermove', LOW);
    expect(volumes()).toEqual([0.5, 0.83]);
    expect(shown(el)).toBe('35%');
  });

  it('may start at the center and reach the ring', async () => {
    const {el, finger} = await dial();
    await finger.play('pointerdown', CENTER);
    expect([shown(el), ...volumes()]).toEqual(['35%']);
    await finger.play('pointermove', HALF);
    expect([shown(el), ...volumes()]).toEqual(['50%', 0.5]);
    await finger.play('pointermove', CENTER);
    expect([shown(el), ...volumes()]).toEqual(['50%', 0.5]);
  });

  it('sends nothing when it never reaches the ring', async () => {
    const {finger} = await dial();
    await finger.play('pointerdown', CENTER);
    await finger.play('pointerup', HALF);
    expect(calls).toEqual([]);
  });

  it('does nothing without a press, nor after the release', async () => {
    const {el, finger} = await dial();
    expect(await finger.play('pointermove', HALF)).toBe(false);
    expect(await finger.play('pointerup', HALF)).toBe(false);
    expect(calls).toEqual([]);
    await finger.play('pointerdown', HALF);
    await finger.play('pointerup', HALF);
    wait(80);
    expect(await finger.play('pointermove', LOUD)).toBe(false);
    expect([shown(el), ...volumes()]).toEqual(['35%', 0.5]);
  });

  it('is held by the dial from the press to the release', async () => {
    const {finger} = await dial();
    expect(await finger.play('pointerdown', HALF, 7)).toBe(true);
    expect(finger.held).toEqual([7]);
    expect(await finger.play('pointermove', HALF, 7)).toBe(true);
    expect(finger.held).toEqual([7]);
    expect(await finger.play('pointerup', HALF, 7)).toBe(true);
    expect(finger.held).toEqual([]);
  });

  it('shows its own volume while Home Assistant gives others', async () => {
    const {el, finger} = await dial();
    await finger.play('pointerdown', HALF);
    const later = home({[SOUND]: {attributes: {volume_level: 0.9}}});
    await give(el, later);
    expect(shown(el)).toBe('50%');
    await finger.play('pointerup', HALF);
    expect(shown(el)).toBe('90%');
  });

  it('is drawn when it moves as another entity of the house changes', async () => {
    const {el, finger} = await dial();
    const hall = (state: string): unknown => ({
      ...home(),
      states: {
        ...(el.hass as {states: object}).states,
        'light.hall': {state},
      },
    });
    finger.touch('pointerdown', HALF);
    el.hass = hall('on');
    await now();
    expect(shown(el)).toBe('50%');
    el.hass = hall('off');
    finger.touch('pointermove', LOUD);
    await now();
    expect(shown(el)).toBe('83%');
    finger.touch('pointerup', LOUD);
    el.hass = hall('on');
    await now();
    expect(shown(el)).toBe('35%');
  });
});

describe('two fingers on the dial', () => {
  it('leaves the volume to the first when the second only moves or leaves', async () => {
    const {el, finger} = await dial();
    await finger.play('pointerdown', HALF, 1);
    wait(80);
    expect(await finger.play('pointermove', LOUD, 2)).toBe(false);
    expect(await finger.play('pointerup', LOUD, 2)).toBe(false);
    expect([shown(el), ...volumes()]).toEqual(['50%', 0.5]);
    await finger.play('pointermove', LOW, 1);
    expect([shown(el), ...volumes()]).toEqual(['17%', 0.5, 0.17]);
  });

  it('gives the volume to the second when it presses', async () => {
    const {el, finger} = await dial();
    await finger.play('pointerdown', HALF, 1);
    wait(80);
    await finger.play('pointerdown', LOUD, 2);
    expect(await finger.play('pointermove', LOW, 1)).toBe(false);
    expect(await finger.play('pointerup', LOW, 1)).toBe(false);
    expect([shown(el), ...volumes()]).toEqual(['83%', 0.5, 0.83]);
    await finger.play('pointerup', LOUD, 2);
    expect([shown(el), ...volumes()]).toEqual(['35%', 0.5, 0.83]);
  });

  it('forgets what the first kept back when the second presses off the ring', async () => {
    const {el, finger} = await dial();
    await finger.play('pointerdown', HALF, 1);
    await finger.play('pointermove', LOUD, 1);
    await finger.play('pointerdown', CENTER, 2);
    expect(shown(el)).toBe('35%');
    await finger.play('pointerup', CENTER, 2);
    expect(volumes()).toEqual([0.5]);
  });
});

describe('a television that takes no volume', () => {
  const STATES = ['off', 'unavailable'];

  it.each(STATES)('ignores a press when it is %s', async (state) => {
    const {finger} = await dial({[TV]: {state}});
    expect(await finger.play('pointerdown', HALF)).toBe(false);
    await finger.play('pointerup', HALF);
    expect([...calls, ...finger.held]).toEqual([]);
  });

  it('takes one when it is unknown, though its buttons are disabled', async () => {
    const {el, finger} = await dial({[TV]: {state: 'unknown'}});
    await finger.play('pointerdown', HALF);
    expect([shown(el), ...volumes()]).toEqual(['---', 0.5]);
  });

  it.each(STATES)('drops the gesture when it turns %s', async (state) => {
    const {el, finger} = await dial();
    await finger.play('pointerdown', HALF);
    await finger.play('pointermove', LOUD);
    await give(el, home({[TV]: {state}}));
    wait(80);
    expect(await finger.play('pointermove', LOW)).toBe(false);
    expect(await finger.play('pointerup', LOW)).toBe(true);
    expect(volumes()).toEqual([0.5]);
    expect(finger.held).toEqual([]);
    await give(el, home());
    expect(shown(el)).toBe('35%');
  });

  it('goes on with the gesture when it is back before the release', async () => {
    const {el, finger} = await dial();
    await finger.play('pointerdown', HALF);
    await give(el, home({[TV]: {state: 'off'}}));
    await finger.play('pointermove', LOUD);
    await give(el, home());
    expect(shown(el)).toBe('50%');
    wait(80);
    await finger.play('pointermove', LOUD);
    expect(volumes()).toEqual([0.5, 0.83]);
  });

  it('sends nothing when it is lost during the gesture', async () => {
    const {el, finger} = await dial();
    await finger.play('pointerdown', HALF);
    await finger.play('pointermove', LOUD);
    await give(el, home({[TV]: null}));
    wait(80);
    expect(finger.touch('pointermove', LOW)).toBe(false);
    finger.touch('pointerup', LOW);
    await give(el, home());
    expect([shown(el), ...volumes()]).toEqual(['35%', 0.5]);
  });
});

describe('a card taken off the page during the gesture', () => {
  it('sends nothing more, and shows the volume of the house when it is back', async () => {
    const {el, finger} = await dial();
    await finger.play('pointerdown', HALF);
    await finger.play('pointermove', LOUD);
    el.remove();
    wait(80);
    expect(finger.touch('pointermove', LOW)).toBe(false);
    expect(finger.touch('pointerup', LOW)).toBe(false);
    document.body.appendChild(el);
    await now();
    expect(await finger.play('pointermove', LOW)).toBe(false);
    expect(await finger.play('pointerup', LOW)).toBe(false);
    expect([shown(el), ...volumes()]).toEqual(['35%', 0.5]);
  });

  it('takes a new gesture when it is back', async () => {
    const {el, finger} = await dial();
    await finger.play('pointerdown', HALF);
    el.remove();
    document.body.appendChild(el);
    wait(80);
    await finger.play('pointerdown', LOUD);
    expect([shown(el), ...volumes()]).toEqual(['83%', 0.5, 0.83]);
  });
});

describe('where the volume goes', () => {
  it('goes to the television when there is no volume entity', async () => {
    const {finger} = await dial({}, {});
    await finger.play('pointerdown', HALF);
    expect(volumes(TV)).toEqual([0.5]);
  });

  it('says why Home Assistant refuses it', async () => {
    const service = vi.fn().mockRejectedValue({message: 'No sound'});
    const el = await open(FULL, home({}, {service}));
    await new Dial(el).play('pointerdown', HALF);
    expect(toasts(el)).toEqual(['error No sound']);
  });
});
