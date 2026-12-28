/**
 * water-history.ts — the history of the water entities of the open floor: when it
 * is read, from which source, and what stays on screen while Home Assistant does
 * not answer. Spec: docs/specs/cards/water_history.md, docs/specs/water-offline/spec.md.
 */
import {DOMAIN} from '../../types/domains.js';
import type {HomeAssistantExt} from '../../types/ha.js';
import {callWS} from '../../utils/ws.js';

/** A state change, whichever source it comes from. */
export interface RuntimeLog {
  readonly entity_id: string;
  readonly state: string;
  readonly when: string;
  readonly name: string;
  readonly device_class?: string;
}

/** What is known of the history at a given time; replaced whole, never edited. */
export interface HistoryState {
  /** Every row of the window, newest first. */
  readonly logs: readonly RuntimeLog[];
  readonly loading: boolean;
  /** Both sources rejected the last fetch. */
  readonly offline: boolean;
  /** Time of the last successful fetch on this floor, null when none. */
  readonly cachedAt: number | null;
}

export const NO_HISTORY: HistoryState = {
  logs: [],
  loading: false,
  offline: false,
  cachedAt: null,
};

/** The card, as the history sees it. `hass` and `entityIds` are read when they are needed, never kept. */
export interface WaterHistoryHost {
  readonly hass: HomeAssistantExt;
  readonly entityIds: readonly string[];
  readonly isConnected: boolean;
  /** Reactive in the card: each new value draws it again. */
  history: HistoryState;
}

/** A recorded state as Home Assistant sends it: `s` and `lu` in the short form, the long names otherwise. */
interface HistoryRow {
  readonly s?: unknown;
  readonly state?: unknown;
  /** Seconds since 1970. */
  readonly lu?: number;
  readonly last_changed?: unknown;
  readonly last_updated?: unknown;
}

/** A logbook event that names an entity, a state and a time: the ones without are skipped. */
interface LogbookEvent {
  readonly entity_id: string;
  readonly state: string;
  readonly when: string;
  readonly name?: string;
  readonly device_class?: string;
}

const WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
const RETRY_DELAY_MS = 5000;

/**
 * Domains that produce meaningful execution events for water management.
 * sensor IS included: when switch/automation are excluded from recorder (a
 * common config), power/energy sensors are the best proxy for device activity
 * (e.g. water heater on/off).
 */
const MEANINGFUL_DOMAINS: ReadonlySet<string> = new Set([
  DOMAIN.SWITCH,
  DOMAIN.VALVE,
  DOMAIN.AUTOMATION,
  DOMAIN.BINARY_SENSOR,
  DOMAIN.INPUT_BOOLEAN,
  DOMAIN.SENSOR,
]);

export class WaterHistory {
  private _fetchId = 0;
  private _retryTimer: number | null = null;

  constructor(private readonly _host: WaterHistoryHost) {}

  /**
   * Reads the history of the entities of the host. Every call supersedes the one
   * in flight, even when there is nothing to query, so a late response for the
   * previous floor never lands. The previous rows stay while the fetch runs.
   */
  async fetch(isRetry = false): Promise<void> {
    this._fetchId += 1;
    const fetchId = this._fetchId;
    this._cancelRetry();

    const queryIds = this._queryIds();
    if (queryIds.length === 0) {
      this.reset();
      this._publish({loading: false});
      return;
    }

    this._publish({loading: true});
    try {
      const logs = await this._read(queryIds);
      if (this._fetchId !== fetchId) return;
      this._publish({
        logs,
        loading: false,
        offline: false,
        cachedAt: Date.now(),
      });
    } catch (err) {
      console.warn('Sci-Fi Water: Failed to fetch history', err);
      if (this._fetchId === fetchId) this._goOffline(isRetry);
    }
  }

  /** Empty cache, online, no retry pending: another entity set must never show these rows. */
  reset(): void {
    this._cancelRetry();
    this._publish({logs: [], offline: false, cachedAt: null});
  }

  /** The card is back on screen: it reads again when it left offline. */
  resume(): void {
    if (this._host.history.offline && this._host.hass) void this.fetch();
  }

  /** The card left the screen: nothing is retried for it. */
  suspend(): void {
    this._cancelRetry();
  }

  private _publish(change: Partial<HistoryState>): void {
    this._host.history = {...this._host.history, ...change};
  }

  private _cancelRetry(): void {
    if (this._retryTimer === null) return;
    clearTimeout(this._retryTimer);
    this._retryTimer = null;
  }

  /** Keeps the cache, shows it offline, and arms the single retry unless this fetch was that retry. */
  private _goOffline(isRetry: boolean): void {
    this._publish({loading: false, offline: true});
    if (isRetry) return;
    this._retryTimer = window.setTimeout(() => {
      this._retryTimer = null;
      if (this._host.isConnected) void this.fetch(true);
    }, RETRY_DELAY_MS);
  }

  private _queryIds(): readonly string[] {
    if (!this._host.hass) return [];
    return this._host.entityIds.filter((id) =>
      MEANINGFUL_DOMAINS.has(id.split('.')[0] as string)
    );
  }

  /** The rows of the window, newest first: the recorder, else the logbook. */
  private async _read(
    queryIds: readonly string[]
  ): Promise<readonly RuntimeLog[]> {
    const startTime = new Date(Date.now() - WINDOW_MS).toISOString();
    let logs: readonly RuntimeLog[];
    try {
      logs = await this._readRecorder(startTime, queryIds);
    } catch (err) {
      console.warn(
        '[SciWater] history API failed, falling back to logbook:',
        err
      );
      logs = await this._readLogbook(startTime, queryIds);
    }
    return [...logs].sort(
      (a, b) => new Date(b.when).getTime() - new Date(a.when).getTime()
    );
  }

  /**
   * Primary source: the recorder keeps every state change. significant_changes_only
   * avoids sensor noise: only meaningful threshold crossings come back (e.g. water
   * heater power: 5W standby -> 2000W heating).
   */
  private async _readRecorder(
    startTime: string,
    queryIds: readonly string[]
  ): Promise<readonly RuntimeLog[]> {
    const result = await callWS<Record<string, HistoryRow[]>>(this._host.hass, {
      type: 'history/history_during_period',
      start_time: startTime,
      entity_ids: queryIds,
      no_attributes: true,
      minimal_response: true,
      significant_changes_only: true,
    });
    return recorderLogs(result, this._host.hass.states);
  }

  /** Fallback for older HA, or when the history API is unavailable. */
  private async _readLogbook(
    startTime: string,
    queryIds: readonly string[]
  ): Promise<readonly RuntimeLog[]> {
    const events = await callWS<unknown>(this._host.hass, {
      type: 'logbook/get_events',
      start_time: startTime,
      entity_ids: queryIds,
    });
    return logbookLogs(events, this._host.hass.states);
  }
}

function recorderLogs(
  result: Record<string, HistoryRow[]>,
  states: HomeAssistantExt['states']
): readonly RuntimeLog[] {
  const logs: RuntimeLog[] = [];
  let skipped = 0;
  for (const [entityId, rows] of Object.entries(result)) {
    if (!Array.isArray(rows)) continue;
    const attributes = states[entityId]?.attributes;
    const name = attributes?.friendly_name || entityId;
    for (const row of rows) {
      // minimal_response uses 's' for state, 'lu' for last_updated (Unix float)
      const state = row.s ?? row.state;
      const when = row.lu
        ? new Date(row.lu * 1000).toISOString()
        : row.last_changed || row.last_updated;
      if (isFilled(state) && isFilled(when))
        logs.push({
          entity_id: entityId,
          state,
          when,
          name,
          device_class: attributes?.device_class,
        });
      else skipped += 1;
    }
  }
  if (skipped > 0)
    console.warn(
      `[SciWater] ignored ${skipped} history row(s) without state or time`
    );
  return logs;
}

/** Logbook entries of automations and scripts carry no state: those are dropped. */
function logbookLogs(
  events: unknown,
  states: HomeAssistantExt['states']
): readonly RuntimeLog[] {
  if (!Array.isArray(events)) return [];
  const valid = (events as (Partial<LogbookEvent> | null)[]).filter(
    (e): e is LogbookEvent =>
      typeof e?.entity_id === 'string' && isFilled(e.state) && isFilled(e.when)
  );
  if (valid.length < events.length)
    console.warn(
      `[SciWater] ignored ${events.length - valid.length} logbook row(s) without entity, state or time`
    );
  return valid.map((e) => {
    const attributes = states[e.entity_id]?.attributes;
    return {
      entity_id: e.entity_id,
      state: e.state,
      when: e.when,
      name: e.name || attributes?.friendly_name || e.entity_id,
      device_class: e.device_class || attributes?.device_class,
    };
  });
}

function isFilled(value: unknown): value is string {
  return typeof value === 'string' && value !== '';
}
