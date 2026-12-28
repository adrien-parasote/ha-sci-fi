/**
 * <sci-fi-stove> — v1.0.0
 * Full reconstruction: layout matching the JS main branch original.
 * - Header: centered friendly_name
 * - Content: stove SVG image (left) + info panel (right)
 *   - TOP zone:  pellet circle-progress + storage stack-bar
 *   - MIDDLE zone: status list (time-to-service, state, temps, pressure)
 *   - BOTTOM zone: power row (rendered, consumed, fan)
 * - Bottom: interactive controls (mode, temperature wheel, preset)
 *
 * ADR-005: preserves entity (not entity_id), all sensors, storage_counter, thresholds.
 * CSS selector required by tests: .stove-status (the label in stove-status.ts).
 */
import {msg, str} from '@lit/localize';
import {type TemplateResult, html, nothing} from 'lit';
import {customElement, state} from 'lit/decorators.js';

import {sciFiCommonStyles} from '../../styles/common.js';
import type {SciFiBaseConfig} from '../../types/config.js';
import {SciFiBaseCard} from '../../utils/base-card.js';
import {type PendingPicks, WheelPicks} from '../../utils/wheel-picks.js';
import type {SciFiStoveConfig} from './config.js';
import {stoveStyles} from './styles.js';

import './sf-stove-image.js';

import {ENTITY_ID} from '../../types/entity-ids.js';
import type {ClimateEntity, HomeAssistantExt} from '../../types/ha.js';
import {NUMBER_DEBOUNCE_MS, type NumberWheelSpec} from './number-wheel.js';
import {
  type CallService,
  offeredItems,
  renderCommands,
  sendWheelValue,
} from './stove-commands.js';
import {renderFuelZone} from './stove-fuel.js';
import {renderPowersZone} from './stove-powers.js';
import {diagnosticIds, renderReadingsZone} from './stove-readings.js';
import {
  renderWearToggle,
  renderWearView,
  wearEntityIds,
  wearRows,
} from './wear-counters.js';

const TAG = 'sci-fi-stove';

@customElement(TAG)
export class SciFiStoveCard extends SciFiBaseCard {
  static override styles = [sciFiCommonStyles, stoveStyles];

  /** FR-8: the wear view's open state, per instance, never persisted. */
  @state() private _wearOpen = false;

  private readonly _call: CallService = (domain, service, data, success) =>
    void this._callService(domain, service, data, success);

  /** What the number wheels show of a pick Home Assistant has not answered yet (FR-8); replaced whole. */
  @state() private _wheelPicks: PendingPicks<NumberWheelSpec> = new Map();
  private readonly _wheels = new WheelPicks<NumberWheelSpec>({
    delayMs: NUMBER_DEBOUNCE_MS,
    offered: (wheel) => offeredItems(this.hass, this.config, wheel),
    send: (wheel, index) =>
      sendWheelValue(this.hass, this.config, wheel, index, this._call),
    publish: (picks) => {
      this._wheelPicks = picks;
    },
  });

  override get hass(): HomeAssistantExt {
    return super.hass;
  }

  override set hass(hass: HomeAssistantExt) {
    super.hass = hass;
    this._wheels.release();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._wheels.clear();
  }

  /** Configured ids only: when all are absent the base card shows its banner. */
  protected override getConfiguredEntities(): string[] {
    return this.getRelevantEntities();
  }

  protected override getRelevantEntities(): string[] {
    const entities = new Set<string>();

    if (this.config.entity) {
      entities.add(this.config.entity);
    }
    if (this.config.storage_counter) {
      entities.add(this.config.storage_counter);
    }
    if (this.config.pellet_cost) entities.add(this.config.pellet_cost);
    if (this.config.switch_eco_mode) {
      entities.add(this.config.switch_eco_mode);
    }
    if (this.config.number_power_level) {
      entities.add(this.config.number_power_level);
    }
    if (this.config.number_fan_speed) {
      entities.add(this.config.number_fan_speed);
    }
    if (this.config.sensors) {
      const s = this.config.sensors;
      if (s.sensor_actual_power) entities.add(s.sensor_actual_power);
      if (s.sensor_combustion_chamber_temperature)
        entities.add(s.sensor_combustion_chamber_temperature);
      if (s.sensor_inside_temperature)
        entities.add(s.sensor_inside_temperature);
      if (s.sensor_pellet_quantity) entities.add(s.sensor_pellet_quantity);
      if (s.sensor_power) entities.add(s.sensor_power);
      if (s.sensor_status) entities.add(s.sensor_status);
      if (s.sensor_fan_speed) entities.add(s.sensor_fan_speed);
      if (s.sensor_pressure) entities.add(s.sensor_pressure);
      if (s.sensor_time_to_service) entities.add(s.sensor_time_to_service);
      for (const id of diagnosticIds(s)) entities.add(id);
      for (const id of wearEntityIds(s)) entities.add(id);
    }

    return Array.from(entities);
  }

  declare config: SciFiStoveConfig;

  /** FR-8: a config that loses every counter closes the wear view, so a counter added later starts closed. */
  override setConfig(config: SciFiBaseConfig): void {
    super.setConfig(config);
    if (wearEntityIds(this.config.sensors ?? {}).length === 0)
      this._wearOpen = false;
  }

  /** A config without `entity` is refused here, as HA cards do (bead ha-sci-fi-bnf). */
  protected override validateConfig(config: SciFiBaseConfig): void {
    super.validateConfig(config);
    const entity: unknown = (config as Partial<SciFiStoveConfig>).entity;
    if (typeof entity !== 'string' || entity === '') {
      throw new Error('You need to define an entity');
    }
  }

  protected override renderCard(): TemplateResult {
    const stoveState: ClimateEntity | undefined =
      this.hass.states[this.config.entity];
    if (!stoveState) {
      return html`<ha-card><div class="container">${msg(str`Stove entity not found: ${this.config.entity}`)}</div></ha-card>`;
    }

    const rows = wearRows(this.hass, this.config.sensors ?? {});
    const showWear = this._wearOpen && rows.length > 0;
    const toggle = renderWearToggle(rows, showWear, (open) => {
      this._wearOpen = open;
    });

    return html`
      <ha-card>
        <div class="container">
          ${this._renderHeader(stoveState.attributes.friendly_name ?? msg('Stove'), toggle)}
          ${
            showWear
              ? renderWearView(rows)
              : html`${this._renderContent(stoveState)}${this._renderCommands(stoveState)}`
          }
        </div>
        <sf-toast></sf-toast>
      </ha-card>
    `;
  }

  // ── HEADER ────────────────────────────────────────────────────────────────

  private _renderHeader(
    name: string,
    toggle: TemplateResult | typeof nothing
  ): TemplateResult {
    return html`<div class="header">${name}${toggle}</div>`;
  }

  // ── CONTENT ───────────────────────────────────────────────────────────────

  private _renderContent(stoveState: ClimateEntity): TemplateResult {
    const s = this.config.sensors ?? {};
    return html`
      <div class="content">
        <sf-stove-image state=${stoveState.state}></sf-stove-image>
        <div class="info">
          ${renderFuelZone(this.hass, this.config)}
          ${renderReadingsZone(this.hass, s)}
          ${renderPowersZone(this.hass, s)}
        </div>
      </div>
    `;
  }

  // ── COMMANDS ──────────────────────────────────────────────────────────────

  private _renderCommands(stoveState: ClimateEntity): TemplateResult {
    return renderCommands({
      hass: this.hass,
      config: this.config,
      stoveState,
      picks: this._wheelPicks,
      onPick: (wheel, index) => this._wheels.pick(wheel, index),
      call: this._call,
    });
  }

  // ── Card registration ─────────────────────────────────────────────────────

  override getCardSize(): number {
    return this.config ? 15 : 3;
  }

  static getConfigElement(): HTMLElement {
    return document.createElement(`${TAG}-editor`);
  }

  static getStubConfig(): SciFiStoveConfig {
    return {type: `custom:${TAG}`, entity: ENTITY_ID.STUB_STOVE};
  }
}

declare global {
  interface HTMLElementTagNameMap {
    [TAG]: SciFiStoveCard;
  }
}
