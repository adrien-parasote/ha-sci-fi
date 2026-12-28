/**
 * <sci-fi-plugs-editor> — Graphical editor for the sci-fi-plugs card.
 *
 * Each plug device is an sf-editor-accordion with:
 *   - Switch entity dropdown
 *   - Custom name input
 *   - Active/inactive icon pickers
 *   - Power sensor entity dropdown
 *   - Energy sensor entity dropdown
 *
 * Spec 10 § sci-fi-plugs-editor
 */
import {msg, str} from '@lit/localize';
import {type TemplateResult, html} from 'lit';
import {customElement, state} from 'lit/decorators.js';

import type {EditorHassEntity} from '../../components/editor-inputs/sf-editor-dropdown-entity.js';
import type {InputUpdateDetail} from '../../components/editor-inputs/sf-editor-input.js';
import {sciFiEditorCommonStyles} from '../../styles/editor-common.js';
import {DOMAIN} from '../../types/domains.js';
import type {HomeAssistantExt} from '../../types/ha.js';
import {SciFiBaseEditor} from '../../utils/base-editor.js';
import {withKey} from '../../utils/with-key.js';
import type {
  SciFiPlugDevice,
  SciFiPlugSensorEntry,
  SciFiPlugsConfig,
} from './config.js';

import '../../components/editor-inputs/sf-editor-input.js';
import '../../components/editor-inputs/sf-editor-dropdown-entity.js';
import '../../components/editor-inputs/sf-editor-dropdown-icon.js';
import '../../components/editor-inputs/sf-editor-accordion.js';

import {plugsLabels, plugsSectionIcons} from './labels.js';

@customElement('sci-fi-plugs-editor')
export class SciFiPlugsEditor extends SciFiBaseEditor {
  protected override get cardLabels(): Record<string, string> {
    return plugsLabels();
  }

  protected override get cardSectionIcons(): Record<string, string> {
    return plugsSectionIcons();
  }

  @state() private _switchEntities: EditorHassEntity[] = [];
  @state() private _sensorEntities: EditorHassEntity[] = [];

  static override styles = [sciFiEditorCommonStyles];

  protected override onHass(hass: HomeAssistantExt): void {
    if (this._switchEntities.length > 0) return;
    const states = Object.values(hass.states);
    this._switchEntities = states
      .filter((e) => e.entity_id.startsWith(`${DOMAIN.SWITCH}.`))
      .map((e) => ({
        entity_id: e.entity_id,
        attributes: {
          friendly_name: e.attributes['friendly_name'],
          icon: e.attributes['icon'] ?? 'mdi:power-plug',
        },
      }));
    this._sensorEntities = states
      .filter((e) => e.entity_id.startsWith(`${DOMAIN.SENSOR}.`))
      .map((e) => ({
        entity_id: e.entity_id,
        attributes: {
          friendly_name: e.attributes['friendly_name'],
          icon: e.attributes['icon'] ?? 'mdi:flash',
        },
      }));
  }

  private _addDevice(): void {
    const newConfig = this._getNewConfig<SciFiPlugsConfig>();
    const devices = [...(newConfig.devices ?? [])].map((d) => ({
      ...d,
    })) as unknown as SciFiPlugDevice[];
    devices.push({device_id: '', entity_id: ''});
    (newConfig as unknown as Record<string, unknown>)['devices'] = devices;
    this._dispatchChange(newConfig);
  }

  private _removeDevice(e: CustomEvent<InputUpdateDetail>): void {
    const index = parseInt(e.detail.id, 10);
    if (isNaN(index)) return;
    const newConfig = this._getNewConfig<SciFiPlugsConfig>();
    const devices = [...(newConfig.devices ?? [])].map((d) => ({
      ...d,
    })) as unknown as SciFiPlugDevice[];
    devices.splice(index, 1);
    (newConfig as unknown as Record<string, unknown>)['devices'] = devices;
    this._dispatchChange(newConfig);
  }

  private _updateDeviceField(
    index: number,
    field: string,
    value: string
  ): void {
    const newConfig = this._getNewConfig<SciFiPlugsConfig>();
    const devices = [...(newConfig.devices ?? [])].map((d) => ({
      ...d,
    })) as unknown as SciFiPlugDevice[];
    devices[index] = withKey(devices[index], field, value);
    (newConfig as unknown as Record<string, unknown>)['devices'] = devices;
    this._dispatchChange(newConfig);
  }

  private _updateSensor(
    index: number,
    isPower: boolean,
    entityId: string
  ): void {
    const newConfig = this._getNewConfig<SciFiPlugsConfig>();
    const devices = [...(newConfig.devices ?? [])].map((d) => ({
      ...d,
    })) as unknown as SciFiPlugDevice[];
    const device = {...devices[index]!};
    // Only the sensor the field shows is replaced, in its place: the field shows the first of its kind.
    const shown = isPower
      ? this._getPowerSensorEntityId(device)
      : this._getEnergySensorEntityId(device);
    if (shown === entityId) return;
    const others = Object.entries(device.sensors ?? {}).filter(
      ([id]) => id === shown || id !== entityId
    );
    const chosen = {
      show: true,
      name: isPower ? msg('Power') : msg('Energy'),
      power: isPower,
    };
    const added: [string, SciFiPlugSensorEntry][] = entityId
      ? [[entityId, chosen]]
      : [];
    const sensors = shown
      ? others.flatMap((entry) => (entry[0] === shown ? added : [entry]))
      : [...others, ...added];
    device.sensors =
      sensors.length > 0 ? Object.fromEntries(sensors) : undefined;
    devices[index] = device;
    (newConfig as unknown as Record<string, unknown>)['devices'] = devices;
    this._dispatchChange(newConfig);
  }

  private _getPowerSensorEntityId(device: SciFiPlugDevice): string {
    if (!device.sensors) return '';
    for (const [key, entry] of Object.entries(device.sensors)) {
      if (entry.power === true) return key;
    }
    return '';
  }

  private _getEnergySensorEntityId(device: SciFiPlugDevice): string {
    if (!device.sensors) return '';
    for (const [key, entry] of Object.entries(device.sensors)) {
      if (entry.power !== true) return key;
    }
    return '';
  }

  private _renderDevice(
    device: SciFiPlugDevice,
    index: number
  ): TemplateResult {
    const title =
      device.name || device.entity_id || msg(str`Device ${index + 1}`);
    return html`
      <sf-editor-accordion
        title="${title}"
        element-id="${index}"
        icon="mdi:power-plug"
        ?deletable="${true}"
        @input-update="${this._removeDevice}"
      >
        <sf-editor-dropdown-entity
          element-id="entity_id"
          kind="plug-switch"
          required
          label="${this.getLabel('input-switch-entity')}"
          icon="mdi:devices"
          .value="${device.entity_id ?? ''}"
          .items="${this._switchEntities}"
          @input-update="${(e: CustomEvent<InputUpdateDetail>) => this._updateDeviceField(index, 'entity_id', e.detail.value)}"
        ></sf-editor-dropdown-entity>
        <sf-editor-input
          element-id="name"
          kind="plug-name"
          label="${this.getLabel('input-name')}"
          icon="mdi:cursor-text"
          .value="${device.name ?? ''}"
          @input-update="${(e: CustomEvent<InputUpdateDetail>) => this._updateDeviceField(index, 'name', e.detail.value)}"
        ></sf-editor-input>
        <sf-editor-dropdown-icon
          element-id="active_icon"
          kind="plug-icon"
          label="${this.getLabel('input-active-icon')}"
          .value="${device.active_icon ?? ''}"
          @input-update="${(e: CustomEvent<InputUpdateDetail>) => this._updateDeviceField(index, 'active_icon', e.detail.value)}"
        ></sf-editor-dropdown-icon>
        <sf-editor-dropdown-icon
          element-id="inactive_icon"
          kind="plug-icon"
          label="${this.getLabel('input-inactive-icon')}"
          .value="${device.inactive_icon ?? ''}"
          @input-update="${(e: CustomEvent<InputUpdateDetail>) => this._updateDeviceField(index, 'inactive_icon', e.detail.value)}"
        ></sf-editor-dropdown-icon>
        <sf-editor-dropdown-entity
          element-id="power_sensor"
          kind="plug-power-sensor"
          label="${this.getLabel('input-power')}"
          icon="mdi:flash"
          .value="${this._getPowerSensorEntityId(device)}"
          .items="${this._sensorEntities}"
          @input-update="${(e: CustomEvent<InputUpdateDetail>) => this._updateSensor(index, true, e.detail.value)}"
        ></sf-editor-dropdown-entity>
        <sf-editor-dropdown-entity
          element-id="energy_sensor"
          kind="plug-energy-sensor"
          label="${this.getLabel('input-energy')}"
          icon="mdi:lightning-bolt"
          .value="${this._getEnergySensorEntityId(device)}"
          .items="${this._sensorEntities}"
          @input-update="${(e: CustomEvent<InputUpdateDetail>) => this._updateSensor(index, false, e.detail.value)}"
        ></sf-editor-dropdown-entity>
      </sf-editor-accordion>
    `;
  }

  protected override renderEditor(): TemplateResult {
    const config = this.config as SciFiPlugsConfig;
    const devices = config.devices ?? [];
    return html`
      <div class="card">
        <div class="container">
          <section>
            <h1>${this.getSectionTitle('section-title-plug')}</h1>
            ${devices.map((d, i) => this._renderDevice(d, i))}
            <button class="add-btn" @click="${this._addDevice}">
              + ${this.getLabel('action-add-device')}
            </button>
          </section>
        </div>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sci-fi-plugs-editor': SciFiPlugsEditor;
  }
}
