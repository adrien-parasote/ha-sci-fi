/**
 * Config KERNEL — the shape every sci-fi card config shares.
 *
 * ADR-017: the per-card config interfaces used to live here, one block per card,
 * in a file 30 modules imported. They now live next to the card that owns them,
 * in `src/cards/<card>/config.ts`. Nothing card-specific belongs in this file.
 *
 * Field names match EXACTLY the v0.9.6 config-metadata.js schemas (ADR-005).
 * Source of truth: docs/discovery.md §2 + docs/specs/05_cards.md §YAML Config Contracts.
 */

// ─── Shared ───────────────────────────────────────────────────────────────────

export interface SciFiBaseConfig {
  readonly type: string;
  readonly header_message?: string;
  readonly tap_action?: ActionConfig;
  readonly hold_action?: ActionConfig;
  readonly double_tap_action?: ActionConfig;
}

export interface ActionConfig {
  readonly action: string;
  readonly navigation_path?: string;
  readonly service?: string;
  readonly service_data?: Record<string, unknown>;
  /** What Home Assistant now writes for `service`, `service_data` and the entities they act on. */
  readonly perform_action?: string;
  readonly data?: Record<string, unknown>;
  readonly target?: Record<string, unknown>;
}
