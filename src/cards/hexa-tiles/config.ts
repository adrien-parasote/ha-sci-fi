/**
 * Config types for the sci-fi-hexa-tiles card.
 * Field names match EXACTLY the v0.9.6 config-metadata.js schemas (ADR-005).
 * Source of truth: docs/specs/05_cards.md § YAML Config Contracts.
 *
 * Co-located with the card by ADR-017 — this card is the only consumer.
 */

import type { SciFiBaseConfig, ActionConfig } from '../../types/config.js';

export interface SciFiHexaTilesWeatherConfig {
  readonly activate?: boolean;
  readonly weather_entity: string;           // ADR-005: was weather_entity_id in v1.0.0-wip
  readonly weather_alert_entity?: string;    // ADR-005: was weather_alert_entity_id in v1.0.0-wip
  readonly link?: string;
  readonly state_green?: string;
  readonly state_yellow?: string;
  readonly state_orange?: string;
  readonly state_red?: string;
}

/** Per-state style of a standalone tile (quick actions FR-1, FR-3). */
export interface SciFiHexaTileStateStyle {
  readonly color?: string;   // CSS colour value: '#00ff9d', 'red', 'var(--sf-accent-on)'
  readonly icon?: string;    // 'mdi:gate-open'
  readonly label?: string;   // second line while this state is current
}

export interface SciFiHexaTileConfig {
  readonly standalone?: boolean;
  readonly entity?: string;                  // ADR-005: was entity_id in v1.0.0-wip
  readonly entity_kind?: string;             // HA domain: light, cover, lock, vacuum...
  readonly entities_to_exclude?: readonly string[];
  readonly active_icon?: string;             // ADR-005: was icon in v1.0.0-wip
  readonly inactive_icon?: string;           // ADR-005: missing in v1.0.0-wip
  readonly name?: string;
  readonly state_on?: readonly string[];     // states considered active
  readonly state_error?: string;
  readonly link?: string;                    // navigation path (e.g. 'lights')
  readonly visibility?: readonly string[];   // person entity IDs
  readonly tap_action?: ActionConfig;
  readonly hold_action?: ActionConfig;
  readonly double_tap_action?: ActionConfig;
  readonly states?: Readonly<Record<string, SciFiHexaTileStateStyle>>;
  readonly subtitle?: string;
  readonly pending_timeout?: number;   // seconds
}

export interface SciFiHexaTilesConfig extends SciFiBaseConfig {
  readonly type: 'custom:sci-fi-hexa-tiles';
  readonly weather?: SciFiHexaTilesWeatherConfig;
  readonly tiles?: readonly SciFiHexaTileConfig[];
}
