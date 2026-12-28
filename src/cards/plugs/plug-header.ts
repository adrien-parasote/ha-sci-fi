/**
 * plug-header.ts — what the plugs card says of a plug itself: its name, its
 * icon, whether it is on or out of reach; and the header and the image that show it.
 * Spec: docs/specs/cards/plugs.md.
 */
import {msg} from '@lit/localize';
import {type TemplateResult, html, nothing} from 'lit';

import '../../components/sf-icon/sf-icon.js';

import type {HomeAssistantExt} from '../../types/ha.js';
import type {SciFiPlugDevice} from './config.js';
import {PLUG_STATE_ON} from './plug_const.js';

export function plugName(
  hass: HomeAssistantExt,
  device: SciFiPlugDevice
): string {
  return (
    device.name ||
    hass.states[device.entity_id]?.attributes.friendly_name ||
    device.entity_id
  );
}

export function isPlugOn(
  hass: HomeAssistantExt,
  device: SciFiPlugDevice
): boolean {
  return hass.states[device.entity_id]?.state === PLUG_STATE_ON;
}

/**
 * plugs.md § Adversarial Fixes 1: an `unavailable` or `unknown` plug must be
 * visibly offline and non-interactive. Rendering it as a plain OFF plug with
 * live buttons told the user the socket was reachable and switched off.
 * A missing state object is the same situation from the card's point of view.
 */
export function isPlugUnavailable(
  hass: HomeAssistantExt,
  device: SciFiPlugDevice
): boolean {
  const state = hass.states[device.entity_id]?.state;
  return state === undefined || state === 'unavailable' || state === 'unknown';
}

export function plugIcon(
  hass: HomeAssistantExt,
  device: SciFiPlugDevice
): string {
  return isPlugOn(hass, device)
    ? device.active_icon || 'mdi:power-socket-fr'
    : device.inactive_icon || 'sci:power-socket-fr-off';
}

/** The icon of the plug's area, its name, then its model and maker, or that it is offline. */
export function renderPlugHeader(
  hass: HomeAssistantExt,
  device: SciFiPlugDevice
): TemplateResult {
  const on = isPlugOn(hass, device) ? 'on' : '';
  const haDevice = hass.devices?.[device.device_id];
  const areaId = haDevice?.area_id;
  const area = areaId ? hass.areas?.[areaId] : null;
  const areaIcon = area?.icon ?? 'mdi:power-socket-fr';
  const manufacturer = haDevice?.manufacturer ?? '';
  const model = haDevice?.model ?? '';
  const subTitle = [model, manufacturer].filter(Boolean).join(` ${msg('by')} `);

  return html`
    <div class="header">
      <sf-icon icon="${areaIcon}" class="${on}"></sf-icon>
      <div class="info">
        <div class="title ${on}">${plugName(hass, device)}</div>
        ${
          isPlugUnavailable(hass, device)
            ? html`<div class="offline-tag">${msg('OFFLINE')}</div>`
            : subTitle
              ? html`<div class="sub-title">${subTitle}</div>`
              : nothing
        }
      </div>
    </div>
  `;
}

/** The socket between its two cables; a click on it asks for the plug to be switched. */
export function renderPlugImage(
  hass: HomeAssistantExt,
  device: SciFiPlugDevice,
  onToggle: () => void
): TemplateResult {
  const isOn = isPlugOn(hass, device);
  // Both containers carry the state class: only `.cirle-container.off` stops
  // the animation (styles.ts), so leaving the left one bare animated the cable
  // of a plug that was switched off. A plug out of reach is not on either.
  const cableClass = isOn ? '' : 'off';
  return html`
    <div
      class="image ${isPlugUnavailable(hass, device) ? 'unavailable' : ''}"
      @click="${onToggle}"
    >
      <div class="cirle-container ${cableClass}">
        <div class="circle"></div>
      </div>
      <div class="icon-container">
        <div class="icon">
          <div class="circle"></div>
          <div class="circle"></div>
          <div class="circle"></div>
        </div>
        <sf-icon
          icon="${plugIcon(hass, device)}"
          class="${isOn ? 'on' : 'off'}"
        ></sf-icon>
      </div>
      <div class="cirle-container ${cableClass}">
        <div class="circle"></div>
      </div>
    </div>
  `;
}
