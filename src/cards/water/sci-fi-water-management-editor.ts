import {type TemplateResult, css, html} from 'lit';
import {customElement, state} from 'lit/decorators.js';
import {live} from 'lit/directives/live.js';

import type {InputUpdateDetail} from '../../components/editor-inputs/sf-editor-input.js';
import {sciFiEditorCommonStyles} from '../../styles/editor-common.js';
import type {HassDeviceEntry, HassEntityEntry} from '../../types/ha.js';
import {SciFiBaseEditor} from '../../utils/base-editor.js';
import {callWS} from '../../utils/ws.js';
import type {SciFiWaterManagementConfig} from './config.js';
import {waterLabels} from './labels.js';

import '../../components/buttons/sf-button.js';
import '../../components/editor-inputs/sf-editor-accordion.js';
import '../../components/editor-inputs/sf-editor-dropdown-icon.js';
import '../../components/editor-inputs/sf-editor-input.js';

const TAG = 'sci-fi-water-management-editor';

@customElement(TAG)
export class SciFiWaterManagementEditor extends SciFiBaseEditor {
  protected override get cardLabels(): Record<string, string> {
    return waterLabels();
  }

  @state() private _devices: Record<string, HassDeviceEntry> = {};
  @state() private _entities: Record<string, HassEntityEntry> = {};

  public override setConfig(config: SciFiWaterManagementConfig): void {
    this.config = config;
  }

  protected override firstUpdated(): void {
    if (this.hass) {
      void this._fetchRegistry();
    }
  }

  private async _fetchRegistry() {
    try {
      const devices = await callWS<unknown>(this.hass!, {
        type: 'config/device_registry/list',
      });
      const entities = await callWS<unknown>(this.hass!, {
        type: 'config/entity_registry/list',
      });

      const deviceDict: Record<string, HassDeviceEntry> = {};
      if (Array.isArray(devices)) {
        for (const d of devices as HassDeviceEntry[]) deviceDict[d.id] = d;
      }

      const entityDict: Record<string, HassEntityEntry> = {};
      if (Array.isArray(entities)) {
        for (const e of entities as HassEntityEntry[])
          entityDict[e.entity_id] = e;
      }

      this._devices = deviceDict;
      this._entities = entityDict;
    } catch (e) {
      // water.md Error Handling "Registry fetch failure": the editor falls back
      // to hass.entities / hass.devices (see the *Source lookups), it is not
      // left empty. ha-sci-fi-uvk
      console.warn('Sci-Fi Water: Failed to fetch HA registry', e);
    }
  }

  static override styles = [
    sciFiEditorCommonStyles,
    css`
    .card-config > * {
      margin-bottom: 16px;
      display: block;
    }
    .card-config > *:last-child {
      margin-bottom: 0;
    }
    .accordion-group {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
  `,
  ];

  protected renderEditor(): TemplateResult {
    const config = this.config as SciFiWaterManagementConfig;
    if (!config || !this.hass) return html``;

    return html`
      <div class="card-config">
        <sf-editor-input
          label=${this.getLabel('input-header-message')}
          .value=${config.header_message ?? ''}
          element-id="header_message"
          @input-update=${this._update}
        ></sf-editor-input>

        <sf-editor-input
          label=${this.getLabel('input-filter-label')}
          .value=${config.filter_label ?? ''}
          element-id="filter_label"
          @input-update=${this._update}
        ></sf-editor-input>

        <sf-editor-input
          label=${this.getLabel('input-default-floor')}
          .value=${config.first_floor_to_render ?? ''}
          element-id="first_floor_to_render"
          @input-update=${this._update}
        ></sf-editor-input>

        <sf-editor-dropdown-icon
          label=${this.getLabel('input-default-icon')}
          ?required=${!config.default_icon}
          .value=${live(config.default_icon || 'mdi:water')}
          element-id="default_icon"
          @input-update=${this._update}
        ></sf-editor-dropdown-icon>

        <section class="visibility-section">
          <h1 class="visibility-header">
            <sf-icon icon="mdi:eye-outline" style="--icon-width:16px;--icon-height:16px;"></sf-icon>
            <span>${this.getLabel('section-title-visibility')}</span>
          </h1>
          <div class="accordion-group">
            ${Object.entries(this._getGroupedWaterEntities()).map(
              ([devId, entities]) => {
                let title = this.getLabel('text-no-device');
                let icon = 'mdi:robot';
                const devicesSource =
                  Object.keys(this._devices).length > 0
                    ? this._devices
                    : this.hass?.devices || {};

                if (devId !== 'no_device' && devicesSource[devId]) {
                  title = devicesSource[devId].name || devId;
                  icon = 'mdi:devices';
                }

                return html`
                <sf-editor-accordion title="${title}" icon="${icon}" ?open=${false}>
                  <div class="people" style="padding-top: 8px;">
                    ${entities.map((ent) => {
                      const entityId = ent.entity_id;
                      const stateObj = this.hass!.states[entityId];
                      const name =
                        stateObj?.attributes?.friendly_name || entityId;
                      const ignoredList = config.ignored_entities || [];
                      const isHidden = ignoredList.includes(entityId);
                      const active = !isHidden;
                      const initial = name.charAt(0).toUpperCase();
                      const domain = (
                        entityId.split('.')[0] as string
                      ).toUpperCase();

                      return html`
                        <div class="people-row">
                          <div class="avatar">
                            <span class="avatar-initial">${initial}</span>
                          </div>
                          <div class="person-name" style="display:flex; flex-direction:column;">
                            <span>${name}</span>
                            <span style="font-size: 0.7em; opacity: 0.6; line-height: 1; margin-top: 2px;">
                              <strong style="color: var(--secondary-color, #4facfe);">${domain}</strong> • ${entityId}
                            </span>
                          </div>
                          <sf-button
                            icon="${active ? 'mdi:eye-outline' : 'mdi:eye-off-outline'}"
                            label="${this.toggleLabel(name, active)}"
                            style="--btn-icon-color: ${active ? 'var(--secondary-light-color, rgb(102,156,210))' : 'rgba(224,232,255,0.3)'};"
                            @button-click="${() => this._toggleEntityVisibility(entityId, isHidden)}"
                          ></sf-button>
                        </div>
                      `;
                    })}
                  </div>
                </sf-editor-accordion>
              `;
              }
            )}
          </div>
        </section>
      </div>
    `;
  }

  private _getGroupedWaterEntities(): Record<string, HassEntityEntry[]> {
    const label =
      (this.config as SciFiWaterManagementConfig).filter_label || 'water';
    const byDevice: Record<string, HassEntityEntry[]> = {};

    const entitiesSource =
      Object.keys(this._entities).length > 0
        ? this._entities
        : this.hass?.entities || {};
    const devicesSource =
      Object.keys(this._devices).length > 0
        ? this._devices
        : this.hass?.devices || {};

    for (const [, entry] of Object.entries(entitiesSource)) {
      const ent = entry;
      let hasLabel = ent.labels?.includes(label);

      // Fallback: Check if the device has the label
      if (!hasLabel && ent.device_id && devicesSource[ent.device_id]) {
        const device = devicesSource[ent.device_id] as HassDeviceEntry;
        if (device.labels?.includes(label)) {
          hasLabel = true;
        }
      }

      // If either the entity or its device has the label, include it
      if (hasLabel) {
        const devId = ent.device_id || 'no_device';
        if (!byDevice[devId]) byDevice[devId] = [];
        byDevice[devId].push(ent);
      }
    }

    // sort entities inside groups
    for (const devId in byDevice) {
      byDevice[devId]!.sort((a, b) => {
        const aName =
          this.hass!.states[a.entity_id]?.attributes?.friendly_name ||
          a.entity_id;
        const bName =
          this.hass!.states[b.entity_id]?.attributes?.friendly_name ||
          b.entity_id;
        return aName.localeCompare(bName);
      });
    }
    return byDevice;
  }

  private _toggleEntityVisibility(
    entityId: string,
    currentlyIgnored: boolean
  ): void {
    const config = this.config as SciFiWaterManagementConfig;
    let currentValues = [...(config.ignored_entities || [])];

    if (currentlyIgnored) {
      currentValues = currentValues.filter((id) => id !== entityId);
    } else {
      currentValues.push(entityId);
    }

    const newConfig = this._getNewConfig<SciFiWaterManagementConfig>();
    newConfig.ignored_entities =
      currentValues.length > 0 ? currentValues : undefined;
    this._dispatchChange(newConfig);
  }

  private _update(e: CustomEvent<InputUpdateDetail>): void {
    const {id, value} = e.detail;
    const newConfig = this._getNewConfig<SciFiWaterManagementConfig>();
    (newConfig as Record<string, unknown>)[id] =
      value === '' ? undefined : value;
    this._dispatchChange(newConfig);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    [TAG]: SciFiWaterManagementEditor;
  }
}
