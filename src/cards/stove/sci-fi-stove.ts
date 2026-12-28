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
import type {SciFiStoveConfig} from './config.js';
import {stoveStyles} from './styles.js';

import './sf-stove-image.js';
import '../../components/sf-icon/sf-icon.js';
import '../../components/sf-wheel.js';
import '../../components/buttons/sf-button-card.js';
import '../../components/buttons/sf-button-card-select.js';

import {DOMAIN} from '../../types/domains.js';
import {ENTITY_ID} from '../../types/entity-ids.js';
import type {ClimateEntity, HomeAssistantExt} from '../../types/ha.js';
import {
  NUMBER_DEBOUNCE_MS,
  NUMBER_DOMAINS,
  NUMBER_WHEELS,
  type NumberEntity,
  type NumberPick,
  type NumberPicks,
  type NumberWheelKey,
  type NumberWheelSpec,
  isNumberDisabled,
  isNumeric,
  numberGrid,
  numberValue,
} from './number-wheel.js';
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

const HVAC_ICONS: Record<string, string> = {
  off: 'mdi:power',
  heat: 'mdi:fire',
  cool: 'mdi:snowflake',
};

const PRESET_ICONS: Record<string, string> = {
  none: 'mdi:circle-medium',
  eco: 'mdi:leaf',
};

@customElement(TAG)
export class SciFiStoveCard extends SciFiBaseCard {
  static override styles = [sciFiCommonStyles, stoveStyles];

  /** FR-8: the wear view's open state, per instance, never persisted. */
  @state() private _wearOpen = false;
  /** Per-wheel pick not yet released to HA's state (FR-8); reassigned whole on every change. */
  @state() private _numberPicks: NumberPicks = {
    powerLevel: null,
    fanSpeed: null,
  };
  /** Per-wheel debounce timers: never rendered, so not reactive. */
  private _numberTimers: Readonly<
    Partial<Record<NumberWheelKey, ReturnType<typeof setTimeout>>>
  > = {};

  /** Read by the power-level suite: the pending index of the power wheel. */
  private get _powerPendingIndex(): number | null {
    return this._numberPicks.powerLevel?.index ?? null;
  }

  override get hass(): HomeAssistantExt {
    return super.hass;
  }

  override set hass(hass: HomeAssistantExt) {
    super.hass = hass;
    for (const spec of NUMBER_WHEELS) this._releaseNumberPick(spec);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    for (const spec of NUMBER_WHEELS) this._cancelNumberTimer(spec);
    this._numberPicks = {powerLevel: null, fanSpeed: null};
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
              : html`${this._renderContent(stoveState)}${this._renderBottom(stoveState)}`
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

  // ── BOTTOM INTERACTIVE ────────────────────────────────────────────────────

  private _renderBottom(stoveState: ClimateEntity): TemplateResult {
    const hvacModes = stoveState.attributes.hvac_modes ?? [];
    const presetModes = stoveState.attributes.preset_modes ?? [];
    const currentPreset = stoveState.attributes.preset_mode ?? 'none';
    const targetTemp =
      stoveState.attributes.temperature ??
      stoveState.attributes.current_temperature ??
      20;
    const minTemp = stoveState.attributes.min_temp ?? 15;
    const maxTemp = stoveState.attributes.max_temp ?? 30;

    const hvacItems = hvacModes.map((m) => ({
      id: m,
      text: m,
      icon: HVAC_ICONS[m] ?? 'mdi:information-off-outline',
    }));

    const presetItems = presetModes.map((p) => ({
      id: p,
      text: p,
      icon: PRESET_ICONS[p] ?? 'mdi:circle-medium',
    }));

    // Build temperature wheel items (min..max step 1)
    const tempItems = Array.from({length: maxTemp - minTemp + 1}, (_, i) => ({
      id: String(minTemp + i),
      text: `${minTemp + i}°C`,
    }));

    return html`
      <div class="bottom">
        <sf-button-card-select
          icon="${HVAC_ICONS[stoveState.state] ?? 'mdi:information-off-outline'}"
          title="${msg('Mode')}"
          text="${this._getHvacLabel(stoveState.state)}"
          .items="${hvacItems}"
          position="above"
          @button-select="${(e: CustomEvent<{id: string}>) => this._onHvacSelect(e, stoveState.attributes.entity_id ?? this.config.entity)}"
        ></sf-button-card-select>

        <sf-wheel
          .items="${tempItems}"
          .selectedId="${String(Math.round(targetTemp))}"
          text="${msg('Temperature')}"
          @wheel-change="${(e: CustomEvent<{id: string}>) => this._onTempChange(e, stoveState.attributes.entity_id ?? this.config.entity)}"
        ></sf-wheel>

        ${NUMBER_WHEELS.map((spec) => this._renderNumberWheel(spec))}

        ${this._renderEcoControl(stoveState, presetItems, currentPreset)}
      </div>
    `;
  }

  /**
   * Third bottom control — eco mode, in whichever shape the integration offers.
   *
   * The HACS integration carried eco as a climate preset; the core one dropped
   * PRESET_MODE and moved eco to its own switch.*_eco_mode entity. With neither,
   * the historical code still rendered the button over an empty list: a dead
   * control. Nothing is rendered instead.
   *
   * Spec: docs/specs/cards/stove.md § Mode éco (bead ha-sci-fi-1qy).
   */
  private _renderEcoControl(
    stoveState: ClimateEntity,
    presetItems: ReadonlyArray<{id: string; text: string; icon: string}>,
    currentPreset: string
  ): TemplateResult | typeof nothing {
    // A configured entity that is absent from hass is treated as not configured:
    // rendering the toggle on the config STRING alone would put back the very
    // thing O3 removed — a live-looking control whose press only error-toasts.
    // Same guard as _renderPelletQuantity / _renderPelletStock.
    const ecoSwitch = this.config.switch_eco_mode;
    const ecoState = ecoSwitch ? this.hass.states[ecoSwitch] : undefined;
    if (ecoSwitch && ecoState) {
      const ecoOn = ecoState.state === 'on';
      return html`
        <sf-button-card
          icon="${ecoOn ? 'mdi:leaf' : 'mdi:circle-medium'}"
          title="${msg('Eco')}"
          text="${ecoOn ? msg('On') : msg('Off')}"
          @button-click="${() => this._onEcoToggle(ecoSwitch)}"
        ></sf-button-card>
      `;
    }

    if (presetItems.length === 0) return nothing;

    return html`
      <sf-button-card-select
        icon="${PRESET_ICONS[currentPreset] ?? 'mdi:circle-medium'}"
        title="${msg('Preset')}"
        text="${this._getPresetLabel(currentPreset)}"
        .items="${presetItems}"
        position="above"
        @button-select="${(e: CustomEvent<{id: string}>) => this._onPresetSelect(e, stoveState.attributes.entity_id ?? this.config.entity)}"
      ></sf-button-card-select>
    `;
  }

  // ── NUMBER WHEELS (power level, fan speed) ────────────────────────────────

  /**
   * FR-12: the domain of the configured entity, when it is present and writable.
   * stove-fan-speed FR-4.2: an entity already driven by an earlier wheel gets no second wheel.
   */
  private _numberDomain(spec: NumberWheelSpec): string | undefined {
    const id = this.config?.[spec.field];
    if (!id || !this.hass?.states[id]) return undefined;
    const earlier = NUMBER_WHEELS.slice(0, NUMBER_WHEELS.indexOf(spec));
    if (earlier.some((other) => this.config[other.field] === id))
      return undefined;
    const prefix = id.split('.')[0];
    return NUMBER_DOMAINS.find((d) => d === prefix);
  }

  private _numberEntity(spec: NumberWheelSpec): NumberEntity | undefined {
    const id = this.config?.[spec.field];
    if (!id || !this._numberDomain(spec)) return undefined;
    return this.hass.states[id];
  }

  /** FR-5.2: index ids, never the value. */
  private _numberItems(
    spec: NumberWheelSpec,
    attrs: Record<string, unknown> | undefined
  ): Array<{id: string; text: string}> {
    const grid = numberGrid(attrs, spec.fallback);
    return Array.from({length: grid.n}, (_, k) => ({
      id: String(k),
      text: numberValue(grid, k).toFixed(grid.d),
    }));
  }

  /** FR-6: the pending pick, else the nearest item to HA's state, clamped. */
  private _numberSelectedId(
    spec: NumberWheelSpec,
    entity: NumberEntity
  ): string | null {
    const pick = this._numberPicks[spec.key];
    if (pick) return String(pick.index);
    if (!isNumeric(entity.state)) return null;
    const grid = numberGrid(entity.attributes, spec.fallback);
    const k = Math.round((Number(entity.state) - grid.min) / grid.step);
    return String(Math.min(Math.max(k, 0), grid.n - 1));
  }

  /** FR-4, FR-7, FR-13: a number wheel of the bottom bar; nothing when not configured (FR-3). */
  private _renderNumberWheel(
    spec: NumberWheelSpec
  ): TemplateResult | typeof nothing {
    const entity = this._numberEntity(spec);
    if (!entity) return nothing;
    const disabled = isNumberDisabled(entity);
    return html`
      <sf-wheel
        class="${spec.cssClass}"
        .items="${this._numberItems(spec, entity.attributes)}"
        .selectedId="${this._numberSelectedId(spec, entity)}"
        text="${spec.label()}"
        aria-label="${spec.label()}"
        title="${disabled ? spec.unavailableMessage() : nothing}"
        ?disabled="${disabled}"
        @wheel-change="${(e: CustomEvent) => this._onNumberWheelChange(spec, e)}"
      ></sf-wheel>
    `;
  }

  private _setNumberPick(spec: NumberWheelSpec, pick: NumberPick | null): void {
    this._numberPicks = {...this._numberPicks, [spec.key]: pick};
  }

  /** FR-8: remember the pick, restart this wheel's debounce timer only. */
  private _onNumberWheelChange(spec: NumberWheelSpec, e: CustomEvent): void {
    const entity = this._numberEntity(spec);
    if (!entity || isNumberDisabled(entity)) return;
    const k = Number((e.detail as {id?: unknown} | undefined)?.id);
    if (
      !Number.isInteger(k) ||
      k < 0 ||
      k >= numberGrid(entity.attributes, spec.fallback).n
    )
      return;
    this._setNumberPick(spec, {index: k, sent: false});
    this._cancelNumberTimer(spec);
    this._numberTimers = {
      ...this._numberTimers,
      [spec.key]: setTimeout(
        () => this._sendNumberValue(spec),
        NUMBER_DEBOUNCE_MS
      ),
    };
  }

  /** FR-8: one set_value on the entity's own domain, one toast on settlement. */
  private _sendNumberValue(spec: NumberWheelSpec): void {
    this._numberTimers = {...this._numberTimers, [spec.key]: undefined};
    const k = this._numberPicks[spec.key]?.index;
    const domain = this._numberDomain(spec);
    const entity = this._numberEntity(spec);
    if (k === undefined || !domain || !entity || isNumberDisabled(entity)) {
      this._setNumberPick(spec, null);
      return;
    }
    const grid = numberGrid(entity.attributes, spec.fallback);
    if (k >= grid.n) {
      this._setNumberPick(spec, null);
      return;
    }
    this._setNumberPick(spec, {index: k, sent: true});
    void this._callService(
      domain,
      'set_value',
      {entity_id: this.config[spec.field], value: numberValue(grid, k)},
      spec.successMessage()
    );
  }

  /** FR-8 per wheel: after the call, HA's state takes over; while waiting, only a lost or disabled entity cancels. */
  private _releaseNumberPick(spec: NumberWheelSpec): void {
    const pick = this._numberPicks[spec.key];
    if (!pick) return;
    const entity = this._numberEntity(spec);
    if (
      pick.sent ||
      !entity ||
      isNumberDisabled(entity) ||
      pick.index >= numberGrid(entity.attributes, spec.fallback).n
    ) {
      this._cancelNumberTimer(spec);
      this._setNumberPick(spec, null);
    }
  }

  private _cancelNumberTimer(spec: NumberWheelSpec): void {
    const timer = this._numberTimers[spec.key];
    if (timer !== undefined) clearTimeout(timer);
    this._numberTimers = {...this._numberTimers, [spec.key]: undefined};
  }

  private _getHvacLabel(state: string): string {
    const labels: Record<string, string> = {
      off: msg('Off'),
      heat: msg('Heat'),
      cool: msg('Cool'),
      auto: msg('Auto'),
    };
    return labels[state] ?? state;
  }

  private _getPresetLabel(preset: string): string {
    const labels: Record<string, string> = {none: msg('None'), eco: msg('Eco')};
    return labels[preset] ?? preset;
  }

  private _onHvacSelect(e: CustomEvent<{id: string}>, entityId: string): void {
    const mode = e.detail.id;
    void this._callService(
      DOMAIN.CLIMATE,
      'set_hvac_mode',
      {entity_id: entityId, hvac_mode: mode},
      msg('HVAC mode changed')
    );
  }

  private _onTempChange(e: CustomEvent<{id: string}>, entityId: string): void {
    const temp = parseFloat(e.detail.id);
    if (!isNaN(temp)) {
      void this._callService(
        DOMAIN.CLIMATE,
        'set_temperature',
        {entity_id: entityId, temperature: temp},
        msg('Temperature changed')
      );
    }
  }

  private _onEcoToggle(switchEntityId: string): void {
    void this._callService(
      DOMAIN.SWITCH,
      'toggle',
      {entity_id: switchEntityId},
      msg('Eco mode changed')
    );
  }

  private _onPresetSelect(
    e: CustomEvent<{id: string}>,
    entityId: string
  ): void {
    const preset = e.detail.id;
    void this._callService(
      DOMAIN.CLIMATE,
      'set_preset_mode',
      {entity_id: entityId, preset_mode: preset},
      msg('Preset changed')
    );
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
