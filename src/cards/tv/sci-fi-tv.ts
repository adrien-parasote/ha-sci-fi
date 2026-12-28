/**
 * <sci-fi-tv> — v1.1
 * Futuristic TV remote control with orbital volume dial and bridge D-pad.
 */
import {msg, str} from '@lit/localize';
import {type TemplateResult, html, nothing, svg} from 'lit';
import {customElement, query, state} from 'lit/decorators.js';

import {preventHeldEnter} from '../../components/buttons/sf-button.js';
import {bareButtonStyles} from '../../styles/bare-button.js';
import {sciFiCommonStyles} from '../../styles/common.js';
import {DOMAIN} from '../../types/domains.js';
import {ENTITY_ID} from '../../types/entity-ids.js';
import type {HassEntity} from '../../types/ha.js';
import {fireHassAction} from '../../utils/action.js';
import {SciFiBaseCard} from '../../utils/base-card.js';
import type {SciFiTVConfig} from './config.js';
import {tvStyles} from './style.js';

const TAG = 'sci-fi-tv';

// Honeycomb pointy-top hexagon points
const HEXA_BG = '22,1 43,13 43,38 22,50 1,38 1,13';
const HEXA_BORDER = '22,2 42,14 42,37 22,49 2,37 2,14';
/** Radial bounds of the volume ring in SVG units: the inner dashed grid circle, and just past the outer one. */
const DIAL_MIN_RADIUS = 55;
const DIAL_MAX_RADIUS = 100;

const D_PAD_KEYS = {
  up: 'Up',
  down: 'Down',
  left: 'Left',
  right: 'Right',
  confirm: 'Confirm',
  back: 'Back',
  home: 'Home',
  menu: 'Menu',
} as const;

type TvSource = NonNullable<SciFiTVConfig['sources']>[number];

/** An attribute as text: an integration may give a number, which has no text method. */
function asText(value: unknown): string | undefined {
  return value === undefined || value === null || value === ''
    ? undefined
    : String(value);
}

/** The usable entries of a hand-written `sources`: a name, or an action object. */
function usableSources(sources: unknown): TvSource[] {
  if (!Array.isArray(sources)) return [];
  return sources
    .filter((src: unknown) =>
      typeof src === 'object' ? src !== null : asText(src) !== undefined
    )
    .map(
      (src: unknown) =>
        (typeof src === 'object' ? src : String(src)) as TvSource
    );
}

/** Volume-arc geometry for the orbital dial. */
interface DialGeometry {
  readonly strokeLength: number;
  readonly dashOffset: number;
  readonly satelliteX: number;
  readonly satelliteY: number;
}

/** Everything the render needs, derived from hass once per render. */
interface TvViewModel {
  readonly isUnavailable: boolean;
  readonly isOff: boolean;
  readonly isOn: boolean;
  readonly displayVolume: number;
  readonly volumePercent: number;
  readonly sourceLabel: string | undefined;
  readonly mediaTitle: string | undefined;
  readonly appName: string | undefined;
  readonly appId: string | undefined;
  readonly subtext: string;
  readonly dial: DialGeometry;
}

/**
 * 270-degree sweep on a r=75 circle. Circumference = 2 * PI * 75 = 471.24,
 * so the full stroke is 270/360 * 471.24 = 353.43 and the offset runs from
 * 353.43 (0%) down to 0 (100%). A muted-but-on dial keeps a 3-degree arc
 * (3/270 = 0.011) so it never collapses to zero length.
 */
function computeDialGeometry(
  displayVolume: number,
  isOn: boolean
): DialGeometry {
  const strokeLength = (270 / 360) * (2 * Math.PI * 75);
  const normalizedVol = displayVolume <= 0.0 && isOn ? 0.011 : displayVolume;
  const angleRad = ((225 - normalizedVol * 270) * Math.PI) / 180;
  return {
    strokeLength,
    dashOffset: strokeLength - normalizedVol * strokeLength,
    satelliteX: 100 + 75 * Math.cos(angleRad),
    satelliteY: 100 - 75 * Math.sin(angleRad),
  };
}

@customElement(TAG)
export class SciFiTVCard extends SciFiBaseCard {
  static override styles = [sciFiCommonStyles, bareButtonStyles, tvStyles];

  @query('.dial-svg') private _dialSvg!: SVGSVGElement | null;

  @state() private _isDragging = false;
  @state() private _activePointerId: number | null = null;
  @state() private _localVolume: number | null = null;

  private _lastVolumeCall = 0;
  /** The last volume the current drag sent. */
  private _sentVolume: number | null = null;

  declare config: SciFiTVConfig;

  /** Configured ids only: when all are absent the base card shows its banner. */
  protected override getConfiguredEntities(): string[] {
    return this.getRelevantEntities();
  }

  protected override getRelevantEntities(): string[] {
    return [
      this.config.entity,
      this.config.volume_entity,
      this.config.remote_entity,
      // _readViewModel reads app_entity for the source/app metadata; leaving it
      // out here means shouldUpdate suppresses the repaint when it changes.
      this.config.app_entity,
    ].filter((e): e is string => e !== undefined && e !== null && e !== '');
  }

  override setConfig(config: SciFiTVConfig): void {
    if (!config.entity) {
      throw new Error('Missing entity configuration parameter.');
    }
    super.setConfig(config);
  }

  protected override renderCard(): TemplateResult {
    const tvState = this.hass.states[this.config.entity];
    if (!tvState) {
      return html`
        <ha-card>
          <div class="offline-banner">${msg('TACTICAL BRIDGE DISCONNECTED')}</div>
        </ha-card>
      `;
    }

    const vm = this._readViewModel(tvState);
    return html`
      <ha-card>
        <div class="container">
          ${this._renderHeader(vm)}
          ${this._renderTelemetryBar(vm)}
          <div class="bridge-layout">
            ${this._renderDial(vm)}
            ${this._renderControls(vm)}
          </div>
          ${this._renderSourcesPanel(vm)}
          ${
            vm.isUnavailable
              ? html`<div class="offline-banner">${msg('TACTICAL BRIDGE DISCONNECTED')}</div>`
              : ''
          }
        </div>
        <sf-toast></sf-toast>
      </ha-card>
    `;
  }

  // ── View model ─────────────────────────────────────────────────────────────

  /**
   * Everything the render derives from hass, computed once. Keeping this out of
   * renderCard() is what keeps the render a composition rather than a 261-line
   * function (ADR-017 step 6).
   */
  private _readViewModel(tvState: HassEntity): TvViewModel {
    const entityId = this.config.entity;
    const stateStr = tvState.state;
    const isUnavailable = stateStr === 'unavailable' || stateStr === 'unknown';
    const isOff = stateStr === 'off';
    const isOn = !isOff && !isUnavailable;

    // Volume comes from volume_entity when configured, otherwise the main entity.
    const volState = this.hass.states[this.config.volume_entity || entityId];
    const currentVolume =
      volState?.attributes?.volume_level !== undefined
        ? Number(volState.attributes.volume_level)
        : 0.0;
    const displayVolume =
      this._isDragging && this._localVolume !== null
        ? this._localVolume
        : currentVolume;

    const appState = this.hass.states[this.config.app_entity || entityId];

    // Metadata from the app entity first…
    let sourceLabel = asText(appState?.attributes?.source);
    let mediaTitle = asText(appState?.attributes?.media_title);
    let appName = asText(appState?.attributes?.app_name);
    let appId = asText(appState?.attributes?.app_id);

    // …and if it provides nothing (e.g. idle cast), fall back to volume/main entity.
    if (!sourceLabel && !mediaTitle && !appName && !appId) {
      sourceLabel =
        asText(volState?.attributes?.source) ??
        asText(tvState.attributes.source);
      mediaTitle =
        asText(volState?.attributes?.media_title) ??
        asText(tvState.attributes.media_title);
      appName =
        asText(volState?.attributes?.app_name) ??
        asText(tvState.attributes.app_name);
      appId =
        asText(volState?.attributes?.app_id) ??
        asText(tvState.attributes.app_id);
    }

    let subtext = msg('SYSTEM ONLINE');
    if (isUnavailable) subtext = msg('SYSTEM OFFLINE');
    else if (isOff) subtext = msg('STANDBY');
    else if (mediaTitle) subtext = mediaTitle;
    else if (appName) subtext = appName;
    else if (sourceLabel) subtext = sourceLabel;
    else if (appId) subtext = appId;

    return {
      isUnavailable,
      isOff,
      isOn,
      displayVolume,
      volumePercent: Math.round(displayVolume * 100),
      sourceLabel,
      mediaTitle,
      appName,
      appId,
      subtext,
      dial: computeDialGeometry(displayVolume, isOn),
    };
  }

  // ── Header ─────────────────────────────────────────────────────────────────

  private _renderHeader(vm: TvViewModel): TemplateResult {
    return html`
      <div class="header">
        <div class="info">
          <button
            class="header-power ${vm.isOff ? 'is-off' : ''}"
            title="${this._getPowerButtonTitle(vm.isOn)}"
            ?disabled="${vm.isUnavailable}"
            @click="${() => this._togglePower(vm.isOn)}"
          >
            <svg viewBox="0 0 24 24">
              <path d="M12 2v10M6.34 5.34a9 9 0 1 0 11.32 0" stroke="round" stroke-linecap="round"/>
            </svg>
          </button>
          <span class="header-text">${this.config.name || msg('Planet Orbit Exit')}</span>
        </div>
      </div>
    `;
  }

  private _renderTelemetryBar(vm: TvViewModel): TemplateResult {
    const indicator = vm.isUnavailable
      ? 'is-offline'
      : vm.isOff
        ? 'is-standby'
        : 'is-active';
    return html`
      <div class="telemetry-status-bar">
        <div class="status-segment segment-left">
          <span class="segment-indicator ${indicator}"></span>
          <span class="segment-title">${msg('TRANSMISSION:')}</span>
          <span class="segment-value">${this._getTransmissionStatus(vm.isUnavailable, vm.isOff)}</span>
        </div>
        <div class="status-segment segment-right">
          <span class="segment-title">${msg('PLAYING:')}</span>
          <span class="segment-value highlight">${this._getPlayingStatus(vm.isUnavailable, vm.isOff, vm.mediaTitle, vm.appName, vm.sourceLabel, vm.appId)}</span>
        </div>
      </div>
    `;
  }

  // ── Orbital volume dial ────────────────────────────────────────────────────

  private _renderDial(vm: TvViewModel): TemplateResult {
    const dimmed = vm.isOff || vm.isUnavailable;
    return html`
      <div class="dial-section">
        <svg
          class="dial-svg"
          viewBox="0 0 200 200"
          @pointerdown="${(e: PointerEvent) => this._onPointerDown(e)}"
          @pointermove="${(e: PointerEvent) => this._onPointerMove(e)}"
          @pointerup="${(e: PointerEvent) => this._onPointerUp(e)}"
          @pointercancel="${(e: PointerEvent) => this._onPointerUp(e)}"
        >
          <!-- Radar grid markings -->
          <circle cx="100" cy="100" r="95" class="dial-grid" stroke-dasharray="2, 6"/>
          <circle cx="100" cy="100" r="55" class="dial-grid" stroke-dasharray="1, 4"/>

          <!-- Central sci-fi planet with ring -->
          <g class="planet-group">
            <ellipse cx="100" cy="100" rx="32" ry="6" transform="rotate(-25 100 100)" class="planet-ring-back" />
            <circle cx="100" cy="100" r="18" class="planet-body" />
            <path d="M 68 100 A 32 6 0 0 0 132 100" transform="rotate(-25 100 100)" class="planet-ring-front" />
            <g transform="rotate(-25 100 100)">
              <circle cx="100" cy="100" r="2.5" class="planet-orbit-satellite ${dimmed ? 'is-off' : ''}" />
            </g>
          </g>

          <!-- Background dial track (opening at bottom-center: starts -135deg, sweeps 270deg) -->
          <path d="M 46.97 153.03 A 75 75 0 1 1 153.03 153.03" class="dial-track" />

          <!-- Active dial sweep -->
          <path
            d="M 46.97 153.03 A 75 75 0 1 1 153.03 153.03"
            class="dial-active ${dimmed ? 'is-off' : ''}"
            stroke-dasharray="${vm.dial.strokeLength}"
            stroke-dashoffset="${vm.dial.dashOffset}"
            opacity="${dimmed ? 0.2 : vm.displayVolume <= 0.0 ? 0.4 : 1.0}"
          />

          <!-- Orbit satellite marker -->
          ${
            vm.isOn
              ? svg`<circle cx="${vm.dial.satelliteX}" cy="${vm.dial.satelliteY}" r="5" class="dial-satellite" />`
              : ''
          }
        </svg>

        <!-- Core volume state reading -->
        <div class="dial-label-container">
          <span class="dial-value ${dimmed ? 'is-off' : ''}">
            ${vm.isUnavailable ? '---' : vm.isOff ? msg('OFF') : `${vm.volumePercent}%`}
          </span>
          <span class="dial-title">${vm.subtext}</span>
        </div>

        <!-- Mute button row -->
        <div class="mute-row">
          <button class="mute-btn" data-key="volume_mute" ?disabled="${!vm.isOn}" @click="${() => this._handleMuteClick()}">
            <sf-icon icon="mdi:volume-off"></sf-icon>
          </button>
        </div>
      </div>
    `;
  }

  // ── D-pad + supplementary buttons ──────────────────────────────────────────

  private _renderControls(vm: TvViewModel): TemplateResult {
    const dpad = (
      [
        ['up', 'btn-up', 'mdi:chevron-up'],
        ['left', 'btn-left', 'mdi:chevron-left'],
        ['confirm', 'btn-confirm', 'mdi:circle-outline'],
        ['right', 'btn-right', 'mdi:chevron-right'],
        ['down', 'btn-down', 'mdi:chevron-down'],
      ] as const
    ).map(
      ([key, cls, icon]) => html`
      <button class="dpad-btn ${cls}" data-key="${key}" ?disabled="${!vm.isOn}" @click="${() => this._handleDpadClick(key)}">
        <sf-icon icon="${icon}"></sf-icon>
      </button>
    `
    );

    return html`
      <div class="control-section">
        <div class="dpad-container">${dpad}</div>
        <div class="remote-row">
          <button class="row-btn" data-key="back" ?disabled="${!vm.isOn}" @click="${() => this._handleDpadClick('back')}">${msg('Back')}</button>
          <button class="row-btn" data-key="home" ?disabled="${!vm.isOn}" @click="${() => this._handleDpadClick('home')}">${msg('Home')}</button>
          <button class="row-btn" data-key="menu" ?disabled="${!vm.isOn}" @click="${() => this._handleDpadClick('menu')}">${msg('Menu')}</button>
        </div>
      </div>
    `;
  }

  // ── Honeycomb quick-select panel ───────────────────────────────────────────

  private _renderSourcesPanel(vm: TvViewModel): TemplateResult | string {
    const sources = usableSources(this.config.sources);
    if (sources.length === 0) return '';

    const activeLabels = [vm.appName, vm.sourceLabel, vm.appId, vm.mediaTitle]
      .filter((v) => v !== undefined)
      .map((v) => v.toLowerCase());
    const nameOf = (src: TvSource) =>
      asText(typeof src === 'string' ? src : src.name);

    const activeSourceIndex = sources.findIndex((src) => {
      const mediaId =
        typeof src === 'object' &&
        (src.data?.media_content_id || src.service_data?.media_content_id);
      const names = [nameOf(src), asText(mediaId || undefined)].map((v) =>
        v?.toLowerCase()
      );
      return activeLabels.some((val) => names.includes(val));
    });

    return html`
      <div class="sources-panel">
        ${sources.map((src, index) => {
          const srcName = nameOf(src) ?? msg(str`Source ${index + 1}`);
          return html`
            <button
              type="button"
              class="source-hexa bare"
              data-active="${index === activeSourceIndex}"
              data-disabled="${!vm.isOn}"
              ?disabled=${!vm.isOn}
              aria-current=${index === activeSourceIndex ? 'true' : nothing}
              title="${msg('Select Source')}: ${srcName}"
              @click="${() => this._selectSource(src)}"
              @keydown=${preventHeldEnter}
            >
              <svg viewBox="0 0 44 51">
                <polygon class="hexa-bg" points="${HEXA_BG}"/>
                <polygon class="hexa-border" points="${HEXA_BORDER}"/>
              </svg>
              <span class="hexa-content">${srcName}</span>
            </button>
          `;
        })}
      </div>
    `;
  }

  // ── Drag & Trigonometry Math ───────────────────────────────────────────────

  /** A TV that is off, unavailable or gone takes no volume. */
  private _takesVolume(): boolean {
    const state = this.hass.states[this.config.entity]?.state;
    return state !== undefined && state !== 'off' && state !== 'unavailable';
  }

  private _onPointerDown(e: PointerEvent): void {
    if (!this._takesVolume()) return;

    if (this._dialSvg) {
      e.preventDefault();
      this._dialSvg.setPointerCapture(e.pointerId);
      this._isDragging = true;
      this._activePointerId = e.pointerId;
      this._localVolume = null;
      this._sentVolume = null;
      this._handleDrag(e);
    }
  }

  private _onPointerMove(e: PointerEvent): void {
    if (this._isDragging && this._activePointerId === e.pointerId) {
      if (!this._takesVolume()) return;
      e.preventDefault();
      this._handleDrag(e);
    }
  }

  private _onPointerUp(e: PointerEvent): void {
    if (this._isDragging && this._activePointerId === e.pointerId) {
      e.preventDefault();
      if (this._dialSvg) {
        this._dialSvg.releasePointerCapture(e.pointerId);
      }
      this._sendReleasedVolume();
      this._isDragging = false;
      this._activePointerId = null;
      this._localVolume = null;
    }
  }

  override disconnectedCallback(): void {
    this._isDragging = false;
    this._activePointerId = null;
    super.disconnectedCallback();
  }

  private _handleDrag(e: PointerEvent): void {
    if (!this._dialSvg) return;

    // Coordinate conversion (DOM -> SVG viewbox)
    const bbox = this._dialSvg.getBoundingClientRect();
    if (bbox.width === 0 || bbox.height === 0) return;
    const svgX = ((e.clientX - bbox.left) / bbox.width) * 200;
    const svgY = ((e.clientY - bbox.top) / bbox.height) * 200;

    const cx = 100;
    const cy = 100;

    // Radial guard (spec tv §1, bead ha-sci-fi-9zpl): only the ring drives the volume —
    // the readout inside the inner grid circle and the corners outside the dial are ignored.
    const radius = Math.hypot(svgX - cx, svgY - cy);
    if (radius < DIAL_MIN_RADIUS || radius > DIAL_MAX_RADIUS) return;

    // Angle math & clamp
    const thetaDeg = Math.atan2(svgY - cy, svgX - cx) * (180 / Math.PI);

    // Shift origin so +135deg (bottom-left, the arc start in SVG coordinates, y down) corresponds to 0deg
    const shiftedDeg = (thetaDeg - 135 + 360) % 360;

    // Dead-zone clamp: if pointer lands in bottom 90-degree gap, snap to nearest end
    const clampedDeg =
      shiftedDeg > 270 ? (shiftedDeg > 315 ? 0 : 270) : shiftedDeg;

    const volumeLevel = Math.round((clampedDeg / 270) * 100) / 100;

    this._localVolume = volumeLevel;
    // One call per 80 ms at most while dragging: what is skipped last is sent at the release.
    if (Date.now() - this._lastVolumeCall >= 80) this._setVolume(volumeLevel);
  }

  /** The volume the dial shows at the end of a drag, when the throttle kept it back. */
  private _sendReleasedVolume(): void {
    const volume = this._localVolume;
    if (volume !== null && volume !== this._sentVolume && this._takesVolume())
      this._setVolume(volume);
  }

  private _setVolume(volume: number): void {
    this._lastVolumeCall = Date.now();
    this._sentVolume = volume;
    void this._callService(DOMAIN.MEDIA_PLAYER, 'volume_set', {
      entity_id: this.config.volume_entity || this.config.entity,
      volume_level: volume,
    });
  }

  // ── Remote Action Executors ───────────────────────────────────────────────

  private _handleDpadClick(btn: keyof typeof D_PAD_KEYS): void {
    // The editor has always written `enter` for the button this card renders as
    // `confirm`, and docs/cards/tv.md advertises both. A dashboard carrying
    // either spelling must fire its action.
    const customAction =
      this.config.custom_actions?.[btn] ??
      (btn === 'confirm' ? this.config.custom_actions?.enter : undefined);

    if (customAction) {
      // Lovelace Tap Action mode
      fireHassAction(this, {tap_action: customAction}, 'tap');
    } else if (this.config.remote_entity) {
      // Default remote mapping mode (PascalCase command strings)
      void this.hass
        .callService(DOMAIN.REMOTE, 'send_command', {
          entity_id: this.config.remote_entity,
          command: D_PAD_KEYS[btn],
        })
        .catch(() => {
          this._showToast(true, msg('Remote command failed'));
        });
    }
  }

  /**
   * Mute is a volume control, not a D-pad key: there is no `volume_mute` entry
   * in D_PAD_KEYS, so routing it through _handleDpadClick sent
   * `command: undefined` to remote.send_command. It goes to the media_player
   * service instead — the same surface the dial already uses for volume_set,
   * and the one docs/cards/tv.md shows in its own custom_actions example.
   */
  private _handleMuteClick(): void {
    const customAction = this.config.custom_actions?.volume_mute;
    if (customAction) {
      fireHassAction(this, {tap_action: customAction}, 'tap');
      return;
    }

    const entityId = this.config.volume_entity || this.config.entity;
    const isMuted =
      this.hass.states[entityId]?.attributes?.is_volume_muted === true;
    void this._callService(DOMAIN.MEDIA_PLAYER, 'volume_mute', {
      entity_id: entityId,
      is_volume_muted: !isMuted,
    });
  }

  private _selectSource(source: TvSource): void {
    if (typeof source === 'string') {
      const targetEntityId = this.config.volume_entity || this.config.entity;
      void this._callService(DOMAIN.MEDIA_PLAYER, 'select_source', {
        entity_id: targetEntityId,
        source,
      });
    } else {
      // Direct service execution for 'call-service' or 'perform-action'
      if (
        source.action === 'call-service' ||
        source.action === 'perform-action'
      ) {
        const [domain, srv] = (
          source.service ||
          source.perform_action ||
          ''
        ).split('.');
        if (domain && srv) {
          const payload = {
            ...(source.data || source.service_data || {}),
            ...(source.target || {}),
          };
          void this._callService(domain, srv, payload);
          return;
        }
      }

      // Fallback for other actions (navigate, url, etc.)
      fireHassAction(this, {tap_action: source}, 'tap');
    }
  }

  private _togglePower(isOn: boolean): void {
    // docs/cards/tv.md advertises `power` among the bindable keys; without this
    // branch the binding was writable, saved, and silently ignored.
    const customAction = this.config.custom_actions?.power;
    if (customAction) {
      fireHassAction(this, {tap_action: customAction}, 'tap');
      return;
    }

    void this._callService(DOMAIN.MEDIA_PLAYER, isOn ? 'turn_off' : 'turn_on', {
      entity_id: this.config.entity,
    });
  }

  private _getPowerButtonTitle(isOn: boolean): string {
    return [msg('Turn On'), msg('Turn Off')][isOn ? 1 : 0] as string;
  }

  private _getTransmissionStatus(
    isUnavailable: boolean,
    isOff: boolean
  ): string {
    if (isUnavailable) {
      return msg('OFFLINE');
    }
    return [msg('ACTIVE'), msg('STANDBY')][isOff ? 1 : 0] as string;
  }

  private _getPlayingStatus(
    isUnavailable: boolean,
    isOff: boolean,
    mediaTitle: string | undefined,
    appName: string | undefined,
    sourceLabel: string | undefined,
    appId: string | undefined
  ): string {
    if (isUnavailable) {
      return msg('DISCONNECTED');
    }
    if (isOff) {
      return msg('STANDBY');
    }
    return mediaTitle || appName || sourceLabel || appId || msg('IDLE');
  }

  // ── Element registration hooks ────────────────────────────────────────────

  static getConfigElement(): HTMLElement {
    return document.createElement(`${TAG}-editor`);
  }

  static getStubConfig(): SciFiTVConfig {
    return {
      type: `custom:${TAG}`,
      entity: ENTITY_ID.STUB_TV,
    };
  }

  override getCardSize(): number {
    return this.config ? 8 : 3;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    [TAG]: SciFiTVCard;
  }
}
