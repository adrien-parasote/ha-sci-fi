/**
 * <sci-fi-plugs> — v1.0.0
 * One plug at a time: its header, image, sensors and power chart, each from a
 * file of its own, and the footer that chooses the plug. The services are called here.
 * Spec: docs/specs/cards/plugs.md, docs/specs/plugs-history-states/spec.md.
 *
 * ADR-005: sensors = Record<entityId, SciFiPlugSensorEntry> (not {power: string, energy: string}).
 * CSS selectors required by tests: .header, .header .title, .content, .footer, .image, .sensors .sensor
 */
import {msg} from '@lit/localize';
import {type TemplateResult, html} from 'lit';
import {customElement, state} from 'lit/decorators.js';

import {sciFiCommonStyles} from '../../styles/common.js';
import {DOMAIN} from '../../types/domains.js';
import {SciFiBaseCard} from '../../utils/base-card.js';
import type {SciFiPlugDevice, SciFiPlugsConfig} from './config.js';
import {
  isPlugOn,
  isPlugUnavailable,
  plugIcon,
  plugName,
  renderPlugHeader,
  renderPlugImage,
} from './plug-header.js';
import {renderPlugSensors} from './plug-sensors.js';
import {
  HASS_PLUG_SERVICE,
  HASS_PLUG_SERVICE_ACTION_TURN_OFF,
  HASS_PLUG_SERVICE_ACTION_TURN_ON,
} from './plug_const.js';
import {PowerChart, renderPowerSection} from './power-chart.js';
import {
  type HistoryAttempts,
  PowerHistory,
  powerEntityId,
} from './power-history.js';
import {plugStyles} from './styles.js';

import '../../components/buttons/sf-button.js';
import '../../components/sf-toast.js';

const TAG = 'sci-fi-plugs';

@customElement(TAG)
export class SciFiPlugsCard extends SciFiBaseCard {
  static override styles = [sciFiCommonStyles, plugStyles];

  /** Configured ids only: when all are absent the base card shows its banner. */
  protected override getConfiguredEntities(): string[] {
    return this.getRelevantEntities();
  }

  protected override get usesRegistries(): boolean {
    return true;
  }

  protected override getRelevantEntities(): string[] {
    const entities = new Set<string>();

    if (this.config.devices) {
      for (const device of this.config.devices) {
        if (device.entity_id) {
          entities.add(device.entity_id);
        }
        if (device.sensors) {
          for (const entityId of Object.keys(device.sensors)) {
            entities.add(entityId);
          }
        }
      }
    }

    return Array.from(entities);
  }

  declare config: SciFiPlugsConfig;

  @state() private _selected_plug_id: number = 0;

  /** FR-1: replaced by a new Map on every change, so Lit re-renders the section. */
  @state() private _historyAttempts: HistoryAttempts = new Map();

  private readonly _history = new PowerHistory({
    request: (path) => this.hass.callApi<unknown>('GET', path),
    publish: (attempts) => {
      this._historyAttempts = attempts;
    },
  });

  /** Driven from updated(), not by the template. */
  private readonly _powerChart = new PowerChart();

  // ── Lifecycle ───────────────────────────────────────────────────────────────

  /**
   * An edit that shortens `devices` leaves the selected index out of bounds,
   * and the header then dereferences undefined — the whole card becomes the
   * error card. The vacuum card specifies this clamp (its willUpdate reset case); the plugs spec
   * declared the case impossible instead.
   */
  override willUpdate(
    changedProperties: Map<string | number | symbol, unknown>
  ): void {
    super.willUpdate(changedProperties);
    const count = this.config?.devices?.length ?? 0;
    if (count === 0) return;
    if (this._selected_plug_id > count - 1 || this._selected_plug_id < 0) {
      this._selected_plug_id = 0;
    }
  }

  /**
   * FR-2: a request starts whenever the card body is on screen, hass is set,
   * the selected plug has a power sensor and its key was never attempted —
   * evaluated on every update, whatever changed and whatever the mount order.
   * FR-3: a present key (error included) never starts one.
   */
  protected override updated(
    changedProperties: Map<string | number | symbol, unknown>
  ): void {
    super.updated(changedProperties);
    // Off the page nothing would destroy a chart; connectedCallback asks for this update again.
    if (!this.isConnected) return;
    const container = this.shadowRoot?.querySelector('.chart-container');
    const key = this._selectedPowerKey();
    if (!container || !key) {
      this._powerChart.destroy();
      return;
    }
    if (!this.hass) return;
    const attempt = this._historyAttempts.get(key);
    if (!attempt) this._history.start(key);
    // B-2: a loaded record selected anew is drawn from its datasets, no request (FR-12).
    else if (attempt.status === 'loaded')
      this._powerChart.show(container, attempt);
    else this._powerChart.destroy();
  }

  /** B-6: an answer lost while detached would leave a spinner forever; restart it. */
  override connectedCallback(): void {
    super.connectedCallback();
    this._history.resume();
    // The chart went with the disconnection: updated() draws the loaded record again.
    this.requestUpdate();
  }

  /** FR-17: no timer or chart outlives the card, and no late answer writes anything. */
  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._history.stop();
    this._powerChart.destroy();
  }

  /**
   * FR-11: a key no longer configured is dropped and the chart destroyed; a
   * key still configured keeps its record as-is (B-5). The selected index is
   * clamped by willUpdate.
   */
  override setConfig(config: SciFiPlugsConfig): void {
    super.setConfig(config);
    this._history.keep(
      new Set(
        (config.devices ?? [])
          .map(powerEntityId)
          .filter((k): k is string => k !== undefined)
      )
    );
    this._powerChart.destroy();
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  protected override renderCard(): TemplateResult {
    if (!this.config.devices?.length) {
      return html`<ha-card></ha-card>`;
    }

    const device = this.config.devices[this._selected_plug_id]!;

    return html`
      <ha-card>
        <div class="container">
          ${renderPlugHeader(this.hass, device)}
          ${this._renderContent(device)}
          ${this._renderFooter()}
        </div>
        <sf-toast></sf-toast>
      </ha-card>
    `;
  }

  // ── Content ────────────────────────────────────────────────────────────────

  private _renderContent(device: SciFiPlugDevice): TemplateResult {
    const key = powerEntityId(device);
    const status = key ? this._historyAttempts.get(key)?.status : undefined;
    return html`
      <div class="content">
        <div class="info">
          ${renderPlugImage(this.hass, device, () => this._toggle(device))}
          ${renderPlugSensors(this.hass, device, {
            onSelect: (id, option) => this._onSelectChange(id, option),
            onLockToggle: (id) => this._onLockToggle(id),
          })}
        </div>
        ${renderPowerSection(status, this._retryHistory)}
      </div>
    `;
  }

  // ── Sensors ────────────────────────────────────────────────────────────────

  private _onSelectChange(entityId: string, option: string): void {
    void this._callService(
      DOMAIN.SELECT,
      'select_option',
      {entity_id: entityId, option},
      msg('done')
    );
  }

  private _onLockToggle(entityId: string): void {
    const currentState = this.hass.states[entityId]?.state;
    const service = currentState === 'on' ? 'turn_off' : 'turn_on';
    void this._callService(
      DOMAIN.SWITCH,
      service,
      {entity_id: entityId},
      msg('done')
    );
  }

  // ── Footer ─────────────────────────────────────────────────────────────────

  private _renderFooter(): TemplateResult {
    const multiple = (this.config.devices?.length ?? 0) > 1;
    return html`
      <div class="footer">
        <div class="${multiple ? '' : 'hide'}">
          <sf-button icon="mdi:chevron-left" label="${msg('Previous')}" @button-click="${this._prev}"></sf-button>
        </div>
        <div class="number">
          ${this.config.devices?.map(
            (d, i) => html`
              <sf-button
                icon="${plugIcon(this.hass, d)}"
                label="${plugName(this.hass, d)}"
                ?current="${i === this._selected_plug_id}"
                class="${i === this._selected_plug_id ? 'active' : ''}"
                @button-click="${() => {
                  this._selected_plug_id = i;
                }}"
              ></sf-button>
            `
          )}
        </div>
        <div class="${multiple ? '' : 'hide'}">
          <sf-button icon="mdi:chevron-right" label="${msg('Next')}" @button-click="${this._next}"></sf-button>
        </div>
      </div>
    `;
  }

  private _prev = (): void => {
    const len = this.config.devices?.length ?? 0;
    this._selected_plug_id =
      this._selected_plug_id === 0 ? len - 1 : this._selected_plug_id - 1;
  };

  private _next = (): void => {
    const len = this.config.devices?.length ?? 0;
    this._selected_plug_id =
      this._selected_plug_id === len - 1 ? 0 : this._selected_plug_id + 1;
  };

  // ── Toggle ─────────────────────────────────────────────────────────────────

  private _toggle(device: SciFiPlugDevice): void {
    if (!device.entity_id || isPlugUnavailable(this.hass, device)) return;
    void this._callService(
      HASS_PLUG_SERVICE,
      isPlugOn(this.hass, device)
        ? HASS_PLUG_SERVICE_ACTION_TURN_OFF
        : HASS_PLUG_SERVICE_ACTION_TURN_ON,
      {entity_id: device.entity_id},
      msg('done')
    );
  }

  // ── Power history ──────────────────────────────────────────────────────────

  private _selectedPowerKey(): string | undefined {
    return powerEntityId(this.config?.devices?.[this._selected_plug_id]);
  }

  /**
   * FR-7/FR-16: a second activation in the same tick finds the record loading
   * and starts nothing; focus goes to the section, which outlives the button.
   */
  private _retryHistory = (): void => {
    const key = this._selectedPowerKey();
    if (!key || this._historyAttempts.get(key)?.status !== 'error') return;
    this._history.start(key);
    (
      this.shadowRoot?.querySelector('.chart-section') as HTMLElement | null
    )?.focus();
  };

  // ── Card registration ──────────────────────────────────────────────────────

  override getCardSize(): number {
    return this.config ? 13 : 3;
  }

  static getConfigElement(): HTMLElement {
    return document.createElement(`${TAG}-editor`);
  }

  static getStubConfig(): SciFiPlugsConfig {
    return {type: `custom:${TAG}`, devices: []};
  }
}

declare global {
  interface HTMLElementTagNameMap {
    [TAG]: SciFiPlugsCard;
  }
}
