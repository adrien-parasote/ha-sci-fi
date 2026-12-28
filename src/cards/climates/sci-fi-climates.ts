import {msg} from '@lit/localize';
import {type PropertyValues, type TemplateResult, html, nothing} from 'lit';
import {customElement, state} from 'lit/decorators.js';

import type {HexaCell} from '../../components/sf-hexa-row.js';
import {
  getClimateEntitiesExcluding,
  isClimateOn,
} from '../../selectors/climate.js';
import {
  getAreaById,
  getAreas,
  getAreasByFloor,
  getEntitiesByAreaAndDomain,
  getFloorById,
  getFloors,
  houseWasIncomplete,
} from '../../selectors/house.js';
import {sciFiCommonStyles} from '../../styles/common.js';
import {DOMAIN} from '../../types/domains.js';
import type {
  ClimateEntity,
  HassEntityEntry,
  HomeAssistantExt,
} from '../../types/ha.js';
import {SciFiBaseCard} from '../../utils/base-card.js';
import {errorMessage} from '../../utils/error-message.js';
import type {SciFiClimatesConfig} from './config.js';
import type {ModeChange, TemperatureChange} from './sf-radiator.js';
import {climateStyles} from './styles.js';

import '../../components/sf-hexa-row.js';
import './sf-radiator.js';

import {ENTITY_ID} from '../../types/entity-ids.js';

const TAG = 'sci-fi-climates';

/** How a radiator is turned on, the first it offers: `auto` hands it back to its own schedule. */
const MODES_ON = ['auto', 'heat', 'heat_cool'];

/** HA's season integration entity, read by the header for its icon and colour. */
const SEASON_ENTITY = ENTITY_ID.SEASON;

@customElement(TAG)
export class SciFiClimatesCard extends SciFiBaseCard {
  static override styles = [sciFiCommonStyles, climateStyles];

  protected override get usesRegistries(): boolean {
    return true;
  }

  protected override getRelevantEntities(): string[] {
    const entities = new Set<string>();
    const excluded = this.config.entities_to_exclude ?? [];

    for (const entityId of Object.keys(this.hass?.states || {})) {
      if (
        entityId.startsWith(`${DOMAIN.CLIMATE}.`) &&
        !excluded.includes(entityId)
      ) {
        entities.add(entityId);
      }
    }

    // With no climate entity at all there is nothing to watch, and an EMPTY list
    // is what base-card reads as "repaint on every hass change". Adding the
    // season unconditionally would make the list never empty and retire that
    // escape, so deleting the last climate entity left a stale radiator on
    // screen (review round 1).
    if (entities.size === 0) return [];

    // __displayHeader reads it for the season icon and colour; without it here,
    // shouldUpdate holds the old season until a climate entity happens to move.
    entities.add(SEASON_ENTITY);

    return Array.from(entities);
  }

  declare config: SciFiClimatesConfig;

  @state() private _active_floor_id: string | null = null;
  @state() private _active_area_id: string | null = null;

  override willUpdate(changedProperties: PropertyValues): void {
    super.willUpdate(changedProperties);
    const before = changedProperties.get('hass') as
      HomeAssistantExt | undefined;
    if (before && houseWasIncomplete(before, this.hass)) {
      this._active_floor_id = null;
      this._active_area_id = null;
    }
  }

  protected override renderCard(): TemplateResult {
    if (!this.hass || !this.config) return html``;

    const excluded = this.config.entities_to_exclude ?? [];
    const allClimates = getClimateEntitiesExcluding(this.hass, excluded);
    if (allClimates.length === 0) {
      // Was a bare French literal, so an English dashboard read French. The
      // vehicles card's own empty state goes through msg(); this one now does
      // too, which is what the amended vehicles.md:671 claims as the model.
      return html`<div class="empty-message">${msg('No radiator configured')}</div>`;
    }

    // The active floor was removed from Home Assistant: pick one again.
    if (
      this._active_floor_id &&
      !getFloorById(this.hass, this._active_floor_id)
    )
      this._active_floor_id = null;

    // Initialize active floor if empty
    if (!this._active_floor_id) {
      const allFloors = getFloors(this.hass);
      // Find first floor containing climates
      for (const floor of allFloors) {
        if (floor && this.__hasClimateInFloor(floor.floor_id, excluded)) {
          this._active_floor_id = floor.floor_id;
          break;
        }
      }
      // No floor holds a radiator: show the first floor rather than a blank card.
      if (!this._active_floor_id) {
        this._active_floor_id = allFloors[0]?.floor_id ?? null;
      }
    }

    // Initialize active area if empty or if we switched floor
    if (this._active_floor_id) {
      const areas = getAreasByFloor(this.hass, this._active_floor_id);
      const validAreaIds = areas.map((a) => a.area_id);

      if (
        !this._active_area_id ||
        !validAreaIds.includes(this._active_area_id)
      ) {
        this._active_area_id = null;
        for (const area of areas) {
          if (this.__hasClimateInArea(area.area_id, excluded)) {
            this._active_area_id = area.area_id;
            break;
          }
        }
      }
      // No area of the active floor holds a radiator: first area of the house.
      if (!this._active_area_id) {
        this._active_area_id = getAreas(this.hass)[0]?.area_id ?? null;
      }
    }

    return html`
      <ha-card>
        <div class="container">
          <div class="header">${this.__displayHeader()}</div>
          <div class="floors">${this.__displayFloors(excluded)}</div>
          <div class="floor-content">${this.__displayFloorInfo()}</div>
          <div class="areas">
            <div class="area-list">${this.__displayAreas(excluded)}</div>
            ${this.__displayAreaInfo(excluded)}
          </div>
        </div>
        <sf-toast></sf-toast>
      </ha-card>
    `;
  }

  private __getAverageTemperature(
    entities: readonly HassEntityEntry[]
  ): number | null {
    if (entities.length === 0) return null;
    let sum = 0;
    let count = 0;
    for (const entry of entities) {
      const state: ClimateEntity | undefined =
        this.hass.states[entry.entity_id];
      const temp = state?.attributes?.current_temperature;
      if (temp !== undefined && temp !== null) {
        sum += Number(temp);
        count++;
      }
    }
    return count > 0 ? Math.round((sum / count) * 10) / 10 : null;
  }

  private __hasClimateInArea(
    areaId: string,
    excluded: readonly string[]
  ): boolean {
    const climates = getEntitiesByAreaAndDomain(
      this.hass,
      areaId,
      DOMAIN.CLIMATE
    );
    return climates.some((c) => !excluded.includes(c.entity_id));
  }

  private __hasClimateInFloor(
    floorId: string,
    excluded: readonly string[]
  ): boolean {
    const areas = getAreasByFloor(this.hass, floorId);
    return areas.some((a) => this.__hasClimateInArea(a.area_id, excluded));
  }

  private __isFloorActive(
    floorId: string,
    excluded: readonly string[]
  ): boolean {
    const areas = getAreasByFloor(this.hass, floorId);
    for (const a of areas) {
      const climates = getEntitiesByAreaAndDomain(
        this.hass,
        a.area_id,
        DOMAIN.CLIMATE
      );
      for (const c of climates) {
        if (
          !excluded.includes(c.entity_id) &&
          isClimateOn(this.hass, c.entity_id)
        ) {
          return true;
        }
      }
    }
    return false;
  }

  private __isAreaActive(areaId: string, excluded: readonly string[]): boolean {
    const climates = getEntitiesByAreaAndDomain(
      this.hass,
      areaId,
      DOMAIN.CLIMATE
    );
    return climates.some(
      (c) =>
        !excluded.includes(c.entity_id) && isClimateOn(this.hass, c.entity_id)
    );
  }

  private __displayHeader(): TemplateResult {
    const excluded = this.config.entities_to_exclude ?? [];
    const allClimates = getClimateEntitiesExcluding(this.hass, excluded);
    const avgTemp = this.__getAverageTemperature(allClimates);
    const tempUnit = this.hass.config?.unit_system?.temperature || '°C';

    // Fallback season handling
    const seasonState = this.hass.states[SEASON_ENTITY]?.state;
    let seasonColor = '';
    let seasonIcon: TemplateResult | typeof nothing = nothing;

    if (seasonState === 'winter') {
      seasonColor = 'blue';
      seasonIcon = html`<sf-icon icon="mdi:snowflake"></sf-icon>`;
    } else if (seasonState === 'summer') {
      seasonColor = 'orange';
      seasonIcon = html`<sf-icon icon="mdi:white-balance-sunny"></sf-icon>`;
    } else if (seasonState === 'autumn') {
      seasonColor = 'yellow';
      seasonIcon = html`<sf-icon icon="mdi:leaf"></sf-icon>`;
    } else if (seasonState === 'spring') {
      seasonColor = 'green';
      seasonIcon = html`<sf-icon icon="mdi:flower"></sf-icon>`;
    }

    return html`
      <div class="info">
        <sf-icon icon="mdi:home-thermometer-outline"></sf-icon>
        <div class="text">
          ${avgTemp !== null ? `${avgTemp}${tempUnit}` : '--'}
        </div>
      </div>
        <div class="actions">${this.__displayActionHeader(allClimates)}</div>
      <div class="season ${seasonColor}">
        ${seasonIcon}
      </div>
    `;
  }

  private __displayActionHeader(
    entities: readonly HassEntityEntry[]
  ): TemplateResult {
    if (!this.config.header?.display) return html``;

    const active = entities.some((c) => isClimateOn(this.hass, c.entity_id));
    const h = this.config.header;
    const icon = active
      ? h.icon_summer_state || 'mdi:thermometer-chevron-down'
      : h.icon_winter_state || 'mdi:thermometer-chevron-up';
    const headerMsg = active
      ? h.message_summer_state || msg('Summer time')
      : h.message_winter_state || msg('Winter is coming');

    return html`<div class="action" @click="${() => void this.__globalOnOffClimates(entities, active)}">
      <sf-icon .icon=${icon}></sf-icon>
      <div>${headerMsg}</div>
    </div>`;
  }

  /** Turns every radiator off, or on in its own way, and tells the outcome once all have answered. */
  private async __globalOnOffClimates(
    allClimates: readonly HassEntityEntry[],
    isCurrentlyActive: boolean
  ): Promise<void> {
    const wanted = isCurrentlyActive ? ['off'] : MODES_ON;
    const calls = allClimates.flatMap(({entity_id}) => {
      const attributes: ClimateEntity['attributes'] | undefined =
        this.hass.states[entity_id]?.attributes;
      const offered = attributes?.hvac_modes ?? ['off', 'heat'];
      const mode = wanted.find((m) => offered.includes(m));
      return mode === undefined
        ? []
        : [{entity_id, mode, name: attributes?.friendly_name ?? entity_id}];
    });
    if (calls.length === 0) return;
    const results = await Promise.allSettled(
      calls.map(({entity_id, mode}) =>
        this.hass.callService(DOMAIN.CLIMATE, 'set_hvac_mode', {
          entity_id,
          hvac_mode: mode,
        })
      )
    );
    const failures = results.flatMap((result, i) =>
      result.status === 'rejected'
        ? [`${calls[i]!.name}: ${errorMessage(result.reason)}`]
        : []
    );
    if (failures.length > 0) this._showToast(true, failures.join(', '));
    else this._showToast(false, msg('Mode applied'));
  }

  private __displayFloors(excluded: readonly string[]): TemplateResult {
    const floors = getFloors(this.hass).filter(
      (f) => f && this.__hasClimateInFloor(f.floor_id, excluded)
    );

    const cells = floors.map((floor) => {
      return {
        id: floor.floor_id,
        name: floor.name,
        state: this._active_floor_id === floor.floor_id ? 'on' : 'off',
        selected: this._active_floor_id === floor.floor_id,
        active: this.__isFloorActive(floor.floor_id, excluded) ? 'on' : 'off',
        icon: floor.icon || 'mdi:home-floor-1',
      };
    });
    return html`<sf-hexa-row
      .cells=${cells}
      @cell-selected="${this.__onFloorSelect}"
    ></sf-hexa-row>`;
  }

  private __onFloorSelect(e: CustomEvent<{cell: HexaCell}>): void {
    e.preventDefault();
    e.stopPropagation();
    this._active_floor_id = e.detail.cell.id;
  }

  private __displayFloorInfo(): TemplateResult | typeof nothing {
    if (!this._active_floor_id) return nothing;
    const floor = getFloorById(this.hass, this._active_floor_id);
    if (!floor) return nothing;

    const excluded = this.config.entities_to_exclude ?? [];
    const areas = getAreasByFloor(this.hass, this._active_floor_id);
    let allFloorClimates: HassEntityEntry[] = [];
    for (const a of areas) {
      const clim = getEntitiesByAreaAndDomain(
        this.hass,
        a.area_id,
        DOMAIN.CLIMATE
      );
      allFloorClimates = [
        ...allFloorClimates,
        ...clim.filter((c) => !excluded.includes(c.entity_id)),
      ];
    }

    const avgTemp = this.__getAverageTemperature(allFloorClimates);
    const tempUnit = this.hass.config?.unit_system?.temperature || '°C';

    const icon = avgTemp !== null ? 'mdi:thermometer' : 'mdi:thermometer-off';
    const label = avgTemp !== null ? `${avgTemp}${tempUnit}` : msg('Off');

    return html`
      <div class="title ${avgTemp === null ? 'off' : 'on'}">${floor.name} -</div>
      <div class="temperature ${avgTemp === null ? 'off' : 'on'}">
        <sf-icon .icon=${icon}></sf-icon>
        <div>${label}</div>
      </div>
    `;
  }

  private __displayAreas(
    excluded: readonly string[]
  ): TemplateResult | typeof nothing {
    if (!this._active_floor_id) return nothing;
    const areas = getAreasByFloor(this.hass, this._active_floor_id).filter(
      (a) => this.__hasClimateInArea(a.area_id, excluded)
    );

    const cells = areas.map((area) => {
      return {
        id: area.area_id,
        name: area.name,
        state: this._active_area_id === area.area_id ? 'on' : 'off',
        selected: this._active_area_id === area.area_id,
        active: this.__isAreaActive(area.area_id, excluded) ? 'on' : 'off',
        icon: area.icon || 'mdi:sofa',
      };
    });
    return html`<sf-hexa-row
      .cells=${cells}
      @cell-selected="${this.__onAreaSelect}"
    ></sf-hexa-row>`;
  }

  private __onAreaSelect(e: CustomEvent<{cell: HexaCell}>): void {
    e.preventDefault();
    e.stopPropagation();
    this._active_area_id = e.detail.cell.id;
  }

  private __displayAreaInfo(
    excluded: readonly string[]
  ): TemplateResult | typeof nothing {
    if (!this._active_area_id) return nothing;
    const area = getAreaById(this.hass, this._active_area_id);
    if (!area) return nothing;

    const active = this.__isAreaActive(area.area_id, excluded);
    const climates = getEntitiesByAreaAndDomain(
      this.hass,
      area.area_id,
      DOMAIN.CLIMATE
    ).filter((c) => !excluded.includes(c.entity_id));

    return html`
      <div class="area-content ${active ? 'on' : 'off'}">
        <div class="climates">
          <div class="title">${area.name}</div>
          <div class="slider">
            <div class="number">${climates.map(() => html`<div></div>`)}</div>
            <div class="slides">${this.__displayAreaClimates(climates)}</div>
          </div>
        </div>
      </div>
    `;
  }

  private __displayAreaClimates(
    climates: readonly HassEntityEntry[]
  ): TemplateResult[] {
    const cardStyles = {
      state: {
        icons: this.config.state_icons || {},
        colors: this.config.state_colors || {},
      },
      mode: {
        icons: this.config.mode_icons || {},
        colors: this.config.mode_colors || {},
      },
    };

    const tempUnit = this.hass.config?.unit_system?.temperature || '°C';

    return climates.map(
      (climate) => html`<div class="climate">
        <sf-radiator
          id="${climate.entity_id}"
          .climateEntity="${this.hass.states[climate.entity_id]}"
          .unit="${tempUnit}"
          .cardStyles="${cardStyles}"
          @change-preset-mode="${this._changePresetMode}"
          @change-hvac-mode="${this._changeHvacMode}"
          @change-temperature="${this._changeTemperature}"
        ></sf-radiator>
      </div>`
    );
  }

  private _changeTemperature(e: CustomEvent<TemperatureChange>): void {
    void this._callService(
      DOMAIN.CLIMATE,
      'set_temperature',
      {entity_id: e.detail.id, temperature: e.detail.temperature},
      msg('Temperature changed')
    );
  }

  private _changeHvacMode(e: CustomEvent<ModeChange>): void {
    void this._callService(
      DOMAIN.CLIMATE,
      'set_hvac_mode',
      {entity_id: e.detail.id, hvac_mode: e.detail.mode},
      msg('HVAC mode changed')
    );
  }

  private _changePresetMode(e: CustomEvent<ModeChange>): void {
    void this._callService(
      DOMAIN.CLIMATE,
      'set_preset_mode',
      {entity_id: e.detail.id, preset_mode: e.detail.mode},
      msg('Preset changed')
    );
  }

  override getCardSize(): number {
    return this.config ? 13 : 3;
  }

  static getConfigElement(): HTMLElement {
    return document.createElement(`${TAG}-editor`);
  }

  static getStubConfig(): SciFiClimatesConfig {
    return {
      type: `custom:${TAG}`,
      header: {display: true},
    };
  }
}

declare global {
  interface HTMLElementTagNameMap {
    [TAG]: SciFiClimatesCard;
  }
}
