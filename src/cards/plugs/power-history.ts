/**
 * power-history.ts — the last 24 hours of a power sensor: what is asked of Home
 * Assistant, how its answer is read, and one attempt kept per sensor.
 * Spec: docs/specs/plugs-history-states/spec.md.
 */
import type {ChartDataset} from 'chart.js/auto';

import type {SciFiPlugDevice} from './config.js';
import {CHART_BG_COLOR, CHART_BORDER_COLOR} from './plug_const.js';

/** F-PLG-D04: the power chart shows the last 24 hours. */
const HISTORY_WINDOW_MS = 24 * 60 * 60 * 1000;
/** FR-5: strict budget of one history request. */
const HISTORY_BUDGET_MS = 2000;
/** FR-8: most recent points kept per record. */
const HISTORY_MAX_POINTS = 5000;

export type HistoryStatus = 'loading' | 'loaded' | 'empty' | 'error';

/** The power bars. `fill` and `tension` are options of a line, which the bar type does not declare. */
export type PowerDataset = ChartDataset<'bar', number[]> & {
  fill: boolean;
  tension: number;
};

/** What an answer says, once read. */
export interface PowerReading {
  readonly status: HistoryStatus;
  readonly datasets: PowerDataset[];
  readonly labels: string[];
  readonly reason?: 'timeout' | 'request';
}

export interface HistoryAttempt extends PowerReading {
  /** FR-9: every attempt has its own; an answer is written only under the token it was asked with. */
  readonly token: number;
}

/** FR-1: one attempt per power entity id. An id absent from the map was never attempted. */
export type HistoryAttempts = ReadonlyMap<string, HistoryAttempt>;

interface HistoryPoint {
  readonly last_changed: string;
  readonly state: string;
}

/** The sensor whose history the chart of this plug shows. */
export function powerEntityId(
  device: SciFiPlugDevice | undefined
): string | undefined {
  return Object.entries(device?.sensors ?? {}).find(
    ([, e]) => e.power === true
  )?.[0];
}

// ── Reading an answer ─────────────────────────────────────────────────────────

/** FR-8: malformed → error; zero points → empty; else the latest 5000 points (B-7). */
export function readPowerHistory(answer: unknown): PowerReading {
  if (
    !Array.isArray(answer) ||
    (answer.length > 0 && !Array.isArray(answer[0]))
  )
    return {status: 'error', datasets: [], labels: [], reason: 'request'};
  const points = ((answer[0] ?? []) as unknown[])
    .filter(isHistoryPoint)
    .slice(-HISTORY_MAX_POINTS);
  if (points.length === 0) return {status: 'empty', datasets: [], labels: []};
  const highest = highestByMinute(points);
  return {
    status: 'loaded',
    datasets: [powerDataset(Object.values(highest))],
    labels: Object.keys(highest).map(minuteLabel),
  };
}

/** FR-8: an object with a finite numeric state and a parseable timestamp (B-8). */
function isHistoryPoint(el: unknown): el is HistoryPoint {
  if (typeof el !== 'object' || el === null) return false;
  const {state, last_changed} = el as Record<string, unknown>;
  return (
    typeof state === 'string' &&
    Number.isFinite(parseFloat(state)) &&
    typeof last_changed === 'string' &&
    !Number.isNaN(Date.parse(last_changed))
  );
}

/** The highest value of each minute, under the ISO time of that minute. */
function highestByMinute(
  points: readonly HistoryPoint[]
): Record<string, number> {
  const res: Record<string, number> = {};
  for (const el of points) {
    const d = new Date(el.last_changed);
    d.setSeconds(0);
    d.setMilliseconds(0);
    const value = parseFloat(parseFloat(el.state).toFixed(2));
    const key = d.toISOString();
    if (!(key in res) || value > res[key]!) res[key] = value;
  }
  return res;
}

function powerDataset(data: number[]): PowerDataset {
  return {
    data,
    fill: true,
    backgroundColor: CHART_BG_COLOR,
    borderColor: CHART_BORDER_COLOR,
    tension: 0.1,
    borderWidth: 2,
    borderRadius: 5,
  };
}

/** Its date and its time; midnight is its date alone. */
function minuteLabel(iso: string): string {
  const d = new Date(iso);
  if (d.getHours() === 0 && d.getMinutes() === 0) return d.toLocaleDateString();
  return (
    d.toLocaleDateString() +
    '-' +
    d.toLocaleTimeString([], {timeStyle: 'short'})
  );
}

// ── Asking ────────────────────────────────────────────────────────────────────

/**
 * F-PLG-D04 asks for the last 24 hours. A bare `YYYY-MM-DD` means midnight
 * yesterday, so the window was 24 hours wide at midnight and 48 just before
 * it — never the 24 rolling hours the chart claims to show. A full ISO
 * timestamp pins the start exactly 24 hours back.
 */
function historyPath(key: string): string {
  const start = new Date(Date.now() - HISTORY_WINDOW_MS).toISOString();
  return (
    `history/period/${start}?minimal_response=true&no_attributes=true` +
    `&significant_changes_only=false&filter_entity_id=${encodeURIComponent(key)}`
  );
}

/** The budget of a request expired before its answer. */
class HistoryTimeoutError extends Error {
  constructor() {
    super('history request timed out');
  }
}

/** What the owner of the history provides. */
export interface PowerHistoryOptions {
  /** Sends a GET request to this path of Home Assistant's REST API. */
  readonly request: (path: string) => Promise<unknown>;
  /** Receives a new map at every change: a card keeps it in a reactive property and draws from it. */
  readonly publish: (attempts: HistoryAttempts) => void;
}

export class PowerHistory {
  private _attempts: HistoryAttempts = new Map();
  /** FR-9: last token issued. */
  private _token = 0;
  /** FR-17: how many times it was stopped; an answer asked for before a stop is stale. */
  private _generation = 0;
  /** Pending budget timers; FR-17 clears them all on a stop. */
  private readonly _timers = new Set<ReturnType<typeof setTimeout>>();

  constructor(private readonly _options: PowerHistoryOptions) {}

  /** FR-7: asks for the history of this sensor; its loading record is in place before any await. */
  start(key: string): void {
    const token = ++this._token;
    this._set(key, {status: 'loading', token, datasets: [], labels: []});
    void this._load(key, token, this._generation);
  }

  /**
   * FR-11: forgets every other sensor; those kept keep their record as-is
   * (B-5). A forgotten sensor's pending request keeps its own budget: it
   * settles within 2 s and the token check discards it.
   */
  keep(keys: ReadonlySet<string>): void {
    this._retain((key) => keys.has(key));
  }

  /** B-6: an answer lost while stopped would leave a spinner forever; its record goes, to be asked again. */
  resume(): void {
    this._retain((_, attempt) => attempt.status !== 'loading');
  }

  /** FR-17: no timer is left behind, and no late answer writes anything. */
  stop(): void {
    for (const timer of this._timers) clearTimeout(timer);
    this._timers.clear();
    this._generation++;
  }

  /**
   * FR-9: the answer writes its record only while its token is the key's
   * current one and the history was not stopped since (FR-17).
   */
  private async _load(
    key: string,
    token: number,
    generation: number
  ): Promise<void> {
    const reading = await this._read(key);
    if (
      generation !== this._generation ||
      this._attempts.get(key)?.token !== token
    )
      return;
    this._set(key, {...reading, token});
  }

  private async _read(key: string): Promise<PowerReading> {
    try {
      // Ref: https://developers.home-assistant.io/docs/api/rest/ (GET /api/history/period/<timestamp>)
      const request = new Promise<unknown>((resolve) =>
        resolve(this._options.request(historyPath(key)))
      );
      return readPowerHistory(await this._withinBudget(request));
    } catch (e) {
      const reason = e instanceof HistoryTimeoutError ? 'timeout' : 'request';
      return {status: 'error', datasets: [], labels: [], reason};
    }
  }

  /** FR-5: rejects with a HistoryTimeoutError when the budget expires first; the timer goes once settled. */
  private _withinBudget<T>(promise: Promise<T>): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => {
        this._timers.delete(timer);
        reject(new HistoryTimeoutError());
      }, HISTORY_BUDGET_MS);
      this._timers.add(timer);
      const settle = (): void => {
        clearTimeout(timer);
        this._timers.delete(timer);
      };
      promise.then(
        (value) => {
          settle();
          resolve(value);
        },
        (error: unknown) => {
          settle();
          reject(error instanceof Error ? error : new Error(String(error)));
        }
      );
    });
  }

  private _set(key: string, attempt: HistoryAttempt): void {
    this._replace(new Map(this._attempts).set(key, attempt));
  }

  private _retain(kept: (key: string, attempt: HistoryAttempt) => boolean) {
    const attempts = [...this._attempts].filter(([key, a]) => kept(key, a));
    if (attempts.length !== this._attempts.size)
      this._replace(new Map(attempts));
  }

  private _replace(attempts: HistoryAttempts): void {
    this._attempts = attempts;
    this._options.publish(attempts);
  }
}
