/**
 * stove-powers.ts — the power zone of the stove card.
 * Spec: docs/specs/cards/stove.md.
 */
import {msg} from '@lit/localize';
import {type TemplateResult, html, nothing} from 'lit';

import '../../components/sf-icon/sf-icon.js';

import type {HomeAssistantExt} from '../../types/ha.js';
import {readNumber} from '../../utils/entity-state.js';
import type {SciFiStoveSensors} from './config.js';

/** The power given out, the power consumed, then the fan. */
export function renderPowersZone(
  hass: HomeAssistantExt,
  s: SciFiStoveSensors
): TemplateResult {
  const actualPower = s.sensor_actual_power
    ? hass.states[s.sensor_actual_power]
    : undefined;
  const power = s.sensor_power ? hass.states[s.sensor_power] : undefined;
  const fanSpeed = s.sensor_fan_speed
    ? hass.states[s.sensor_fan_speed]
    : undefined;

  return html`
    <div class="e top-path">
      <div class="display">
        <div class="circle"></div>
        <div class="h-path"></div>
        <div class="d-path"></div>
      </div>
      <div class="powers">
        ${renderPower(msg('Render'), actualPower?.state, actualPower?.attributes?.unit_of_measurement)}
        ${renderPower(msg('Consume'), power?.state, power?.attributes?.unit_of_measurement)}
        ${renderFan(msg('Fan speed'), fanSpeed?.state, fanSpeed?.attributes?.unit_of_measurement)}
      </div>
    </div>
  `;
}

function renderPower(
  text: string,
  value: string | undefined,
  unit: string | undefined
): TemplateResult {
  const display = readNumber(value) === undefined ? 'N/A' : value;
  return html`
    <div class="power">
      <sf-icon icon="mdi:lightning-bolt"></sf-icon>
      <div class="label">${text}</div>
      <div class="${display === 'N/A' ? 'nothing' : ''}">${display} ${display === 'N/A' ? '' : (unit ?? '')}</div>
    </div>
  `;
}

function renderFan(
  text: string,
  value: string | undefined,
  unit: string | undefined
): TemplateResult | typeof nothing {
  if (readNumber(value) === undefined) return nothing;
  return html`
    <div class="power">
      <sf-icon icon="mdi:speedometer"></sf-icon>
      <div class="label">${text}</div>
      <div>${value} ${unit ?? ''}</div>
    </div>
  `;
}
