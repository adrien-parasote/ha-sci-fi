import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import {type PendingPicks, WheelPicks} from '../../src/utils/wheel-picks.js';

const DELAY = 400;

/** Two wheels of five items, and what their owner was told. */
function setup() {
  const offered: Record<string, number> = {left: 5, right: 5};
  const published: PendingPicks<string>[] = [];
  const sent: Array<[string, number, PendingPicks<string>]> = [];
  const latest = () => published[published.length - 1]!;
  const wheels = new WheelPicks<string>({
    delayMs: DELAY,
    offered: (wheel) => offered[wheel]!,
    send: (wheel, index) => sent.push([wheel, index, latest()]),
    publish: (picks) => published.push(picks),
  });
  const shown = () => Object.fromEntries(latest());
  const values = () => sent.map(([wheel, index]) => [wheel, index]);
  return {offered, published, sent, latest, wheels, shown, values};
}

describe('WheelPicks', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('publishes the pick at once, in a new map', () => {
    const {wheels, published, shown} = setup();
    wheels.pick('left', 1);
    const first = published[0]!;
    wheels.pick('left', 4);
    expect(first.get('left')).toEqual({index: 1, sent: false});
    expect(shown()).toEqual({left: {index: 4, sent: false}});
  });

  it('sends the last pick only, once the wheel has been quiet for the delay', () => {
    const {wheels, values} = setup();
    wheels.pick('left', 1);
    vi.advanceTimersByTime(DELAY - 1);
    wheels.pick('left', 2);
    vi.advanceTimersByTime(DELAY - 1);
    expect(values()).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(values()).toEqual([['left', 2]]);
    vi.advanceTimersByTime(DELAY * 3);
    expect(values()).toEqual([['left', 2]]);
  });

  it('has published the pick as sent by the time it sends it', () => {
    const {wheels, sent} = setup();
    wheels.pick('left', 2);
    vi.advanceTimersByTime(DELAY);
    expect(sent[0]![2].get('left')).toEqual({index: 2, sent: true});
  });

  it('gives each wheel its own delay', () => {
    const {wheels, values} = setup();
    wheels.pick('left', 1);
    vi.advanceTimersByTime(300);
    wheels.pick('right', 3);
    vi.advanceTimersByTime(100);
    expect(values()).toEqual([['left', 1]]);
    vi.advanceTimersByTime(300);
    expect(values()).toEqual([
      ['left', 1],
      ['right', 3],
    ]);
  });

  it('takes the first and the last item, and nothing beyond', () => {
    const {wheels, published, shown} = setup();
    for (const index of [-1, 5, 1.5, NaN, Infinity]) wheels.pick('left', index);
    expect(published).toEqual([]);
    wheels.pick('left', 0);
    wheels.pick('right', 4);
    expect(shown()).toEqual({
      left: {index: 0, sent: false},
      right: {index: 4, sent: false},
    });
  });

  it('ignores a pick on a wheel that takes none', () => {
    const {wheels, offered, published} = setup();
    offered['left'] = 0;
    wheels.pick('left', 0);
    expect(published).toEqual([]);
  });

  it('forgets a pick that is no longer offered when its time comes', () => {
    const {wheels, offered, values, shown} = setup();
    wheels.pick('left', 4);
    offered['left'] = 4;
    vi.advanceTimersByTime(DELAY);
    expect(values()).toEqual([]);
    expect(shown()).toEqual({});
  });

  it('releases a sent pick, and keeps one that still waits', () => {
    const {wheels, shown, values} = setup();
    wheels.pick('left', 1);
    vi.advanceTimersByTime(DELAY);
    wheels.pick('right', 2);
    wheels.release();
    expect(shown()).toEqual({right: {index: 2, sent: false}});
    vi.advanceTimersByTime(DELAY);
    expect(values()).toEqual([
      ['left', 1],
      ['right', 2],
    ]);
  });

  it('releases a waiting pick the wheel stopped offering, for good', () => {
    const {wheels, offered, values, shown} = setup();
    wheels.pick('left', 4);
    offered['left'] = 0;
    wheels.release();
    expect(shown()).toEqual({});
    offered['left'] = 5;
    vi.advanceTimersByTime(DELAY);
    expect(values()).toEqual([]);
  });

  it('clears every wheel and sends nothing more', () => {
    const {wheels, values, shown} = setup();
    wheels.pick('left', 1);
    wheels.pick('right', 2);
    wheels.clear();
    expect(shown()).toEqual({});
    vi.advanceTimersByTime(DELAY);
    expect(values()).toEqual([]);
  });
});
