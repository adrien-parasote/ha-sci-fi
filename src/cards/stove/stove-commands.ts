/**
 * stove-commands.ts — the bottom bar of the stove card: mode, temperature, power
 * and fan wheels, eco; and the service each of them asks for.
 * Spec: docs/specs/cards/stove.md § Barre inférieure — les contrôles interactifs.
 */
import {msg} from '@lit/localize';
import {type TemplateResult, html, nothing} from 'lit';

import '../../components/buttons/sf-button-card-select.js';
import '../../components/buttons/sf-button-card.js';
import '../../components/sf-wheel.js';

import {DOMAIN} from '../../types/domains.js';
import type {ClimateEntity, HomeAssistantExt} from '../../types/ha.js';
import type {PendingPicks} from '../../utils/wheel-picks.js';
import type {SciFiStoveConfig} from './config.js';
import {
  NUMBER_DOMAINS,
  NUMBER_WHEELS,
  type NumberEntity,
  type NumberTrio,
  type NumberWheelSpec,
  isNumberDisabled,
  isNumeric,
  nearestIndex,
  numberGrid,
  numberValue,
} from './number-wheel.js';

/** Calls a service, then tells the user how it ended: `success`, or the reason of the failure. */
export type CallService = (
  domain: string,
  service: string,
  data: Record<string, unknown>,
  success: string
) => void;

export interface StoveCommandsView {
  readonly hass: HomeAssistantExt;
  readonly config: SciFiStoveConfig;
  readonly stoveState: ClimateEntity;
  /** The picks of the number wheels that Home Assistant has not answered yet. */
  readonly picks: PendingPicks<NumberWheelSpec>;
  readonly onPick: (wheel: NumberWheelSpec, index: number) => void;
  readonly call: CallService;
}

const HVAC_ICONS: Record<string, string> = {
  off: 'mdi:power',
  heat: 'mdi:fire',
  cool: 'mdi:snowflake',
};

const PRESET_ICONS: Record<string, string> = {
  none: 'mdi:circle-medium',
  eco: 'mdi:leaf',
};

export function renderCommands(view: StoveCommandsView): TemplateResult {
  return html`
    <div class="bottom">
      ${renderMode(view)}

      ${renderTargetTemperature(view)}

      ${NUMBER_WHEELS.map((spec) => renderNumberWheel(spec, view))}

      ${renderEcoControl(view)}
    </div>
  `;
}

/** The climate entity the services act on. */
function targetId({stoveState, config}: StoveCommandsView): string {
  return stoveState.attributes.entity_id ?? config.entity;
}

// ── Mode ────────────────────────────────────────────────────────────────────

function hvacLabel(state: string): string {
  const labels: Record<string, string> = {
    off: msg('Off'),
    heat: msg('Heat'),
    cool: msg('Cool'),
    auto: msg('Auto'),
  };
  return labels[state] ?? state;
}

function renderMode(view: StoveCommandsView): TemplateResult {
  const {stoveState, call} = view;
  const items = (stoveState.attributes.hvac_modes ?? []).map((m) => ({
    id: m,
    text: m,
    icon: HVAC_ICONS[m] ?? 'mdi:information-off-outline',
  }));
  const onSelect = (e: CustomEvent<{id: string}>) =>
    call(
      DOMAIN.CLIMATE,
      'set_hvac_mode',
      {entity_id: targetId(view), hvac_mode: e.detail.id},
      msg('HVAC mode changed')
    );
  return html`
    <sf-button-card-select
      icon="${HVAC_ICONS[stoveState.state] ?? 'mdi:information-off-outline'}"
      title="${msg('Mode')}"
      text="${hvacLabel(stoveState.state)}"
      .items="${items}"
      position="above"
      @button-select="${onSelect}"
    ></sf-button-card-select>
  `;
}

// ── Temperature ─────────────────────────────────────────────────────────────

/** The range of a stove that gives none, or one too wide for a wheel. */
const TEMPERATURE_FALLBACK: NumberTrio = {min: 15, max: 30, step: 1};
/** Wide enough for any stove, in °F as in °C: from freezing to boiling water is 181 values in °F. */
const TEMPERATURE_MAX_ITEMS = 200;

function renderTargetTemperature(view: StoveCommandsView): TemplateResult {
  const {hass, stoveState, call} = view;
  const unit = hass.config?.unit_system?.temperature ?? '°C';
  const target =
    stoveState.attributes.temperature ??
    stoveState.attributes.current_temperature ??
    20;
  const {min_temp: min, max_temp: max} = stoveState.attributes;
  const grid = numberGrid(
    {min, max},
    TEMPERATURE_FALLBACK,
    TEMPERATURE_MAX_ITEMS
  );
  const items = Array.from({length: grid.n}, (_, k) => {
    const degrees = String(numberValue(grid, k));
    return {id: degrees, text: `${degrees}${unit}`};
  });
  const onChange = (e: CustomEvent<{id: string}>) => {
    const temperature = parseFloat(e.detail.id);
    if (isNaN(temperature)) return;
    call(
      DOMAIN.CLIMATE,
      'set_temperature',
      {entity_id: targetId(view), temperature},
      msg('Temperature changed')
    );
  };
  return html`
    <sf-wheel
      .items="${items}"
      .selectedId="${String(numberValue(grid, nearestIndex(grid, target)))}"
      text="${msg('Temperature')}"
      @wheel-change="${onChange}"
    ></sf-wheel>
  `;
}

// ── Number wheels (power level, fan speed) ──────────────────────────────────

/**
 * FR-12: the domain of the configured entity, when it is present and writable.
 * stove-fan-speed FR-4.2: an entity already driven by an earlier wheel gets no second wheel.
 */
function numberDomain(
  hass: HomeAssistantExt | undefined,
  config: SciFiStoveConfig,
  spec: NumberWheelSpec
): string | undefined {
  const id = config[spec.field];
  if (!id || !hass?.states[id]) return undefined;
  const earlier = NUMBER_WHEELS.slice(0, NUMBER_WHEELS.indexOf(spec));
  if (earlier.some((other) => config[other.field] === id)) return undefined;
  const prefix = id.split('.')[0];
  return NUMBER_DOMAINS.find((d) => d === prefix);
}

function numberEntity(
  hass: HomeAssistantExt | undefined,
  config: SciFiStoveConfig,
  spec: NumberWheelSpec
): NumberEntity | undefined {
  const id = config[spec.field];
  if (!id || !numberDomain(hass, config, spec)) return undefined;
  return hass?.states[id];
}

/**
 * How many items this wheel offers now: none when its entity is missing or its
 * value unreadable, nor while the card has no `hass`.
 */
export function offeredItems(
  hass: HomeAssistantExt | undefined,
  config: SciFiStoveConfig,
  spec: NumberWheelSpec
): number {
  const entity = numberEntity(hass, config, spec);
  if (!entity || isNumberDisabled(entity)) return 0;
  return numberGrid(entity.attributes, spec.fallback).n;
}

/** FR-8: one set_value on the entity's own domain. */
export function sendWheelValue(
  hass: HomeAssistantExt | undefined,
  config: SciFiStoveConfig,
  spec: NumberWheelSpec,
  index: number,
  call: CallService
): void {
  const domain = numberDomain(hass, config, spec);
  const entity = numberEntity(hass, config, spec);
  if (!domain || !entity) return;
  const grid = numberGrid(entity.attributes, spec.fallback);
  call(
    domain,
    'set_value',
    {entity_id: config[spec.field], value: numberValue(grid, index)},
    spec.successMessage()
  );
}

/** FR-5.2: index ids, never the value. */
function numberItems(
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
function numberSelectedId(
  spec: NumberWheelSpec,
  entity: NumberEntity,
  picks: PendingPicks<NumberWheelSpec>
): string | null {
  const pick = picks.get(spec);
  if (pick) return String(pick.index);
  if (!isNumeric(entity.state)) return null;
  const grid = numberGrid(entity.attributes, spec.fallback);
  return String(nearestIndex(grid, Number(entity.state)));
}

/** FR-4, FR-7, FR-13: a number wheel of the bottom bar; nothing when not configured (FR-3). */
function renderNumberWheel(
  spec: NumberWheelSpec,
  {hass, config, picks, onPick}: StoveCommandsView
): TemplateResult | typeof nothing {
  const entity = numberEntity(hass, config, spec);
  if (!entity) return nothing;
  const disabled = isNumberDisabled(entity);
  return html`
    <sf-wheel
      class="${spec.cssClass}"
      .items="${numberItems(spec, entity.attributes)}"
      .selectedId="${numberSelectedId(spec, entity, picks)}"
      text="${spec.label()}"
      aria-label="${spec.label()}"
      title="${disabled ? spec.unavailableMessage() : nothing}"
      ?disabled="${disabled}"
      @wheel-change="${(e: CustomEvent<{id?: unknown} | undefined>) => onPick(spec, Number(e.detail?.id))}"
    ></sf-wheel>
  `;
}

// ── Eco ─────────────────────────────────────────────────────────────────────

/**
 * Eco mode, in whichever shape the integration offers.
 *
 * The HACS integration carried eco as a climate preset; the core one dropped
 * PRESET_MODE and moved eco to its own switch.*_eco_mode entity. With neither,
 * a button over an empty list would be a dead control: nothing is rendered.
 *
 * Spec: docs/specs/cards/stove.md § Mode éco.
 */
function renderEcoControl(
  view: StoveCommandsView
): TemplateResult | typeof nothing {
  // A configured entity that is absent from hass is treated as not configured:
  // a toggle drawn from the config alone would look live and only show errors.
  const ecoSwitch = view.config.switch_eco_mode;
  const ecoState = ecoSwitch ? view.hass.states[ecoSwitch] : undefined;
  if (!ecoSwitch || !ecoState) return renderPresets(view);
  const ecoOn = ecoState.state === 'on';
  return html`
    <sf-button-card
      icon="${ecoOn ? 'mdi:leaf' : 'mdi:circle-medium'}"
      title="${msg('Eco')}"
      text="${ecoOn ? msg('On') : msg('Off')}"
      @button-click="${() => toggleEco(ecoSwitch, view.call)}"
    ></sf-button-card>
  `;
}

export function toggleEco(switchId: string, call: CallService): void {
  call(DOMAIN.SWITCH, 'toggle', {entity_id: switchId}, msg('Eco mode changed'));
}

function presetLabel(preset: string): string {
  const labels: Record<string, string> = {none: msg('None'), eco: msg('Eco')};
  return labels[preset] ?? preset;
}

function renderPresets(
  view: StoveCommandsView
): TemplateResult | typeof nothing {
  const {stoveState, call} = view;
  const current = stoveState.attributes.preset_mode ?? 'none';
  const items = (stoveState.attributes.preset_modes ?? []).map((p) => ({
    id: p,
    text: p,
    icon: PRESET_ICONS[p] ?? 'mdi:circle-medium',
  }));
  if (items.length === 0) return nothing;
  const onSelect = (e: CustomEvent<{id: string}>) =>
    call(
      DOMAIN.CLIMATE,
      'set_preset_mode',
      {entity_id: targetId(view), preset_mode: e.detail.id},
      msg('Preset changed')
    );
  return html`
    <sf-button-card-select
      icon="${PRESET_ICONS[current] ?? 'mdi:circle-medium'}"
      title="${msg('Preset')}"
      text="${presetLabel(current)}"
      .items="${items}"
      position="above"
      @button-select="${onSelect}"
    ></sf-button-card-select>
  `;
}
