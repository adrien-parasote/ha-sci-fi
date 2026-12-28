/**
 * plug-sensors.ts — the list of a plug's sensors: a value to read, a list to
 * choose from, or a lock to turn. It hands what the person does back to the card.
 * Spec: docs/specs/cards/plugs.md.
 */
import {msg} from '@lit/localize';
import {type TemplateResult, html, nothing} from 'lit';

import '../../components/sf-icon/sf-icon.js';
import '../../components/buttons/sf-button-card.js';
import '../../components/buttons/sf-button-card-select.js';

import type {ButtonSelectItem} from '../../components/buttons/sf-button-card-select.js';
import {DOMAIN} from '../../types/domains.js';
import type {HassEntity, HomeAssistantExt} from '../../types/ha.js';
import type {SciFiPlugDevice, SciFiPlugSensorEntry} from './config.js';
import {isPlugUnavailable} from './plug-header.js';

export interface PlugSensorActions {
  readonly onSelect: (entityId: string, option: string) => void;
  readonly onLockToggle: (entityId: string) => void;
}

/** A sensor of the configuration, with its state in Home Assistant. */
interface PlugSensor {
  readonly entityId: string;
  readonly entry: SciFiPlugSensorEntry;
  readonly state: HassEntity;
}

/**
 * The sensors shown, in the order of their ids; the power sensor is the
 * chart's. The controls of a plug out of reach stay in sight and do nothing.
 */
export function renderPlugSensors(
  hass: HomeAssistantExt,
  device: SciFiPlugDevice,
  actions: PlugSensorActions
): TemplateResult {
  const shown = Object.entries(device.sensors ?? {})
    .filter(([, entry]) => entry.show !== false && !entry.power)
    .sort(([a], [b]) => a.localeCompare(b));
  if (!shown.length) return html``;
  const isUnavailable = isPlugUnavailable(hass, device);
  return html`
    <div class="sensors">
      ${shown.map(([entityId, entry]) => {
        const state = hass.states[entityId];
        if (!state) return nothing;
        const sensor = {entityId, entry, state};
        const domain = entityId.split('.')[0];
        if (domain === DOMAIN.SELECT)
          return renderSelect(sensor, isUnavailable, actions.onSelect);
        if (domain === DOMAIN.SWITCH)
          return renderLock(sensor, isUnavailable, actions.onLockToggle);
        return renderValue(sensor);
      })}
    </div>
  `;
}

function sensorName({entityId, entry, state}: PlugSensor): string {
  return entry.name || state.attributes?.friendly_name || entityId;
}

function renderSelect(
  sensor: PlugSensor,
  isUnavailable: boolean,
  onSelect: PlugSensorActions['onSelect']
): TemplateResult {
  const {entityId, entry, state} = sensor;
  const options: string[] =
    (state.attributes?.options as string[] | undefined) ?? [];
  const items: ButtonSelectItem[] = options.map((o) => ({
    id: o,
    text: o,
    icon: 'mdi:circle-medium',
  }));
  // `disabled` stops the click and the keyboard, and tells a screen reader the
  // control is unavailable. The `inert` class on the wrapper dims it, so an
  // offline plug does not merely refuse a click it still invites.
  return html`
    <div class="sensor ${isUnavailable ? 'inert' : ''}">
      <sf-button-card-select
        icon="${entry.icon || 'mdi:format-list-bulleted'}"
        label="${sensorName(sensor)}"
        text="${state.state ?? ''}"
        .items="${isUnavailable ? [] : items}"
        position="top"
        ?disabled="${isUnavailable}"
        @button-select="${(e: CustomEvent<ButtonSelectItem>) => {
          if (isUnavailable) return;
          onSelect(entityId, e.detail.id);
        }}"
      ></sf-button-card-select>
    </div>
  `;
}

function renderLock(
  sensor: PlugSensor,
  isUnavailable: boolean,
  onLockToggle: PlugSensorActions['onLockToggle']
): TemplateResult {
  const {entityId, entry, state} = sensor;
  const name = sensorName(sensor);
  return html`
    <div class="sensor ${isUnavailable ? 'inert' : ''}">
      <sf-icon icon="${entry.icon || 'mdi:lock-outline'}"></sf-icon>
      <div class="name">${name}</div>
      <div class="value">
        <sf-button-card
          no-title
          label="${name}"
          text="${state.state === 'on' ? msg('ON') : msg('OFF')}"
          ?disabled="${isUnavailable}"
          @button-click="${() => {
            if (isUnavailable) return;
            onLockToggle(entityId);
          }}"
        ></sf-button-card>
      </div>
    </div>
  `;
}

function renderValue(sensor: PlugSensor): TemplateResult {
  const {entry, state} = sensor;
  const unit = state.attributes['unit_of_measurement'];
  return html`
    <div class="sensor">
      <sf-icon icon="${entry.icon || 'mdi:information-outline'}"></sf-icon>
      <div class="name">${sensorName(sensor)}</div>
      <div class="value">${state.state}${unit ? ` ${unit}` : ''}</div>
    </div>
  `;
}
