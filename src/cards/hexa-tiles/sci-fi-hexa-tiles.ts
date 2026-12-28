/**
 * <sci-fi-hexa-tiles> — v1.0.0
 * Hexagonal tile dashboard: weather overview, person presence, custom tiles.
 * ADR-005: tiles use entity/active_icon/inactive_icon/state_on/link (not entity_id/icon/tap_action).
 */
import {msg, str} from '@lit/localize';
import {type PropertyValues, type TemplateResult, html, nothing} from 'lit';
import {customElement, state} from 'lit/decorators.js';
import {ref} from 'lit/directives/ref.js';

import {preventHeldEnter} from '../../components/buttons/sf-button.js';
import {bareButtonStyles} from '../../styles/bare-button.js';
import {sciFiCommonStyles} from '../../styles/common.js';
import type {HassEntity} from '../../types/ha.js';
import {SciFiBaseCard} from '../../utils/base-card.js';
import type {SciFiHexaTileConfig, SciFiHexaTilesConfig} from './config.js';
import {
  HexaTileGestures,
  describeTile,
  standaloneEntity,
} from './sci-fi-hexa-tiles-quick-actions.js';

import '../../components/sf-toast.js';

import {DOMAIN} from '../../types/domains.js';
import {ENTITY_ID} from '../../types/entity-ids.js';
import {hexaTilesStyles} from './styles.js';

const TAG = 'sci-fi-hexa-tiles';

const STATE_COLOR_PROP = '--sf-tile-state-color';
const ERROR_MARK = 'mdi:alert-octagon-outline';
const NO_CHANGE_MARK = 'mdi:alert-circle-outline';

/**
 * FR-3: the per-state colour goes through the CSSOM, never into the `style`
 * string — `styleMap` concatenates its declarations on its first render
 * (lit-html style-map.js `render()`), which would let `red;background:…`
 * add a declaration of its own. Called by a `ref` on every render.
 * Ref: https://lit.dev/docs/templates/directives/#ref
 * Ref: https://developer.mozilla.org/en-US/docs/Web/API/CSSStyleDeclaration/setProperty
 */
function applyStateColor(
  el: Element | undefined,
  color: string | undefined
): void {
  if (!(el instanceof HTMLElement)) return;
  if (color) {
    el.style.setProperty(STATE_COLOR_PROP, color);
    return;
  }
  if (!el.style.getPropertyValue(STATE_COLOR_PROP)) return;
  el.style.removeProperty(STATE_COLOR_PROP);
  if (el.style.length === 0) el.removeAttribute('style');
}

@customElement(TAG)
export class SciFiHexaTilesCard extends SciFiBaseCard {
  static override styles = [
    sciFiCommonStyles,
    bareButtonStyles,
    hexaTilesStyles,
  ];

  /**
   * Configured ids only: tile entities, plus the weather ids when the weather
   * header is on. Never person/zone ids nor `entity_kind` expansions.
   */
  protected override getConfiguredEntities(): string[] {
    const weather = this.config?.weather;
    const ids = (this.config?.tiles ?? []).map((t) => t.entity);
    if (weather?.activate)
      ids.push(weather.weather_entity, weather.weather_alert_entity);
    return ids.filter((id): id is string => !!id);
  }

  protected override getRelevantEntities(): string[] {
    const entities = new Set<string>();

    if (this.config.weather?.weather_entity) {
      entities.add(this.config.weather.weather_entity);
      // The day or night icon of the weather tile.
      if (this.config.weather.activate) entities.add(ENTITY_ID.SUN);
    }
    if (this.config.weather?.weather_alert_entity) {
      entities.add(this.config.weather.weather_alert_entity);
    }

    const tiles = this.config.tiles ?? [];
    for (const tile of tiles) {
      if (tile.entity) entities.add(tile.entity);
    }

    // Persons and zones are read by the header.
    for (const domain of [DOMAIN.PERSON, DOMAIN.ZONE]) {
      for (const state of this._statesOf(domain)) entities.add(state.entity_id);
    }
    for (const tile of tiles) {
      for (const state of this._kindStates(tile)) entities.add(state.entity_id);
    }

    return Array.from(entities);
  }

  private _grouped?: {
    readonly states: unknown;
    readonly byDomain: ReadonlyMap<string, readonly HassEntity[]>;
  };

  /** The states of a domain. All are grouped in one pass per hass update: they number in the thousands. */
  private _statesOf(domain: string): readonly HassEntity[] {
    const states = this.hass?.states;
    if (!states) return [];
    if (this._grouped?.states !== states) {
      const byDomain = new Map<string, HassEntity[]>();
      for (const state of Object.values(states)) {
        const key = state.entity_id.split('.')[0]!;
        const group = byDomain.get(key);
        if (group) group.push(state);
        else byDomain.set(key, [state]);
      }
      this._grouped = {states, byDomain};
    }
    return this._grouped.byDomain.get(domain) ?? [];
  }

  /** The states a kind tile stands for; none for a tile of one entity. */
  private _kindStates(tile: SciFiHexaTileConfig): readonly HassEntity[] {
    if (!tile.entity_kind) return [];
    return this._statesOf(tile.entity_kind).filter(
      (s) => !tile.entities_to_exclude?.includes(s.entity_id)
    );
  }

  @state() private _cols = 2;
  @state() private _minRows = 5;
  /** FR-7.7: text of the single live region. */
  @state() private _live = '';

  private readonly _gestures = new HexaTileGestures({
    element: this,
    stateOf: (entity) => this.hass?.states[entity]?.state,
    navigate: (path) => this._navigate(path),
    onMuted: (tile) =>
      this._showToast(true, `${this._tileName(tile)} : ${msg('Unavailable')}`),
    onPendingChanged: (tile) => {
      const view = this._viewOf(tile);
      const entity = standaloneEntity(tile);
      const raw = entity ? this.hass.states[entity]?.state : undefined;
      this._live = `${this._tileName(tile)}, ${view.subtitle || (raw ?? '')}`;
    },
    onNoChange: (tile) => {
      this._showToast(true, `${this._tileName(tile)} : ${msg('No change')}`);
      this._live = `${this._tileName(tile)}, ${msg('No change')}`;
    },
    requestUpdate: () => this.requestUpdate(),
  });

  private _resizeObserver?: ResizeObserver;

  constructor() {
    super();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    // A card re-attached after FR-7.4 renders without the pending it forgot.
    this.requestUpdate();
    this.style.setProperty('--cols', String(this._cols));

    this._resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const width = entry.contentRect.width;
        if (width > 0) {
          this._updateLayout(width);
          this.requestUpdate();
        }
      }
    });
    this._resizeObserver.observe(this);
  }

  override disconnectedCallback(): void {
    this._gestures.reset();
    if (this._resizeObserver) {
      this._resizeObserver.disconnect();
      this._resizeObserver = undefined;
    }
    super.disconnectedCallback();
  }

  private _updateLayout(width: number): void {
    if (width <= 0) return;

    // Calculate cols based on target width of 150px per hexagon
    // Ensuring minimum 2 columns (for mobile)
    const targetWidth = 150;
    let cols = Math.floor(width / targetWidth - 0.5);
    if (cols < 2) {
      cols = 2;
    }

    // Set host style property so :host CSS can read it!
    this.style.setProperty('--cols', String(cols));

    // Calculate minRows to fill the screen height
    const headerHeight = 120; // estimated header + margins + alerts
    const tileWidth = width / (cols + 0.5);
    const tileHeight = tileWidth * 1.1547;
    const remainingHeight = window.innerHeight - headerHeight;
    const rowStepHeight = tileHeight * 0.75;

    const rowsNeeded = Math.ceil(
      (remainingHeight - tileHeight * 0.25) / rowStepHeight
    );

    this._cols = cols;
    this._minRows = Math.max(rowsNeeded, cols === 2 ? 5 : 2);
  }

  declare config: SciFiHexaTilesConfig;

  override willUpdate(changedProperties: PropertyValues): void {
    super.willUpdate(changedProperties);
    if (changedProperties.has('hass') && this.hass && this.config)
      this._gestures.onHass();
  }

  protected override renderCard(): TemplateResult {
    const tiles = this.config.tiles ?? [];
    const weather = this.config.weather;

    // connected user details
    const connectedPerson = this._statesOf(DOMAIN.PERSON).find(
      (state) => state.attributes.user_id === this.hass.user?.id
    );
    const userId = connectedPerson?.entity_id;

    // filter tiles by person visibility
    const visibleTiles = tiles.filter((tile) => {
      if (!tile.visibility || tile.visibility.length === 0) return true;
      return userId ? tile.visibility.includes(userId) : true;
    });

    const renderedTiles: TemplateResult[] = [];

    // Prepend weather tile if active
    if (weather?.activate && weather.weather_entity) {
      renderedTiles.push(this._renderWeatherTile(weather));
    }

    // Append custom tiles
    for (const tile of visibleTiles) {
      renderedTiles.push(this._renderCustomTile(tile));
    }

    const tilesPerRow = this._cols;
    const entitiesCount = renderedTiles.length;
    const neededRows = Math.ceil(entitiesCount / tilesPerRow);
    const totalRows = Math.max(neededRows, this._minRows);
    const totalSlots = totalRows * tilesPerRow;

    while (renderedTiles.length < totalSlots) {
      renderedTiles.push(this._renderEmptyTile());
    }

    const tileRows: TemplateResult[][] = [];
    for (let i = 0; i < renderedTiles.length; i += this._cols) {
      tileRows.push(renderedTiles.slice(i, i + this._cols));
    }

    return html`
      <ha-card style="--cols: ${this._cols}">
        ${this._renderHeader(connectedPerson)}
        <div class="container">
          ${weather?.activate ? this._renderWeatherAlert(weather) : ''}
          <div class="hexa-grid">
            ${tileRows.map((row, i) => {
              const isEvenRow = i % 2 === 0;
              return html`
                <div class="hexa-row">
                  ${isEvenRow ? this._renderHalfTile(true) : ''}
                  ${row}
                  ${!isEvenRow ? this._renderHalfTile(false) : ''}
                </div>
              `;
            })}
          </div>
        </div>
        <span class="sf-live" role="status" aria-live="polite">${this._live}</span>
        <sf-toast></sf-toast>
      </ha-card>
    `;
  }

  private _tileName(tile: SciFiHexaTileConfig): string {
    const entity = standaloneEntity(tile);
    const state = entity ? this.hass?.states[entity] : undefined;
    return (
      tile.name ||
      state?.attributes.friendly_name ||
      entity ||
      tile.entity_kind ||
      tile.entity ||
      ''
    );
  }

  private _viewOf(tile: SciFiHexaTileConfig) {
    const entity = standaloneEntity(tile);
    return describeTile({
      tile,
      name: this._tileName(tile),
      standalone: entity !== undefined,
      state: entity ? this.hass.states[entity]?.state : undefined,
      pending: entity !== undefined && this._gestures.isPending(entity),
      noChangeMark:
        entity !== undefined && this._gestures.hasNoChangeMark(entity),
    });
  }

  private _renderHeader(
    connectedPerson: HassEntity | undefined
  ): TemplateResult {
    const userName =
      connectedPerson?.attributes.friendly_name ??
      this.hass.user?.name ??
      msg('User');
    const userPicture = connectedPerson?.attributes.entity_picture as
      string | undefined;
    const personId = connectedPerson?.entity_id;
    const personState = connectedPerson?.state ?? 'home';

    let zoneIcon = 'mdi:home';
    if (personId) {
      const activeZone = this._statesOf(DOMAIN.ZONE).find(
        (s) =>
          Array.isArray(s.attributes.persons) &&
          s.attributes.persons.includes(personId)
      );
      if (activeZone?.attributes.icon) {
        zoneIcon = activeZone.attributes.icon;
      } else if (personState === 'not_home') {
        zoneIcon = 'mdi:home-off-outline';
      }
    } else {
      if (personState === 'not_home') {
        zoneIcon = 'mdi:home-off-outline';
      }
    }

    return html`
      <div class="header">
        <div class="avatar-container">
          <div class="avatar">
            <div class="avatar-initials">${userName[0]?.toUpperCase()}</div>
            ${
              userPicture
                ? html`<img src="${userPicture}" alt="${userName}" style="position: absolute; inset: 0; width: 100%; height: 100%; border-radius: 50%; object-fit: cover;" @error="${(e: Event) => ((e.target as HTMLElement).style.display = 'none')}" />`
                : ''
            }
          </div>
          <div class="status-badge">
            <sf-icon .icon="${zoneIcon}"></sf-icon>
          </div>
        </div>
        <div class="header-info">
          <div class="header-message">${this.config.header_message || msg('Hey, Welcome Back!')}</div>
          <div class="header-name">${userName}</div>
        </div>
      </div>
    `;
  }

  private _renderHalfTile(isLeft: boolean): TemplateResult {
    // For isLeft (left edge), we want the cut line on the left: '0,2 64,42 64,122 0,162'
    // For isRight (right edge), we want the cut line on the right: '66,2 66,162 2,122 2,42'
    const points = isLeft ? '0,2 64,42 64,122 0,162' : '66,2 66,162 2,122 2,42';
    return html`
      <div class="hexa-half ${isLeft ? 'left' : 'right'}">
        <svg viewBox="0 0 66 164">
          <polygon points="${points}" />
        </svg>
      </div>
    `;
  }

  private _renderEmptyTile(): TemplateResult {
    return html`
      <div class="hexa-tile" data-active="false">
        <svg class="hexa-svg" viewBox="0 0 132 164">
          <polygon class="hexa-bg" points="66,2 130,42 130,122 66,162 2,122 2,42" />
          <polygon class="hexa-border" points="66,4 128,43 128,121 66,160 4,121 4,43" />
        </svg>
      </div>
    `;
  }

  private _getAlertLevel(
    weather: NonNullable<SciFiHexaTilesConfig['weather']>
  ): string {
    const alertState = weather.weather_alert_entity
      ? this.hass.states[weather.weather_alert_entity]?.state
      : null;
    if (!alertState) return 'green';

    const lowerState = alertState.toLowerCase().trim();
    const green = (weather.state_green || 'vert').toLowerCase().trim();
    const yellow = (weather.state_yellow || 'jaune').toLowerCase().trim();
    const orange = (weather.state_orange || 'orange').toLowerCase().trim();
    const red = (weather.state_red || 'rouge').toLowerCase().trim();

    if (lowerState === green) return 'green';
    if (lowerState === yellow) return 'yellow';
    if (lowerState === orange) return 'orange';
    if (lowerState === red) return 'red';
    return 'green';
  }

  private _renderWeatherAlert(
    weather: NonNullable<SciFiHexaTilesConfig['weather']>
  ): TemplateResult {
    const alertEntity = weather.weather_alert_entity
      ? this.hass.states[weather.weather_alert_entity]
      : null;
    if (!alertEntity) return html``;

    const level = this._getAlertLevel(weather);
    if (level === 'green') return html``; // Hidden on green state per Spec 07

    // Same logic as sci-fi-weather: attribute keys are phenomenon names (e.g. "canicule"),
    // attribute values are the alert level color (e.g. "Jaune"). Display matching keys.
    const nonGreenValues = new Set([
      (weather.state_yellow || 'jaune').toLowerCase().trim(),
      (weather.state_orange || 'orange').toLowerCase().trim(),
      (weather.state_red || 'rouge').toLowerCase().trim(),
    ]);
    const activeLabels = Object.keys(alertEntity.attributes)
      .filter((key) =>
        nonGreenValues.has(
          String(alertEntity.attributes[key]).toLowerCase().trim()
        )
      )
      .join(', ');

    const label = activeLabels || alertEntity.state;

    return html`
      <div class="weather-alert" data-level="${level}">
        ${msg(str`⚠️ Weather alert: ${label}`)}
      </div>
    `;
  }

  private _renderWeatherTile(
    weather: SciFiHexaTilesConfig['weather']
  ): TemplateResult {
    if (!weather?.weather_entity) return html``;
    const state = this.hass.states[weather.weather_entity];
    if (!state) return html``;
    const name = state.attributes.friendly_name ?? msg('Weather');
    const condition = state.state?.toLowerCase() ?? 'unknown';

    // Determine day/night for animated weather icons
    const sunEntity = this.hass?.states[ENTITY_ID.SUN];
    const isDay = sunEntity ? sunEntity.state !== 'below_horizon' : true;

    // Default fallback to cloudy if condition is unknown/unsupported by sf icons
    let iconName = `${condition}-${isDay ? 'day' : 'night'}`;
    // Basic check for supported sf weather icons (since we know the list)
    const supportedConditions = [
      'clear-night',
      'clear',
      'cloudy',
      'fog',
      'hail',
      'lightning',
      'lightning-rainy',
      'partlycloudy',
      'pouring',
      'rainy',
      'snowy',
      'snowy-rainy',
      'sunny',
      'windy',
      'windy-variant',
    ];
    if (!supportedConditions.includes(condition)) {
      iconName = `cloudy-${isDay ? 'day' : 'night'}`;
    }

    const icon = `sf:${iconName}`;
    const isActive = condition !== 'clear-night';

    // Compute alert level to color the tile border accordingly
    const alertLevel = weather.weather_alert_entity
      ? this._getAlertLevel(weather)
      : 'green';

    const content = html`
      <svg class="hexa-svg" viewBox="0 0 132 164">
        <polygon class="hexa-bg" points="66,2 130,42 130,122 66,162 2,122 2,42" />
        <polygon class="hexa-border" points="66,4 128,43 128,121 66,160 4,121 4,43" />
      </svg>
      <span class="hexa-content">
        <sf-icon .icon="${icon}"></sf-icon>
        <span class="tile-label">${name}</span>
      </span>
    `;

    const {link} = weather;
    if (!link) {
      return html`
        <div
          class="hexa-tile weather-tile"
          data-active="${isActive ? 'true' : 'false'}"
          data-alert-level="${alertLevel}"
          aria-label="${name}"
        >${content}</div>
      `;
    }
    return html`
      <button
        type="button"
        class="hexa-tile weather-tile bare"
        data-active="${isActive ? 'true' : 'false'}"
        data-alert-level="${alertLevel}"
        aria-label="${name}"
        @click="${() => this._navigate(link)}"
        @keydown=${preventHeldEnter}
      >${content}</button>
    `;
  }

  private _renderCustomTile(tile: SciFiHexaTileConfig): TemplateResult {
    const entityId = standaloneEntity(tile);

    // Helper to evaluate active state of a single entity based on config criteria
    const isEntityActive = (entityState: string, id?: string): boolean => {
      const isMedia = id?.startsWith(`${DOMAIN.MEDIA_PLAYER}.`);
      // The editor leaves an empty list behind the last state removed.
      if (tile.state_on?.length) {
        if (tile.state_on.includes(entityState)) return true;
        // Special case: if state_on contains 'on', also accept common active states for media_player
        if (
          tile.state_on.includes('on') &&
          isMedia &&
          ['playing', 'paused', 'on'].includes(entityState)
        )
          return true;
        return false;
      }
      if (isMedia) {
        return ['on', 'playing', 'paused'].includes(entityState);
      }
      return entityState === 'on';
    };

    let isActive = false;
    const state = entityId ? this.hass.states[entityId] : undefined;

    if (entityId) {
      // Standalone tile logic
      isActive = state ? isEntityActive(state.state, entityId) : false;
    } else if (tile.entity_kind) {
      // Aggregated kind tile logic (aggregates multiple entities of the same type/domain)
      isActive = this._kindStates(tile).some((s) =>
        isEntityActive(s.state, s.entity_id)
      );
    }

    const name = this._tileName(tile);

    // Spec 07 domain/kind fallbacks
    const kind = tile.entity_kind || (entityId ? entityId.split('.')[0] : '');
    const defaultIcon =
      kind === 'light'
        ? 'mdi:lightbulb'
        : kind === 'switch'
          ? 'mdi:power'
          : kind === 'climate'
            ? 'mdi:thermometer'
            : 'mdi:toggle-switch';

    const computedIcon = isActive
      ? tile.active_icon || state?.attributes.icon || defaultIcon
      : tile.inactive_icon || state?.attributes.icon || defaultIcon;

    const view = this._viewOf(tile);
    const icon = view.entry?.icon || computedIcon;
    const color = view.entry?.color;
    const mark = view.error
      ? ERROR_MARK
      : view.noChange
        ? NO_CHANGE_MARK
        : undefined;
    const g = this._gestures;

    return html`
      <div
        class="hexa-tile"
        data-active="${isActive}"
        data-state-color=${color ? 'true' : nothing}
        data-error=${view.error ? 'true' : nothing}
        data-pending=${view.pending ? 'true' : nothing}
        data-no-change=${view.noChange ? 'true' : nothing}
        aria-busy=${view.pending ? 'true' : nothing}
        role="button"
        tabindex="0"
        aria-label="${view.ariaLabel}"
        ${ref((el) => applyStateColor(el, color))}
        @click="${(e: MouseEvent) => g.onClick(tile, e)}"
        @keydown="${(e: KeyboardEvent) => g.onKeyDown(tile, e)}"
        @pointerdown="${(e: PointerEvent) => g.onPointerDown(tile, e)}"
        @pointermove="${(e: PointerEvent) => g.onPointerMove(e)}"
        @pointerup="${() => g.onPointerEnd()}"
        @pointerleave="${() => g.onPointerEnd()}"
        @pointercancel="${() => g.onPointerCancel()}"
        @contextmenu="${(e: Event) => g.onContextMenu(e)}"
      >
        <svg class="hexa-svg" viewBox="0 0 132 164">
          <polygon class="hexa-bg" points="66,2 130,42 130,122 66,162 2,122 2,42" />
          <polygon class="hexa-border" points="66,4 128,43 128,121 66,160 4,121 4,43" />
        </svg>
        <div class="hexa-content">
          ${mark ? html`<sf-icon class="tile-mark" .icon="${mark}"></sf-icon>` : nothing}
          <sf-icon .icon="${icon}"></sf-icon>
          <span class="tile-label">${name}</span>
          ${view.subtitle ? html`<span class="tile-subtitle" title="${view.subtitle}">${view.subtitle}</span>` : nothing}
        </div>
      </div>
    `;
  }

  /** HA-native navigation: internal paths use pushState + location-changed event.
   *  External URLs (http/https) use window.open to avoid replacing the HA app. */
  private _navigate(path: string): void {
    if (path.startsWith('http://') || path.startsWith('https://')) {
      window.open(path, '_blank', 'noopener,noreferrer');
      return;
    }
    window.history.pushState(null, '', path);
    window.dispatchEvent(
      new CustomEvent('location-changed', {detail: {replace: false}})
    );
  }

  override getCardSize(): number {
    if (!this.config) return 3;
    // In a 400 px column: two tiles a row, five rows at least, under a header; never less than the window.
    const tiles =
      (this.config.tiles?.length ?? 0) +
      (this.config.weather?.activate ? 1 : 0);
    const drawn = 160 + 153 * Math.max(5, Math.ceil(tiles / 2));
    return Math.ceil(Math.max(window.innerHeight, drawn) / 50);
  }

  static getConfigElement(): HTMLElement {
    return document.createElement(`${TAG}-editor`);
  }

  static getStubConfig(): SciFiHexaTilesConfig {
    return {type: `custom:${TAG}`, tiles: []};
  }
}

declare global {
  interface HTMLElementTagNameMap {
    [TAG]: SciFiHexaTilesCard;
  }
}
