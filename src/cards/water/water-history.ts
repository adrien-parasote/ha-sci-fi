/**
 * water-history.ts — the history of the water entities of the open floor.
 * Spec: docs/specs/cards/water_history.md.
 */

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
