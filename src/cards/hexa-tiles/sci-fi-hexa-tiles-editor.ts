/**
 * <sci-fi-hexa-tiles-editor> — Graphical editor for the sci-fi-hexa-tiles card.
 *
 * Port fidèle du JS original (issue-13 branch):
 *   1. Section plate En-Tête   — header_message (toujours visible)
 *   2. Section plate Météo     — toggle + accordion (ouvert) avec: entity, link,
 *                                alert entity, 4 alert state values
 *   3. Accordéons per-tile     — Entity (standalone/kind), Appearance, Technical, Actions, Visibility
 *
 * Spec 10 § sci-fi-hexa-tiles-editor
 */
import {msg, str} from '@lit/localize';
import {type TemplateResult, css, html, nothing} from 'lit';
import {customElement, state} from 'lit/decorators.js';

import type {EditorHassEntity} from '../../components/editor-inputs/sf-editor-dropdown-entity.js';
import type {InputUpdateDetail} from '../../components/editor-inputs/sf-editor-input.js';
import {sciFiEditorCommonStyles} from '../../styles/editor-common.js';
import type {HomeAssistantExt} from '../../types/ha.js';
import {SciFiBaseEditor} from '../../utils/base-editor.js';
import {withKey} from '../../utils/with-key.js';
import type {
  SciFiHexaTileConfig,
  SciFiHexaTileStateStyle,
  SciFiHexaTilesConfig,
  SciFiHexaTilesWeatherConfig,
} from './config.js';
import {isStandalone} from './sci-fi-hexa-tiles-quick-actions.js';

import '../../components/editor-inputs/sf-editor-input.js';
import '../../components/editor-inputs/sf-editor-dropdown.js';
import '../../components/editor-inputs/sf-editor-dropdown-entity.js';
import '../../components/editor-inputs/sf-editor-dropdown-icon.js';
import '../../components/editor-inputs/sf-editor-multi-entity.js';
import '../../components/editor-inputs/sf-editor-chips.js';
import '../../components/editor-inputs/sf-editor-accordion.js';
import '../../components/editor-inputs/sf-editor-action.js';
import '../../components/editor-inputs/sf-editor-color-picker.js';
import '../../components/sf-toggle-switch/sf-toggle-switch.js';
import '../../components/sf-icon/sf-icon.js';
import '../../components/buttons/sf-button.js';

import {DOMAIN} from '../../types/domains.js';
import {hexaTilesLabels, hexaTilesSectionIcons} from './labels.js';

/** Alert state colour fields — values are the HA state strings (e.g. "Vert", "Jaune"). */
const ALERT_FIELDS: {
  field: 'state_green' | 'state_yellow' | 'state_orange' | 'state_red';
  labelKey: string;
}[] = [
  {field: 'state_green', labelKey: 'input-alert-green'},
  {field: 'state_yellow', labelKey: 'input-alert-yellow'},
  {field: 'state_orange', labelKey: 'input-alert-orange'},
  {field: 'state_red', labelKey: 'input-alert-red'},
];

/** The three gesture actions of a tile, in editor order (FR-11). */
const ACTION_FIELDS: {
  field: 'tap_action' | 'hold_action' | 'double_tap_action';
  labelKey: string;
}[] = [
  {field: 'tap_action', labelKey: 'input-tap-action'},
  {field: 'hold_action', labelKey: 'input-hold-action'},
  {field: 'double_tap_action', labelKey: 'input-double-tap-action'},
];

/** FR-12: keys offered first by « Add state », then state_<n>. */
const STATE_KEY_CANDIDATES = ['on', 'off', 'open', 'closed'];

type StateEntry = [string, SciFiHexaTileStateStyle];

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** An emptied action (null, '', {}) removes its key (FR-11). */
const isEmptyAction = (v: unknown): boolean =>
  v === null ||
  v === undefined ||
  v === '' ||
  (isPlainObject(v) && Object.keys(v).length === 0);

/** A HA person entity enriched for the visibility editor. */
interface PersonEntry {
  entityId: string;
  friendlyName: string;
  entityPicture: string | null; // URL or null
}

@customElement('sci-fi-hexa-tiles-editor')
export class SciFiHexaTilesEditor extends SciFiBaseEditor {
  protected override get cardLabels(): Record<string, string> {
    return hexaTilesLabels();
  }

  protected override get cardSectionIcons(): Record<string, string> {
    return hexaTilesSectionIcons();
  }

  @state() private _weatherEntities: EditorHassEntity[] = [];
  @state() private _people: PersonEntry[] = [];
  @state() private _entitiesByDomain: Record<string, EditorHassEntity[]> = {};

  static override styles = [
    sciFiEditorCommonStyles,
    css`
    .hint {
      margin: 4px 0 8px;
      font-size: 0.75rem;
      color: var(--editor-text-secondary, rgba(224, 232, 255, 0.6));
    }
    .state-row {
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding: 8px 0;
      border-top: 1px solid var(--editor-border, rgba(0, 210, 255, 0.15));
    }
  `,
  ];

  protected override onHass(hass: HomeAssistantExt): void {
    const allEntities = Object.values(hass.states);

    // Always recompute persons — their picture/name can change at any time.
    const people = allEntities
      .filter((e) => e.entity_id.startsWith(`${DOMAIN.PERSON}.`))
      .map((e) => ({
        entityId: e.entity_id,
        friendlyName: e.attributes['friendly_name'] ?? e.entity_id,
        entityPicture:
          (e.attributes['entity_picture'] as string | undefined) ?? null,
      }));
    // Avoid triggering a re-render if the list hasn't changed.
    if (JSON.stringify(people) !== JSON.stringify(this._people)) {
      this._people = people;
    }

    // Entities by domain — computed once (heavy, rarely changes at runtime).
    if (Object.keys(this._entitiesByDomain).length > 0) return;

    this._weatherEntities = allEntities
      .filter((e) => e.entity_id.startsWith(`${DOMAIN.WEATHER}.`))
      .map((e) => ({
        entity_id: e.entity_id,
        attributes: {
          friendly_name: e.attributes['friendly_name'],
          icon: e.attributes['icon'],
        },
      }));

    // Every domain of the house: the card counts the states of whichever one a tile names.
    const byDomain: Record<string, EditorHassEntity[]> = {};
    for (const e of allEntities) {
      (byDomain[e.entity_id.split('.')[0]!] ??= []).push({
        entity_id: e.entity_id,
        attributes: {
          friendly_name: e.attributes['friendly_name'],
          icon: e.attributes['icon'],
        },
      });
    }
    this._entitiesByDomain = byDomain;
  }

  // ─── Config mutation helpers ───────────────────────────────────────────────

  private _updateHeaderMessage(e: CustomEvent<InputUpdateDetail>): void {
    const newConfig = this._getNewConfig<SciFiHexaTilesConfig>();
    (newConfig as unknown as Record<string, unknown>)['header_message'] =
      e.detail.value || undefined;
    this._dispatchChange(newConfig);
  }

  private _toggleWeather(e: CustomEvent<{checked: boolean}>): void {
    const newConfig = this._getNewConfig<SciFiHexaTilesConfig>();
    newConfig.weather = {
      ...(newConfig.weather ?? {weather_entity: ''}),
      activate: e.detail.checked,
    };
    this._dispatchChange(newConfig);
  }

  /** Updates a top-level field inside config.weather (entity, link, alert states…). */
  private _updateWeatherField(field: string, value: string): void {
    const newConfig = this._getNewConfig<SciFiHexaTilesConfig>();
    newConfig.weather = {
      ...(newConfig.weather ?? {}),
      [field]: value || undefined,
    } as unknown as SciFiHexaTilesWeatherConfig;
    this._dispatchChange(newConfig);
  }

  /** The domain goes with the switch while no entity is chosen: a tile that names a domain alone counts it. */
  private _setStandalone(index: number, standalone: boolean): void {
    const newConfig = this._getNewConfig<SciFiHexaTilesConfig>();
    const tiles = (newConfig.tiles ?? []).map((tile, i) => {
      if (i !== index) return tile;
      const next = {...tile, standalone};
      return standalone && !tile.entity
        ? withKey(next, 'entity_kind', undefined)
        : next;
    });
    this._dispatchChange({...newConfig, tiles} as SciFiHexaTilesConfig);
  }

  /** Sets one key of a tile; an emptied value removes it. */
  private _updateTileField(index: number, field: string, value: unknown): void {
    const newConfig = this._getNewConfig<SciFiHexaTilesConfig>();
    const tiles = [...(newConfig.tiles ?? [])].map((t) => ({
      ...t,
    })) as unknown as SciFiHexaTileConfig[];
    tiles[index] = withKey(tiles[index], field, value);
    (newConfig as unknown as Record<string, unknown>)['tiles'] = tiles;
    this._dispatchChange(newConfig);
  }

  /** FR-11: `pending_timeout` is written as a number; anything non-numeric removes it. */
  private _setPendingTimeout(index: number, raw: string): void {
    const n = Number(raw);
    this._updateTileField(
      index,
      'pending_timeout',
      raw.trim() !== '' && Number.isFinite(n) ? n : undefined
    );
  }

  private _stateEntries(tile: SciFiHexaTileConfig): StateEntry[] {
    if (!isPlainObject(tile.states)) return [];
    return Object.entries(tile.states).map(([k, v]) => [
      k,
      isPlainObject(v) ? {...v} : {},
    ]);
  }

  /** The last entry removed takes `states` away (FR-12). */
  private _writeStates(index: number, entries: StateEntry[]): void {
    this._updateTileField(
      index,
      'states',
      entries.length > 0 ? Object.fromEntries(entries) : undefined
    );
  }

  private _addState(index: number, tile: SciFiHexaTileConfig): void {
    const entries = this._stateEntries(tile);
    const taken = new Set(entries.map(([k]) => k));
    let key = STATE_KEY_CANDIDATES.find((k) => !taken.has(k));
    for (let n = 1; key === undefined; n++) {
      if (!taken.has(`state_${n}`)) key = `state_${n}`;
    }
    this._writeStates(index, [...entries, [key, {}]]);
  }

  /**
   * FR-12: a rename is committed when the key field is left (focusout) or on Enter, never per keystroke;
   * it keeps the entry and its position; onto an existing or empty key it is refused and the field restored.
   * The field typed into has already rendered the typed key, so writing the old key back to the host's
   * `value` re-renders its inner `<input>`.
   */
  private _renameState(
    index: number,
    tile: SciFiHexaTileConfig,
    at: number,
    field: {value: string}
  ): void {
    const entries = this._stateEntries(tile);
    const current = entries[at];
    if (!current) return;
    const [oldKey, entry] = current;
    const newKey = field.value;
    if (newKey === oldKey) return;
    if (!newKey || entries.some(([k]) => k === newKey)) {
      field.value = oldKey;
      return;
    }
    this._writeStates(
      index,
      entries.map((pair, i): StateEntry => (i === at ? [newKey, entry] : pair))
    );
  }

  /** An emptied field removes its sub-key (FR-12). */
  private _setStateField(
    index: number,
    tile: SciFiHexaTileConfig,
    at: number,
    field: keyof SciFiHexaTileStateStyle,
    value: string
  ): void {
    const entries = this._stateEntries(tile);
    const current = entries[at];
    if (!current) return;
    const next: Record<string, string> = {
      ...(current[1] as Record<string, string>),
    };
    if (value) next[field] = value;
    else delete next[field];
    this._writeStates(
      index,
      entries.map((pair, i): StateEntry =>
        i === at ? [current[0], next] : pair
      )
    );
  }

  private _removeState(
    index: number,
    tile: SciFiHexaTileConfig,
    at: number
  ): void {
    this._writeStates(
      index,
      this._stateEntries(tile).filter((_, i) => i !== at)
    );
  }

  private _updateTileExclude(
    index: number,
    e: CustomEvent<InputUpdateDetail>
  ): void {
    const newConfig = this._getNewConfig<SciFiHexaTilesConfig>();
    const tiles = [...(newConfig.tiles ?? [])].map((t) => ({
      ...t,
    })) as unknown as SciFiHexaTileConfig[];
    const current = [...(tiles[index]!.entities_to_exclude ?? [])];
    if (e.detail.type === 'add') {
      current.push(e.detail.value);
    } else if (e.detail.type === 'remove') {
      current.splice(parseInt(e.detail.value, 10), 1);
    }
    tiles[index] = {...tiles[index], entities_to_exclude: current};
    (newConfig as unknown as Record<string, unknown>)['tiles'] = tiles;
    this._dispatchChange(newConfig);
  }

  private _updateTileStateOn(
    index: number,
    e: CustomEvent<InputUpdateDetail>
  ): void {
    const newConfig = this._getNewConfig<SciFiHexaTilesConfig>();
    const tiles = [...(newConfig.tiles ?? [])].map((t) => ({
      ...t,
    })) as unknown as SciFiHexaTileConfig[];
    const current = [...(tiles[index]!.state_on ?? [])];
    if (e.detail.type === 'add') {
      current.push(e.detail.value);
    } else if (e.detail.type === 'remove') {
      current.splice(parseInt(e.detail.value, 10), 1);
    }
    tiles[index] = {...tiles[index], state_on: current};
    (newConfig as unknown as Record<string, unknown>)['tiles'] = tiles;
    this._dispatchChange(newConfig);
  }

  private _toggleVisibility(index: number, personEntityId: string): void {
    const newConfig = this._getNewConfig<SciFiHexaTilesConfig>();
    const tiles = [...(newConfig.tiles ?? [])].map((t) => ({
      ...t,
    })) as unknown as SciFiHexaTileConfig[];
    const tile = tiles[index]!;
    const current = [...(tile.visibility ?? [])];
    const idx = current.indexOf(personEntityId);
    if (idx === -1) {
      current.push(personEntityId);
    } else {
      current.splice(idx, 1);
    }
    tiles[index] = {...tile, visibility: current};
    (newConfig as unknown as Record<string, unknown>)['tiles'] = tiles;
    this._dispatchChange(newConfig);
  }

  private _addTile(): void {
    const newConfig = this._getNewConfig<SciFiHexaTilesConfig>();
    const tiles = [...(newConfig.tiles ?? [])].map((t) => ({
      ...t,
    })) as unknown as SciFiHexaTileConfig[];
    tiles.push({
      entity_kind: 'light',
      entities_to_exclude: [],
      active_icon: 'mdi:lightbulb-on-outline',
      inactive_icon: 'mdi:lightbulb-outline',
      name: msg('Lights'),
      state_on: ['on'],
      visibility: [],
    });
    (newConfig as unknown as Record<string, unknown>)['tiles'] = tiles;
    this._dispatchChange(newConfig);
  }

  private _removeTile(index: number): void {
    const newConfig = this._getNewConfig<SciFiHexaTilesConfig>();
    const tiles = [...(newConfig.tiles ?? [])].map((t) => ({
      ...t,
    })) as unknown as SciFiHexaTileConfig[];
    tiles.splice(index, 1);
    (newConfig as unknown as Record<string, unknown>)['tiles'] = tiles;
    this._dispatchChange(newConfig);
  }

  // ─── Section renders ───────────────────────────────────────────────────────

  /** En-Tête — always visible, flat section */
  private _renderHeader(config: SciFiHexaTilesConfig): TemplateResult {
    return html`
      <section>
        <h1>${this.getSectionTitle('section-title-header')}</h1>
        <sf-editor-input
          element-id="header_message"
          kind=""
          label="${this.getLabel('input-message-text')} ${this.getLabel('text-optional')}"
          icon="mdi:cursor-text"
          .value="${config.header_message ?? ''}"
          @input-update="${this._updateHeaderMessage}"
        ></sf-editor-input>
      </section>
    `;
  }

  /** Météo — flat section with toggle, then an open accordion when active */
  private _renderWeather(config: SciFiHexaTilesConfig): TemplateResult {
    const weatherActive = config.weather?.activate ?? false;
    return html`
      <section>
        <h1>${this.getSectionTitle('section-title-weather')}</h1>
        <sf-toggle-switch
          .checked="${weatherActive}"
          label="${this.getLabel('text-switch-hexa-add-weather-tile')}"
          @sf-toggle-change="${this._toggleWeather}"
        ></sf-toggle-switch>

        ${weatherActive ? this._renderWeatherEntities(config) : nothing}
      </section>
    `;
  }

  /** Inner accordion (open by default) with all weather fields */
  private _renderWeatherEntities(config: SciFiHexaTilesConfig): TemplateResult {
    return html`
      <sf-editor-accordion
        title="${this.getLabel('section-title-weather')}"
        icon="mdi:weather-partly-snowy-rainy"
        element-id="weather-detail"
        ?open="${true}"
      >
        <sf-editor-dropdown-entity
          element-id="weather_entity"
          kind="weather_entity"
          required
          label="${this.getLabel('input-weather-entity')} ${this.getLabel('text-required')}"
          icon="mdi:weather-sunny"
          .value="${config.weather?.weather_entity ?? ''}"
          .items="${this._weatherEntities}"
          @input-update="${(e: CustomEvent<InputUpdateDetail>) => this._updateWeatherField('weather_entity', e.detail.value)}"
        ></sf-editor-dropdown-entity>

        <sf-editor-input
          element-id="weather_link"
          kind="link"
          label="${this.getLabel('input-link')} ${this.getLabel('text-optional')}"
          icon="mdi:link-edit"
          .value="${config.weather?.link ?? ''}"
          @input-update="${(e: CustomEvent<InputUpdateDetail>) => this._updateWeatherField('link', e.detail.value)}"
        ></sf-editor-input>

        <sf-editor-input
          element-id="weather_alert_entity"
          kind="weather_alert_entity"
          label="${this.getLabel('input-weather-alert-entity-id')}"
          icon="mdi:weather-sunny-alert"
          .value="${config.weather?.weather_alert_entity ?? ''}"
          @input-update="${(e: CustomEvent<InputUpdateDetail>) => this._updateWeatherField('weather_alert_entity', e.detail.value)}"
        ></sf-editor-input>

        ${ALERT_FIELDS.map(
          ({field, labelKey}) => html`
          <sf-editor-input
            element-id="${field}"
            kind="weather_entity"
            label="${this.getLabel(labelKey)}"
            icon="mdi:state-machine"
            .value="${(config.weather as Record<string, string> | undefined)?.[field] ?? ''}"
            @input-update="${(e: CustomEvent<InputUpdateDetail>) => this._updateWeatherField(field, e.detail.value)}"
          ></sf-editor-input>
        `
        )}
      </sf-editor-accordion>
    `;
  }

  /** Tuiles — one accordion per tile (first open, others closed) */
  private _renderTiles(tiles: readonly SciFiHexaTileConfig[]): TemplateResult {
    return html`
      ${tiles.map((tile, i) => this._renderTile(tile, i, tiles.length))}
      <button class="add-btn" @click="${this._addTile}">
        + ${this.getLabel('action-add-tile')}
      </button>
    `;
  }

  private _renderTile(
    tile: SciFiHexaTileConfig,
    index: number,
    total: number
  ): TemplateResult {
    const title =
      tile.name ||
      tile.entity ||
      tile.entity_kind ||
      `${this.getLabel('section-title-tile')} ${index + 1}`;

    return html`
      <sf-editor-accordion
        title="${title}"
        element-id="${index}"
        icon="mdi:hexagon-slice-6"
        ?deletable="${total > 1}"
        ?open="${index === 0}"
        @input-update="${(e: CustomEvent<InputUpdateDetail>) => {
          if (e.detail.type === 'remove' && e.detail.kind === 'accordion')
            this._removeTile(index);
        }}"
      >
        ${this._renderTileEntity(tile, index)}
        ${this._renderTileAppearance(tile, index)}
        ${this._renderTileTechnical(tile, index)}
        ${this._renderTileActions(tile, index)}
        ${this._renderVisibility(tile, index)}
      </sf-editor-accordion>
    `;
  }

  /** A tile targets either one standalone entity, or a whole domain minus exclusions. */
  private _renderTileEntity(
    tile: SciFiHexaTileConfig,
    index: number
  ): TemplateResult {
    const domainItems = tile.entity_kind
      ? (this._entitiesByDomain[tile.entity_kind] ?? [])
      : [];
    return html`
      <section>
        <h1>${this.getSectionTitle('section-title-entity')}</h1>
        <sf-toggle-switch
          .checked="${isStandalone(tile)}"
          label="${this.getLabel('text-switch-hexa-standalone')}"
          @sf-toggle-change="${(e: CustomEvent<{checked: boolean}>) => this._setStandalone(index, e.detail.checked)}"
        ></sf-toggle-switch>

        ${
          isStandalone(tile)
            ? html`
            <sf-editor-dropdown-entity
              element-id="entity"
              kind="entity"
              required
              label="${this.getLabel('section-title-entity')} ${this.getLabel('text-required')}"
              .value="${tile.entity ?? ''}"
              .items="${Object.values(this._entitiesByDomain).flat()}"
              @input-update="${(e: CustomEvent<InputUpdateDetail>) => this._updateTileField(index, 'entity', e.detail.value)}"
            ></sf-editor-dropdown-entity>
          `
            : html`
            <sf-editor-dropdown
              element-id="entity_kind"
              kind="entity_kind"
              required
              label="${this.getLabel('input-entity-kind')} ${this.getLabel('text-required')}"
              .value="${tile.entity_kind ?? ''}"
              .items="${Object.keys(this._entitiesByDomain).sort()}"
              @input-update="${(e: CustomEvent<InputUpdateDetail>) => this._updateTileField(index, 'entity_kind', e.detail.value)}"
            ></sf-editor-dropdown>
            <sf-editor-multi-entity
              element-id="entities_to_exclude"
              kind="entities_to_exclude"
              label="${this.getLabel('input-entities-to-exclude')} ${this.getLabel('text-optional')}"
              .values="${[...(tile.entities_to_exclude ?? [])]}"
              .items="${domainItems}"
              @input-update="${(e: CustomEvent<InputUpdateDetail>) => this._updateTileExclude(index, e)}"
            ></sf-editor-multi-entity>
          `
        }
      </section>
    `;
  }

  private _renderTileAppearance(
    tile: SciFiHexaTileConfig,
    index: number
  ): TemplateResult {
    return html`
      <section>
        <h1>${this.getSectionTitle('section-title-appearance')}</h1>
        <sf-editor-input
          element-id="name"
          kind="name"
          label="${this.getLabel('input-name')} ${this.getLabel('text-optional')}"
          .value="${tile.name ?? ''}"
          @input-update="${(e: CustomEvent<InputUpdateDetail>) => this._updateTileField(index, 'name', e.detail.value)}"
        ></sf-editor-input>
        <sf-editor-dropdown-icon
          element-id="active_icon"
          kind="active_icon"
          label="${this.getLabel('input-active-icon')} ${this.getLabel('text-optional')}"
          .value="${tile.active_icon ?? ''}"
          @input-update="${(e: CustomEvent<InputUpdateDetail>) => this._updateTileField(index, 'active_icon', e.detail.value)}"
        ></sf-editor-dropdown-icon>
        <sf-editor-dropdown-icon
          element-id="inactive_icon"
          kind="inactive_icon"
          label="${this.getLabel('input-inactive-icon')} ${this.getLabel('text-optional')}"
          .value="${tile.inactive_icon ?? ''}"
          @input-update="${(e: CustomEvent<InputUpdateDetail>) => this._updateTileField(index, 'inactive_icon', e.detail.value)}"
        ></sf-editor-dropdown-icon>
      </section>
    `;
  }

  private _renderTileTechnical(
    tile: SciFiHexaTileConfig,
    index: number
  ): TemplateResult {
    return html`
      <section>
        <h1>${this.getSectionTitle('section-title-technical')}</h1>
        <sf-editor-chips
          element-id="state_on"
          kind="state_on"
          label="${this.getLabel('input-states-on')} ${this.getLabel('text-required')}"
          .values="${[...(tile.state_on ?? [])]}"
          @input-update="${(e: CustomEvent<InputUpdateDetail>) => this._updateTileStateOn(index, e)}"
        ></sf-editor-chips>
        <sf-editor-input
          element-id="state_error"
          kind="state_error"
          label="${this.getLabel('input-state-error')} ${this.getLabel('text-optional')}"
          icon="mdi:alert-circle"
          .value="${tile.state_error ?? ''}"
          @input-update="${(e: CustomEvent<InputUpdateDetail>) => this._updateTileField(index, 'state_error', e.detail.value)}"
        ></sf-editor-input>
        <sf-editor-input
          element-id="link"
          kind="link"
          label="${this.getLabel('input-link')} ${this.getLabel('text-optional')}"
          icon="mdi:link-edit"
          .value="${tile.link ?? ''}"
          @input-update="${(e: CustomEvent<InputUpdateDetail>) => this._updateTileField(index, 'link', e.detail.value)}"
        ></sf-editor-input>
      </section>
    `;
  }

  /** FR-11 / FR-12: gestures, second line, pending timeout and the per-state styles. */
  private _renderTileActions(
    tile: SciFiHexaTileConfig,
    index: number
  ): TemplateResult {
    const current = tile.entity
      ? this.hass?.states[tile.entity]?.state
      : undefined;
    return html`
      <sf-editor-accordion
        title="${this.getLabel('section-title-actions')}"
        element-id="actions"
        icon="mdi:gesture-tap"
      >
        <sf-editor-input
          element-id="subtitle"
          kind="subtitle"
          label="${this.getLabel('input-subtitle')} ${this.getLabel('text-optional')}"
          .value="${tile.subtitle ?? ''}"
          @input-update="${(e: CustomEvent<InputUpdateDetail>) => this._updateTileField(index, 'subtitle', e.detail.value)}"
        ></sf-editor-input>
        <sf-editor-input
          element-id="pending_timeout"
          kind="pending_timeout"
          type="number"
          label="${this.getLabel('input-pending-timeout')} ${this.getLabel('text-optional')}"
          .value="${tile.pending_timeout !== undefined ? String(tile.pending_timeout) : ''}"
          @input-update="${(e: CustomEvent<InputUpdateDetail>) => this._setPendingTimeout(index, e.detail.value)}"
        ></sf-editor-input>
        ${ACTION_FIELDS.map(
          ({field, labelKey}) => html`
          <sf-editor-action
            element-id="${field}"
            .label="${this.getLabel(labelKey)}"
            .hass="${this.hass}"
            .value="${tile[field]}"
            @input-update="${(
              e: CustomEvent<{value: SciFiHexaTileConfig['tap_action'] | null}>
            ) =>
              this._updateTileField(
                index,
                field,
                isEmptyAction(e.detail.value) ? undefined : e.detail.value
              )}"
          ></sf-editor-action>
        `
        )}
        <p class="hint">${this.getLabel('hint-double-tap-delay')}</p>
        ${
          current !== undefined
            ? html`<p class="hint">${this.getLabel('hint-current-state')} <code>${current}</code></p>`
            : nothing
        }
        ${this._stateEntries(tile).map(([key, entry], at) => this._renderStateRow(tile, index, at, key, entry))}
        <button class="add-btn add-state-btn" @click="${() => this._addState(index, tile)}">
          + ${this.getLabel('action-add-state')}
        </button>
      </sf-editor-accordion>
    `;
  }

  private _renderStateRow(
    tile: SciFiHexaTileConfig,
    index: number,
    at: number,
    key: string,
    entry: SciFiHexaTileStateStyle
  ): TemplateResult {
    const field =
      (name: keyof SciFiHexaTileStateStyle) =>
      (e: CustomEvent<InputUpdateDetail>) =>
        this._setStateField(index, tile, at, name, e.detail.value);
    return html`
      <div class="state-row">
        <sf-editor-input
          element-id="state_key"
          kind="state_key"
          label="${this.getLabel('input-state-key')}"
          .value="${key}"
          @focusout="${(e: FocusEvent) => this._renameState(index, tile, at, e.currentTarget as unknown as {value: string})}"
          @keydown="${(e: KeyboardEvent) => {
            if (e.key === 'Enter')
              this._renameState(
                index,
                tile,
                at,
                e.currentTarget as unknown as {value: string}
              );
          }}"
        ></sf-editor-input>
        <sf-editor-color-picker
          element-id="state_color"
          kind="state_color"
          label="${this.getLabel('input-state-color')}"
          .value="${entry.color ?? ''}"
          @input-update="${field('color')}"
        ></sf-editor-color-picker>
        <sf-editor-dropdown-icon
          element-id="state_icon"
          kind="state_icon"
          label="${this.getLabel('input-state-icon')}"
          .value="${entry.icon ?? ''}"
          @input-update="${field('icon')}"
        ></sf-editor-dropdown-icon>
        <sf-editor-input
          element-id="state_label"
          kind="state_label"
          label="${this.getLabel('input-state-label')}"
          .value="${entry.label ?? ''}"
          @input-update="${field('label')}"
        ></sf-editor-input>
        <sf-button
          class="state-remove"
          icon="mdi:delete-outline"
          label="${this.getLabel('action-remove-state')}"
          @button-click="${() => this._removeState(index, tile, at)}"
        ></sf-button>
      </div>
    `;
  }

  /** An empty list shows the tile to everyone: the button says what it does to the list. */
  private _viewerLabel(name: string, listed: boolean): string {
    return listed
      ? msg(str`Remove ${name} from the viewers`)
      : msg(str`Add ${name} to the viewers`);
  }

  private _renderVisibility(
    tile: SciFiHexaTileConfig,
    index: number
  ): TemplateResult {
    if (!this._people.length) return html``;
    return html`
      <section class="visibility-section">
        <h1 class="visibility-header">
          <sf-icon icon="mdi:eye-outline" style="--icon-width:16px;--icon-height:16px;"></sf-icon>
          <span>${this.getLabel('section-title-visibility')}</span>
        </h1>
        <div class="people">
          ${this._people.map((person) => {
            const active = tile.visibility?.includes(person.entityId) ?? false;
            const initial = person.friendlyName.charAt(0).toUpperCase();
            return html`
              <div class="people-row">
                <div class="avatar">
                  ${
                    person.entityPicture
                      ? html`<img src="${person.entityPicture}" alt="${person.friendlyName}" />`
                      : html`<span class="avatar-initial">${initial}</span>`
                  }
                </div>
                <div class="person-name">${person.friendlyName}</div>
                <sf-button
                  icon="${active ? 'mdi:eye-outline' : 'mdi:eye-off-outline'}"
                  label="${this._viewerLabel(person.friendlyName, active)}"
                  style="--btn-icon-color: ${active ? 'var(--secondary-light-color, rgb(102,156,210))' : 'rgba(224,232,255,0.3)'};"
                  @button-click="${() => this._toggleVisibility(index, person.entityId)}"
                ></sf-button>
              </div>
            `;
          })}
        </div>
      </section>
    `;
  }

  // ─── Main render ───────────────────────────────────────────────────────────

  protected override renderEditor(): TemplateResult {
    const config = this.config as SciFiHexaTilesConfig;
    const tiles = config.tiles ?? [];

    return html`
      <div class="card">
        <div class="container">
          ${this._renderHeader(config)}
          ${this._renderWeather(config)}
          ${this._renderTiles(tiles)}
        </div>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sci-fi-hexa-tiles-editor': SciFiHexaTilesEditor;
  }
}
