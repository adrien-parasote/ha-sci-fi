/** The power history of the plugs: how an answer is read, and one attempt kept per sensor. */
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import {
  type HistoryAttempts,
  PowerHistory,
  readPowerHistory,
} from '../../../src/cards/plugs/power-history.js';

const TV = 'sensor.tv_power';
const LAMP = 'sensor.lamp_power';
const T = '2026-06-02T10:00:00.000Z';
const answer = [[{last_changed: T, state: '12'}]];
const never = () => new Promise<never>(() => {});

/** An answer that comes when the test says so. */
function later() {
  let resolve!: (value: unknown) => void;
  const promise = new Promise<unknown>((done) => {
    resolve = done;
  });
  return {promise, resolve};
}

describe('an answer', () => {
  const barsOf = (points: unknown[]) =>
    readPowerHistory([points]).datasets[0]!.data;

  // FR-8 (plugs-history-states): a non-finite state is dropped, never mapped to 0.
  it('keeps every finite point and drops non-finite ones', () => {
    const at = (minute: number) => new Date(2026, 5, 2, 10, minute);
    expect(
      barsOf([
        {last_changed: at(0).toISOString(), state: '10'},
        {last_changed: at(1).toISOString(), state: '20.5'},
        {last_changed: at(2).toISOString(), state: 'unavailable'},
      ])
    ).toEqual([10, 20.5]);
  });

  it.each([
    ['last', ['30', '50']],
    ['first', ['50', '30']],
  ])('keeps the highest value of a minute when it comes %s', (_, states) => {
    expect(barsOf(states.map((state) => ({last_changed: T, state})))).toEqual([
      50,
    ]);
  });

  it('gives the bars as one filled data set', () => {
    const {datasets} = readPowerHistory(answer);
    expect(datasets).toHaveLength(1);
    expect(datasets[0]!.data).toEqual([12]);
    expect(datasets[0]!.fill).toBe(true);
  });

  it('names midnight by its date alone, any other minute by its date and its time', () => {
    const midnight = new Date(2026, 5, 2);
    const morning = new Date(2026, 5, 2, 10, 30);
    const {labels} = readPowerHistory([
      [midnight, morning].map((d) => ({
        last_changed: d.toISOString(),
        state: '1',
      })),
    ]);
    const time = morning.toLocaleTimeString([], {timeStyle: 'short'});
    expect(labels).toEqual([
      midnight.toLocaleDateString(),
      `${morning.toLocaleDateString()}-${time}`,
    ]);
  });
});

describe('the attempts', () => {
  let shown: HistoryAttempts;
  let request: ReturnType<typeof vi.fn<(path: string) => Promise<unknown>>>;
  let history: PowerHistory;
  const statuses = () =>
    [...shown].map(([key, {status, reason}]) => [
      key,
      reason ? `${status} ${reason}` : status,
    ]);
  const settle = () => vi.advanceTimersByTimeAsync(0);

  beforeEach(() => {
    vi.useFakeTimers();
    shown = new Map();
    request = vi.fn<(path: string) => Promise<unknown>>(never);
    history = new PowerHistory({
      request: (path) => request(path),
      publish: (attempts) => {
        shown = attempts;
      },
    });
  });
  afterEach(() => vi.useRealTimers());

  it('are loading before anything is awaited, then hold the answer', async () => {
    request.mockResolvedValue(answer);
    history.start(TV);
    expect(statuses()).toEqual([[TV, 'loading']]);
    await settle();
    expect(statuses()).toEqual([[TV, 'loaded']]);
    expect(vi.getTimerCount()).toBe(0);
  });

  it.each([
    ['rejects', () => Promise.reject(new Error('500'))],
    [
      'throws',
      () => {
        throw new Error('no connection');
      },
    ],
  ])('are in error when the request %s', async (_, fail) => {
    request.mockImplementation(fail);
    history.start(TV);
    await settle();
    expect(statuses()).toEqual([[TV, 'error request']]);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('are in error 2 seconds after a request nobody answers', async () => {
    history.start(TV);
    await vi.advanceTimersByTimeAsync(1999);
    expect(statuses()).toEqual([[TV, 'loading']]);
    await vi.advanceTimersByTimeAsync(1);
    expect(statuses()).toEqual([[TV, 'error timeout']]);
  });

  it('keep the answer to the last request, not a late one to the request before', async () => {
    const late = later();
    request.mockReturnValueOnce(late.promise).mockResolvedValueOnce([]);
    history.start(TV);
    history.start(TV);
    late.resolve(answer);
    await settle();
    expect(statuses()).toEqual([[TV, 'empty']]);
  });

  it('lose the sensors no longer kept, and stay the same map when none goes', () => {
    history.start(TV);
    history.start(LAMP);
    const before = shown;
    history.keep(new Set([TV, LAMP]));
    expect(shown).toBe(before);
    history.keep(new Set([LAMP]));
    expect(statuses()).toEqual([[LAMP, 'loading']]);
  });

  it('take no answer and leave no timer once stopped; what was loading is asked again after', async () => {
    const late = later();
    request.mockResolvedValueOnce([]).mockReturnValueOnce(late.promise);
    history.start(LAMP);
    await settle();
    history.start(TV);
    history.stop();
    expect(vi.getTimerCount()).toBe(0);
    late.resolve(answer);
    await settle();
    expect(statuses()).toEqual([
      [LAMP, 'empty'],
      [TV, 'loading'],
    ]);
    history.resume();
    expect(statuses()).toEqual([[LAMP, 'empty']]);
  });
});
