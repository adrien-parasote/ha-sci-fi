/**
 * stove-readings.ts — the middle zone of the stove card: one row per reading of
 * the stove, and the lines of its door, alert and error.
 * Spec: docs/specs/cards/stove.md, docs/specs/stove-diagnostics/spec.md.
 */
import {msg} from '@lit/localize';
import {type TemplateResult, html, nothing} from 'lit';

import '../../components/sf-icon/sf-icon.js';

import type {HomeAssistantExt} from '../../types/ha.js';
import {readNumber, readWholeNumber} from '../../utils/entity-state.js';
import type {SciFiStoveSensors} from './config.js';
import {
  DIAGNOSTIC_DOMAINS,
  DIAGNOSTIC_ICONS,
  type DiagnosticLine,
  capErrorText,
  capText,
  configuredId,
  errorCode,
  errorText,
  isDoorOpen,
  isReported,
  readDiagnostic,
} from './diagnostics.js';
import {stateLabel} from './state-label.js';
import {renderStatus} from './stove-status.js';

/** The configured door, alert and error entities. */
export function diagnosticIds(s: SciFiStoveSensors): string[] {
  return [s.sensor_door, s.sensor_alert, s.sensor_error]
    .map(configuredId)
    .filter((id): id is string => id !== undefined);
}

/** Time to service, status, diagnostics, temperatures and pressure, in this order. */
export function renderReadingsZone(
  hass: HomeAssistantExt,
  s: SciFiStoveSensors
): TemplateResult {
  const tempUnit = hass.config?.unit_system?.temperature ?? '°C';
  const pressureUnit = hass.config?.unit_system?.pressure ?? 'Pa';
  const status = s.sensor_status
    ? hass.states[s.sensor_status]?.state
    : undefined;
  const insideTemp = s.sensor_inside_temperature
    ? hass.states[s.sensor_inside_temperature]?.state
    : undefined;
  const combustionTemp = s.sensor_combustion_chamber_temperature
    ? hass.states[s.sensor_combustion_chamber_temperature]?.state
    : undefined;
  const pressure = s.sensor_pressure
    ? hass.states[s.sensor_pressure]?.state
    : undefined;
  const timeToService = s.sensor_time_to_service
    ? hass.states[s.sensor_time_to_service]?.state
    : undefined;
  const timeUnit: string = s.sensor_time_to_service
    ? String(
        hass.states[s.sensor_time_to_service]?.attributes
          ?.unit_of_measurement ?? 'h'
      )
    : 'h';

  return html`
    <div class="m">
      <div class="display">
        <div class="circle"></div>
        <div class="h-path"></div>
      </div>
      <div class="temperatures">
        ${renderTimeToService(timeToService, timeUnit)}
        ${renderStatus(msg('Status'), status)}
        ${renderDiagnostics(diagnosticLines(hass, s))}
        ${renderTemperature(msg('External'), readNumber(insideTemp), tempUnit)}
        ${renderTemperature(msg('Internal'), readNumber(combustionTemp), tempUnit)}
        ${renderPressure(msg('Pressure'), pressure, pressureUnit)}
      </div>
    </div>
  `;
}

/** FR-5, FR-7, FR-13: the lines to render, in the order door, alert, error. */
function diagnosticLines(
  hass: HomeAssistantExt,
  s: SciFiStoveSensors
): DiagnosticLine[] {
  const read = (raw: unknown, prefix: string) =>
    readDiagnostic(hass.states, configuredId(raw), prefix);
  const door = read(s.sensor_door, DIAGNOSTIC_DOMAINS.door);
  const alert = read(s.sensor_alert, DIAGNOSTIC_DOMAINS.alert);
  const error = read(s.sensor_error, DIAGNOSTIC_DOMAINS.error);
  const alertOn = alert !== undefined && isReported(alert);
  const lines: DiagnosticLine[] = [];
  if (
    door &&
    isDoorOpen(door) &&
    !(alertOn && alert.state.trim().toLowerCase() === 'door_open')
  ) {
    const text = msg('Door open');
    lines.push({kind: 'door', text, capped: capText(text)});
  }
  if (alertOn) {
    const label = stateLabel(hass, alert);
    lines.push({kind: 'alert', text: label, capped: capText(label)});
  }
  if (error && isReported(error)) {
    const label = stateLabel(hass, error);
    const code = errorCode(error.attributes?.['code']);
    lines.push({
      kind: 'error',
      text: errorText(label, code),
      capped: capErrorText(label, code),
    });
  }
  return lines;
}

/** FR-6: the live zone, only when there is a line to render. */
function renderDiagnostics(
  lines: readonly DiagnosticLine[]
): TemplateResult | typeof nothing {
  if (lines.length === 0) return nothing;
  return html`
    <div class="diagnostics" role="status" aria-live="polite">
      ${lines.map(
        (l) => html`
        <div class="diagnostic ${l.kind}">
          <sf-icon icon="${DIAGNOSTIC_ICONS[l.kind]}" aria-hidden="true"></sf-icon>
          <div class="diagnostic-text" title="${l.capped}">${l.text}</div>
        </div>
      `
      )}
    </div>
  `;
}

function renderTimeToService(
  hours: string | undefined,
  unit: string
): TemplateResult | typeof nothing {
  const h = readWholeNumber(hours);
  if (h === undefined) return nothing;
  const state = h <= 240 ? 'high' : h <= 480 ? 'medium' : null;
  return html`
    <div class="temperature ${state ?? ''}">
      <sf-icon icon="mdi:timeline-clock-outline"></sf-icon>
      <div class="label">${msg('Time to Service')}:</div>
      <div>${h}${unit}</div>
    </div>
  `;
}

function renderTemperature(
  text: string,
  temp: number | undefined,
  unit: string
): TemplateResult {
  if (temp === undefined || temp === null) {
    return html`
      <div class="temperature off">
        <div class="no-temp">
          <sf-icon icon="mdi:thermometer"></sf-icon>
          <sf-icon icon="mdi:help"></sf-icon>
        </div>
        <div class="label">${text}:</div>
        <div>N/A</div>
      </div>
    `;
  }
  let icon = 'mdi:thermometer-off';
  let state = 'off';
  if (temp >= 25) {
    icon = 'mdi:thermometer-high';
    state = 'high';
  } else if (temp >= 16) {
    icon = 'mdi:thermometer';
    state = 'medium';
  } else {
    icon = 'mdi:thermometer-low';
    state = 'low';
  }
  return html`
    <div class="temperature ${state}">
      <sf-icon icon="${icon}"></sf-icon>
      <div class="label">${text}:</div>
      <div>${temp}${unit}</div>
    </div>
  `;
}

function renderPressure(
  text: string,
  pressure: string | undefined,
  unit: string
): TemplateResult | typeof nothing {
  if (readNumber(pressure) === undefined) return nothing;
  return html`
    <div class="temperature ${pressure === '0' ? 'off' : ''}">
      <sf-icon icon="mdi:gauge"></sf-icon>
      <div class="label">${text}:</div>
      <div>${pressure}${unit}</div>
    </div>
  `;
}
