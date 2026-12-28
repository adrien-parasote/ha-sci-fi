import {msg} from '@lit/localize';
import {type TemplateResult, html, nothing} from 'lit';
import {customElement, state} from 'lit/decorators.js';
import {repeat} from 'lit/directives/repeat.js';

import {floorNavStyles, renderNavHexa} from '../../components/nav-hexa.js';
import {weatherIcon} from '../../components/sf-icon/weather-icon.js';
import {sciFiCommonStyles} from '../../styles/common.js';
import type {HassEntityEntry, HassFloor} from '../../types/ha.js';
import {fireHassAction} from '../../utils/action.js';
import {SciFiBaseCard} from '../../utils/base-card.js';
import type {SciFiWaterManagementConfig} from './config.js';

import '../../components/editor-inputs/sf-editor-accordion.js';

import {ENTITY_ID} from '../../types/entity-ids.js';
import {waterStyles} from './styles.js';
import {isEntityActive} from './water-control.js';
import {type ServiceRequest, renderEntityRow} from './water-entity-row.js';
import {type HistoryState, NO_HISTORY, WaterHistory} from './water-history.js';
import {type LogFilter, renderWaterLog} from './water-log.js';
import {
  findWaterEntities,
  resolveFloorId,
  waterEntitiesOfFloor,
  waterFloors,
} from './water-selection.js';

const TAG = 'sci-fi-water-management';
const DEFAULT_FLOOR_ICON = 'mdi:floor-plan';

@customElement(TAG)
export class SciFiWaterManagementCard extends SciFiBaseCard {
  // floorNavStyles BEFORE waterStyles: the shared shell must be overridable by
  // the card, never the other way round (ADR-017 step 8).
  static override styles = [sciFiCommonStyles, floorNavStyles, waterStyles];

  @state() private _activeFloorId: string | null = null;
  @state() private _activeFilter: LogFilter = 'all';
  @state() private _expandedMap: Map<string, boolean> = new Map();

  declare config: SciFiWaterManagementConfig;
  /** Water entities of the active floor. */
  @state() entityIds: string[] = [];
  /** Every entity that carries the label, listed once per update. */
  private _waterEntities: readonly HassEntityEntry[] = [];
  /** What `_waterHistory` last read, for the log and the sync button. */
  @state() history: HistoryState = NO_HISTORY;
  private readonly _waterHistory = new WaterHistory(this);

  override connectedCallback(): void {
    super.connectedCallback();
    this._waterHistory.resume();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._waterHistory.suspend();
  }

  override setConfig(config: SciFiWaterManagementConfig): void {
    super.setConfig(config);
    this._activeFloorId = config.first_floor_to_render ?? null;
  }

  override willUpdate(
    changedProperties: Map<string | number | symbol, unknown>
  ): void {
    super.willUpdate(changedProperties);
    if (changedProperties.has('hass') || changedProperties.has('config')) {
      this._waterEntities = this.config
        ? findWaterEntities(this.hass, this.config)
        : [];
    }
    if (
      changedProperties.has('_activeFloorId') ||
      changedProperties.has('hass') ||
      changedProperties.has('config')
    ) {
      // Before the entities are listed: their history is fetched on the same update.
      if (this.config && this.hass)
        this._activeFloorId = resolveFloorId(
          waterFloors(this.hass, this._waterEntities),
          this._activeFloorId,
          this.config.first_floor_to_render
        );
      if (changedProperties.has('_activeFloorId')) {
        // Floor changed: drop the cache of the previous floor and reset accordion states
        this._waterHistory.reset();
        this._expandedMap = new Map();
      }
      const newEntityIds = this._activeFloorEntities().map((e) => e.entity_id);
      if (JSON.stringify(this.entityIds) !== JSON.stringify(newEntityIds)) {
        this.entityIds = newEntityIds;
        // Another entity set must never show the previous set's rows (water-offline FR-6)
        this._waterHistory.reset();
      }
    }
  }

  protected override updated(
    changedProperties: Map<string | number | symbol, unknown>
  ): void {
    super.updated(changedProperties);

    // Fetch once per floor load (water.md AP "Fetch on accordion open"); the
    // sync button is the only other trigger. ha-sci-fi-xrc
    if (
      changedProperties.has('_activeFloorId') ||
      changedProperties.has('entityIds')
    ) {
      this._syncLogs();
    }
  }

  private _syncLogs(): void {
    void this._waterHistory.fetch();
  }

  private _renderHistoryLogs(entityIds: readonly string[]): TemplateResult {
    return renderWaterLog({
      hass: this.hass,
      history: this.history,
      entityIds,
      filter: this._activeFilter,
      onFilter: (filter) => {
        this._activeFilter = filter;
      },
    });
  }

  protected override get usesRegistries(): boolean {
    return true;
  }

  protected override getRelevantEntities(): string[] {
    return [ENTITY_ID.SUN, ...this._waterEntities.map((e) => e.entity_id)];
  }

  private _activeFloorEntities(): readonly HassEntityEntry[] {
    return this.hass && this._activeFloorId
      ? waterEntitiesOfFloor(
          this.hass,
          this._waterEntities,
          this._activeFloorId
        )
      : [];
  }

  protected override renderCard(): TemplateResult {
    const floors = waterFloors(this.hass, this._waterEntities);
    if (floors.length === 0) {
      return html`<ha-card><div class="empty-state">${msg('No floor configured')}</div></ha-card>`;
    }

    const currentFloor = this._activeFloorId
      ? (this.hass.floors?.[this._activeFloorId] ?? null)
      : null;
    const waterEntities = this._activeFloorEntities();

    return html`
      <ha-card>
        <div class="container">
          ${this._renderHeader()}
          <div class="floors">
            ${repeat(
              floors,
              (f) => f.floor_id,
              (f) => this._renderFloorHexa(f)
            )}
          </div>
          ${currentFloor ? this._renderFloorInfo(currentFloor) : ''}
          <div class="entities-section">
            ${
              waterEntities.length > 0
                ? this._renderEntitiesGrouped(waterEntities)
                : html`<div class="empty-state">${msg('No water equipment configured for this floor')}</div>`
            }
          </div>
        </div>
        <sf-toast></sf-toast>
      </ha-card>
    `;
  }

  private _getDayNightIcon(): TemplateResult | typeof nothing {
    const sun = this.hass?.states[ENTITY_ID.SUN];
    const isDay = sun ? sun.state === 'above_horizon' : true;
    const key = isDay ? 'sunny-day' : 'sunny-night';
    return weatherIcon(key);
  }

  private _renderHeader(): TemplateResult {
    const label = this.config.header_message || msg('Water Management');
    return html`
      <div class="header">
        <div class="info">
          <span class="header-text ${this.config.tap_action ? 'clickable' : ''}" @click="${this._handleHeaderClick}">${label}</span>
        </div>
        <div class="weather-icon">${this._getDayNightIcon()}</div>
      </div>
    `;
  }

  private _handleHeaderClick(e: MouseEvent): void {
    if (this.config.tap_action) {
      e.preventDefault();
      e.stopPropagation();
      fireHassAction(this, this.config, 'tap');
    }
  }

  private _renderFloorHexa(floor: HassFloor): TemplateResult {
    const isSelected = floor.floor_id === this._activeFloorId;
    const isActive = waterEntitiesOfFloor(
      this.hass,
      this._waterEntities,
      floor.floor_id
    ).some((e) =>
      isEntityActive(e.entity_id, this.hass.states[e.entity_id]?.state)
    );

    return renderNavHexa({
      className: 'floor-hexa',
      name: floor.name,
      icon: floor.icon ?? DEFAULT_FLOOR_ICON,
      isSelected,
      isActive,
      onSelect: () => {
        this._activeFloorId = floor.floor_id;
      },
    });
  }

  private _renderFloorInfo(floor: HassFloor): TemplateResult {
    return html`
      <div class="floor-content">
        <div class="floor-info">
          <div class="floor-title">
            ${floor.name}
          </div>
        </div>
        <button
          class="floor-sync-btn ${this.history.loading ? 'syncing' : ''}"
          title="${msg('Refresh logs')}"
          @click="${() => this._syncLogs()}"
        >
          <sf-icon class="sync-icon" icon="mdi:refresh"></sf-icon>
        </button>
      </div>
    `;
  }

  private _renderEntitiesGrouped(
    entities: readonly HassEntityEntry[]
  ): TemplateResult {
    const grouped = new Map<string, HassEntityEntry[]>();
    for (const e of entities) {
      const devId = e.device_id || 'no_device';
      if (!grouped.has(devId)) {
        grouped.set(devId, []);
      }
      grouped.get(devId)!.push(e);
    }

    const groups: TemplateResult[] = [];

    // Sort so devices come first, then standalone entities
    const sortedDeviceIds = Array.from(grouped.keys()).sort((a, b) => {
      if (a === 'no_device') return 1;
      if (b === 'no_device') return -1;
      return 0;
    });

    const devicesSource = this.hass?.devices || {};

    for (const devId of sortedDeviceIds) {
      const groupEntities = grouped.get(devId)!;
      const groupEntityIds = groupEntities.map((e) => e.entity_id);
      const isExpanded = this._expandedMap.get(devId) ?? false;

      const title =
        devId === 'no_device'
          ? msg('Automations')
          : devicesSource[devId]?.name || msg('Device');
      groups.push(html`
        <sf-editor-accordion
          title=${title}
          ?open="${isExpanded}"
          @sf-accordion-toggle="${(e: CustomEvent<{open: boolean}>) => {
            this._expandedMap = new Map(this._expandedMap).set(
              devId,
              e.detail.open
            );
          }}"
          class="device-accordion"
        >
          ${repeat(
            groupEntities,
            (e) => e.entity_id,
            (e) =>
              renderEntityRow({
                hass: this.hass,
                entityId: e.entity_id,
                defaultIcon: this.config.default_icon,
                onRequest: (request) => this._request(request),
              })
          )}
          ${isExpanded ? this._renderHistoryLogs(groupEntityIds) : nothing}
        </sf-editor-accordion>
      `);
    }

    return html`${groups}`;
  }

  private _request({domain, service, data, success}: ServiceRequest): void {
    void this._callService(domain, service, data, success);
  }

  static getConfigElement(): HTMLElement {
    return document.createElement(`${TAG}-editor`);
  }

  static getStubConfig(): SciFiWaterManagementConfig {
    return {type: `custom:${TAG}`};
  }

  override getCardSize(): number {
    return this.config ? 7 : 3;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    [TAG]: SciFiWaterManagementCard;
  }
}
