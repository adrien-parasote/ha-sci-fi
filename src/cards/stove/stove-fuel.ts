/**
 * stove-fuel.ts — the pellet zone of the stove card: what the tank holds, the
 * stock, and what the pellets cost.
 * Spec: docs/specs/cards/stove.md, docs/specs/stove-pellet-cost/spec.md.
 */
import {msg} from '@lit/localize';
import {type TemplateResult, html, nothing} from 'lit';

import '../../components/sf-circle-progress-bar.js';
import '../../components/sf-icon/sf-icon.js';
import '../../components/sf-stack-bar.js';

import type {HomeAssistantExt} from '../../types/ha.js';
import {readWholeNumber} from '../../utils/entity-state.js';
import {normalizePelletPct} from '../../utils/pellet.js';
import {
  STOVE_PELLET_QUANTITY_THRESHOLD_DEFAULT,
  STOVE_STORAGE_COUNTER_THRESHOLD_DEFAULT,
  type SciFiStoveConfig,
} from './config.js';
import {formatPelletCost} from './pellet-cost.js';

/** The two gauges, then the cost. */
export function renderFuelZone(
  hass: HomeAssistantExt,
  config: SciFiStoveConfig
): TemplateResult {
  return html`
    <div class="e bottom-path">
      <div class="display">
        <div class="circle"></div>
        <div class="h-path"></div>
        <div class="d-path"></div>
      </div>
      <div class="quantities">
        ${renderPelletQuantity(hass, config)}
        ${renderPelletStock(hass, config)}
        ${renderPelletCost(hass, config)}
      </div>
    </div>
  `;
}

function renderPelletQuantity(
  hass: HomeAssistantExt,
  config: SciFiStoveConfig
): TemplateResult | typeof nothing {
  const id = config.sensors?.sensor_pellet_quantity;
  if (!id) return nothing;
  const pelletState = hass.states[id];
  if (!pelletState) return nothing;
  const val = parseFloat(pelletState.state);
  if (!Number.isFinite(val)) return nothing;
  const threshold =
    config.pellet_quantity_threshold ?? STOVE_PELLET_QUANTITY_THRESHOLD_DEFAULT;
  return html`
    <sf-circle-progress-bar
      text="${msg('Fuel quantity')}"
      .val=${normalizePelletPct(val)}
      .threshold=${threshold}
    ></sf-circle-progress-bar>
  `;
}

function renderPelletStock(
  hass: HomeAssistantExt,
  config: SciFiStoveConfig
): TemplateResult | typeof nothing {
  if (!config.storage_counter) return nothing;
  const st = hass.states[config.storage_counter];
  const val = readWholeNumber(st?.state);
  if (!st || val === undefined) return nothing;
  const max = (st.attributes['maximum'] as number | undefined) ?? 100;
  const threshold =
    config.storage_counter_threshold ?? STOVE_STORAGE_COUNTER_THRESHOLD_DEFAULT;
  return html`
    <sf-stack-bar
      text="${msg('Stock')}"
      .val=${val}
      .max=${max}
      .threshold=${threshold}
    ></sf-stack-bar>
  `;
}

/** FR-4/FR-5: the cost entity's state, hidden when not a finite number below 1e9 in absolute value. */
function renderPelletCost(
  hass: HomeAssistantExt,
  config: SciFiStoveConfig
): TemplateResult | typeof nothing {
  const st = config.pellet_cost ? hass.states[config.pellet_cost] : undefined;
  const raw = typeof st?.state === 'string' ? st.state.trim() : '';
  const value = Number(raw);
  if (raw === '' || !Number.isFinite(value) || Math.abs(value) >= 1e9)
    return nothing;
  // HA's hass carries a top-level `language` that HomeAssistantExt does not declare (FR-4.1 fallback).
  const language: unknown =
    hass.locale?.language ??
    (hass as Partial<{language: unknown}>).language ??
    'en';
  const amount = formatPelletCost(
    value,
    st?.attributes?.unit_of_measurement,
    language
  );
  return html`
    <div class="pellet-cost">
      <sf-icon icon="mdi:cash" aria-hidden="true"></sf-icon>
      <div class="text"><span class="label">${msg('Cost')}</span><span class="amount">${amount}</span></div>
    </div>
  `;
}
