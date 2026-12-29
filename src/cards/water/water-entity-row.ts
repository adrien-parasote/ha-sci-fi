/**
 * water-entity-row.ts — the row of one entity of the water card, and the service
 * each of its controls asks for. Spec: docs/specs/cards/water.md § Features 3.
 */
import {msg} from '@lit/localize';
import {type TemplateResult, html} from 'lit';

import {DOMAIN} from '../../types/domains.js';
import type {HassEntity, HomeAssistantExt} from '../../types/ha.js';
import {isEntityActive, toggleService} from './water-control.js';

/** A service to call, and what the user reads once it is done. */
export interface ServiceRequest {
  readonly domain: string;
  readonly service: string;
  readonly data: Record<string, unknown>;
  readonly success: string;
}

export interface EntityRowView {
  readonly hass: HomeAssistantExt;
  readonly entityId: string;
  /** The icon of an entity without a state, when the configuration gives one. */
  readonly defaultIcon: string | undefined;
  readonly onRequest: (request: ServiceRequest) => void;
}

const FALLBACK_ICON = 'mdi:water';
/** The domains that have a service of their own to turn on and off. */
const TOGGLE_DOMAINS: readonly string[] = [
  DOMAIN.SWITCH,
  DOMAIN.VALVE,
  DOMAIN.AUTOMATION,
  DOMAIN.INPUT_BOOLEAN,
];

/** Shown by their value, without a control: none of these domains has a service to turn it on or off. */
const VALUE_DOMAINS: readonly string[] = [
  DOMAIN.SENSOR,
  DOMAIN.BINARY_SENSOR,
  DOMAIN.NUMBER,
  DOMAIN.INPUT_NUMBER,
  DOMAIN.COUNTER,
];
const SELECT_DOMAINS: readonly string[] = [DOMAIN.SELECT, DOMAIN.INPUT_SELECT];

function domainOf(entityId: string): string {
  return entityId.split('.')[0] as string;
}

export function toggleRequest(entityId: string, isOn: boolean): ServiceRequest {
  const domain = domainOf(entityId);
  return {
    domain: TOGGLE_DOMAINS.includes(domain) ? domain : DOMAIN.HOMEASSISTANT,
    service: toggleService(domain, isOn),
    data: {entity_id: entityId},
    success: isOn ? msg('Turned off') : msg('Turned on'),
  };
}

export function selectRequest(
  entityId: string,
  option: string
): ServiceRequest {
  return {
    domain:
      domainOf(entityId) === DOMAIN.INPUT_SELECT
        ? DOMAIN.INPUT_SELECT
        : DOMAIN.SELECT,
    service: 'select_option',
    data: {entity_id: entityId, option},
    success: msg('Option changed'),
  };
}

export function stateLabel(isOn: boolean): string {
  return isOn ? msg('ACTIVE') : msg('OFF');
}

export function renderEntityRow(view: EntityRowView): TemplateResult {
  const {hass, entityId, defaultIcon} = view;
  const stateObj = hass.states[entityId];
  const domain = domainOf(entityId);
  const isValue = VALUE_DOMAINS.includes(domain);
  const isSelect = SELECT_DOMAINS.includes(domain);
  const isOn = isEntityActive(entityId, stateObj?.state);

  let control: TemplateResult;
  if (domain === DOMAIN.BINARY_SENSOR) control = renderBinary(stateObj);
  else if (isValue) control = renderValue(stateObj);
  else if (isSelect) control = renderSelect(view, stateObj);
  else control = renderToggle(view, isOn);

  return html`
      <div class="entity-row ${isOn || isValue || isSelect ? '' : 'row-off'}">
        <div class="entity-info">
          ${
            stateObj
              ? html`<ha-state-icon .hass="${hass}" .stateObj="${stateObj}"></ha-state-icon>`
              : html`<sf-icon .icon="${defaultIcon || FALLBACK_ICON}"></sf-icon>`
          }
          <div class="entity-text">
            <span class="entity-name">${stateObj?.attributes?.friendly_name || entityId}</span>
            <span class="entity-domain">${domain.toUpperCase()}</span>
          </div>
        </div>
        
        <div class="entity-controls">
          ${control}
        </div>
      </div>
    `;
}

/** ACTIVE or OFF; a sensor that says neither shows its state, never OFF. */
function renderBinary(stateObj: HassEntity | undefined): TemplateResult {
  const state = stateObj?.state;
  if (state !== 'on' && state !== 'off') return renderValue(stateObj);
  return renderOnOff(state === 'on');
}

function renderOnOff(isOn: boolean): TemplateResult {
  return html`
            <span class="entity-state ${isOn ? 'state-active' : ''}">${stateLabel(isOn)}</span>
          `;
}

function renderValue(stateObj: HassEntity | undefined): TemplateResult {
  const value = stateObj?.state || msg('Unknown');
  const unit = String(stateObj?.attributes?.unit_of_measurement || '');
  return html`
            <span class="entity-state">${value + unit}</span>
          `;
}

function renderSelect(
  {entityId, onRequest}: EntityRowView,
  stateObj: HassEntity | undefined
): TemplateResult {
  const onChange = (e: Event): void =>
    onRequest(selectRequest(entityId, (e.target as HTMLSelectElement).value));
  return html`
            <select class="sf-select" @change="${onChange}" ?disabled="${!stateObj || stateObj.state === 'unavailable'}">
              ${renderOptions(stateObj)}
            </select>
          `;
}

function renderOptions(stateObj: HassEntity | undefined): TemplateResult {
  if (!stateObj || stateObj.state === 'unavailable')
    return html`<option value="">${msg('Unavailable')}</option>`;
  const options: unknown = stateObj.attributes?.options;
  if (!Array.isArray(options))
    return html`<option value="">${msg('Unknown')}</option>`;
  return html`
                      ${stateObj.state === 'unknown' ? html`<option value="" disabled selected>${msg('Select...')}</option>` : ''}
                      ${options.map(
                        (opt: string) => html`
                        <option value="${opt}" ?selected="${opt === stateObj.state}">${opt}</option>
                      `
                      )}
                    `;
}

function renderToggle(
  {entityId, onRequest}: EntityRowView,
  isOn: boolean
): TemplateResult {
  return html`
            ${renderOnOff(isOn)}
            <sf-toggle-switch
              .checked="${isOn}"
              @sf-toggle-change="${() => onRequest(toggleRequest(entityId, isOn))}"
            ></sf-toggle-switch>
          `;
}
