/**
 * <sci-fi-bridge-editor> — Graphical editor for the sci-fi-bridge card.
 * Spec: docs/specs/cards/bridge.md §Editor
 * Extends: SciFiBaseEditor (src/utils/base-editor.ts)
 *
 * REWRITE: uses only sf-editor-* components (no HA WC dependencies).
 * - sf-editor-accordion    → replaces ha-expansion-panel
 * - sf-editor-dropdown-entity → replaces ha-entity-picker
 * - sf-editor-input        → replaces ha-textfield
 * - sf-editor-dropdown     → replaces ha-select / mwc-select
 * - native <button>        → replaces mwc-button / mwc-icon-button
 */
import {type TemplateResult, html} from 'lit';
import {customElement} from 'lit/decorators.js';
import {live} from 'lit/directives/live.js';

import type {InputUpdateDetail} from '../../components/editor-inputs/sf-editor-input.js';
import {sciFiEditorCommonStyles} from '../../styles/editor-common.js';
import {SciFiBaseEditor} from '../../utils/base-editor.js';
import {withKey} from '../../utils/with-key.js';
import type {BridgePersonEntry, SciFiBridgeConfig} from './config.js';

import '../../components/editor-inputs/sf-editor-accordion.js';
import '../../components/editor-inputs/sf-editor-dropdown-entity.js';
import '../../components/editor-inputs/sf-editor-dropdown.js';
import '../../components/editor-inputs/sf-editor-dropdown-icon.js';
import '../../components/editor-inputs/sf-editor-input.js';
import '../../components/sf-icon/sf-icon.js';
import '../../components/buttons/sf-button.js';

import {DOMAIN, type Domain} from '../../types/domains.js';
import {renderAccessSection} from './editor/access.js';
import {renderActionsSection} from './editor/actions.js';
import {renderAlertsSection} from './editor/alerts.js';
import {
  type AppliancesContext,
  renderAppliancesSection,
} from './editor/appliances.js';
import {renderAutomationsSection} from './editor/automations.js';
import {
  type SectionKey,
  disableSection,
  enableSection,
} from './editor/config-edits.js';
import {bridgeEditorStyles} from './editor/editor-styles.js';
import type {EditorEntity} from './editor/fields.js';
import {renderStoveSection} from './editor/stove.js';
import {renderVehicleSection} from './editor/vehicle.js';
import {bridgeLabels} from './labels.js';

const TAG = 'sci-fi-bridge-editor';

@customElement(TAG)
export class SciFiBridgeEditor extends SciFiBaseEditor {
  protected override get cardLabels(): Record<string, string> {
    return bridgeLabels();
  }

  static override styles = [sciFiEditorCommonStyles, bridgeEditorStyles];

  // ── Config helpers ──────────────────────────────────────────────────────────

  private get _config(): SciFiBridgeConfig {
    return this.config as SciFiBridgeConfig;
  }

  /** The running states being typed, by cycle index: dropped once the field is left. */
  private readonly _typedStates = new Map<number, string>();
  private _lastEmitted: unknown;

  /** A config the editor did not emit comes from outside: the typed strings no longer apply. */
  override setConfig(config: SciFiBridgeConfig): void {
    if (config !== this._lastEmitted) this._typedStates.clear();
    super.setConfig(config);
  }

  private _dispatch(updated: SciFiBridgeConfig): void {
    this._lastEmitted = updated;
    this._dispatchChange(updated);
  }

  /** Sends what `change` makes of the config held when the person acts. */
  private _edit(
    change: (config: SciFiBridgeConfig) => SciFiBridgeConfig
  ): void {
    this._dispatch(change(this._getNewConfig<SciFiBridgeConfig>()));
  }

  /** The icon of a section: its default shows, with nothing to clear, while none is configured. */
  private _renderSectionIcon(
    section:
      'alerts' | 'access' | 'automations' | 'appliances' | 'stove' | 'vehicle',
    icon: string | undefined,
    fallback: string
  ): TemplateResult {
    return html`
      <sf-editor-dropdown-icon
        .label="${this.getLabel('input-icon-section')}"
        ?required="${!icon}"
        .value="${live(icon || fallback)}"
        @input-update="${(e: CustomEvent<InputUpdateDetail>) => {
          const c = this._getNewConfig<SciFiBridgeConfig>();
          this._dispatch({
            ...c,
            [section]: withKey(c[section], 'icon', e.detail.value),
          });
        }}"
      ></sf-editor-dropdown-icon>
    `;
  }

  private get _hassEntities(): Record<
    string,
    {entity_id: string; attributes: {friendly_name?: string; icon?: string}}
  > {
    if (!this.hass?.states) return {};
    return this.hass.states;
  }

  /** Filter hass entities by domain prefix(es) */
  private _entitiesByDomain(...domains: Domain[]): EditorEntity[] {
    return Object.values(this._hassEntities).filter((e) =>
      domains.some((d) => e.entity_id.startsWith(`${d}.`))
    );
  }

  /** What the sections are given to show the config on screen and to change the one held. */
  private get _context(): AppliancesContext {
    return {
      config: this._config,
      getLabel: (key) => this.getLabel(key),
      entities: (...domains) => this._entitiesByDomain(...domains),
      edit: (change) => this._edit(change),
      typedStates: this._typedStates,
      refresh: () => this.requestUpdate(),
    };
  }

  // ── Render ──────────────────────────────────────────────────────────────────

  protected override renderEditor(): TemplateResult {
    const ctx = this._context;
    return html`
      <div class="editor-body">
        ${this._renderCrewSection()}
        ${renderAlertsSection(ctx)}
        ${renderAccessSection(ctx)}
        ${renderAutomationsSection(ctx)}
        ${renderAppliancesSection(ctx)}
        ${renderStoveSection(ctx)}
        ${renderVehicleSection(ctx)}
        ${renderActionsSection(ctx)}
      </div>
    `;
  }

  // ── CREW ────────────────────────────────────────────────────────────────────

  /** Build the person list from hass states (same pattern as hexa visibility). */
  private get _hassPersons(): Array<{
    entityId: string;
    friendlyName: string;
    entityPicture: string | null;
  }> {
    if (!this.hass?.states) return [];
    return Object.values(this.hass.states)
      .filter((e) => e.entity_id.startsWith(`${DOMAIN.PERSON}.`))
      .map((e) => ({
        entityId: e.entity_id,
        friendlyName: e.attributes['friendly_name'] ?? e.entity_id,
        entityPicture: e.attributes['entity_picture'] ?? null,
      }));
  }

  private _renderCrewSection(): TemplateResult {
    const selectedIds = (this._config.persons ?? []).map((p) => p.entity);
    const enabled = !!this._config.persons;
    const allPersons = this._hassPersons;

    return html`
      <sf-editor-accordion
        title="${this.getLabel('section-title-crew')}"
        icon="mdi:account-group"
        ?open="${enabled}"
      >
        <div class="panel">
          ${
            enabled
              ? html`
            <!-- Liste toutes les personnes hass — même pattern que visibilité hexa -->
            <div class="people">
              ${allPersons.map((person) => {
                const active = selectedIds.includes(person.entityId);
                return html`
                  <div class="people-row">
                    ${this.renderPerson(person)}
                    <sf-button
                      icon="${active ? 'mdi:account-check' : 'mdi:account-off-outline'}"
                      label="${this.toggleLabel(person.friendlyName, active)}"
                      style="--btn-icon-color: ${active ? 'var(--secondary-light-color, rgb(102,156,210))' : 'rgba(224,232,255,0.25)'};"
                      @button-click="${() => this._togglePerson(person.entityId)}"
                    ></sf-button>
                  </div>
                `;
              })}
            </div>
            <div class="btn-row">
              <button class="btn-action" @click="${() => this._disableSection('persons')}">✕ ${this.getLabel('action-disable')}</button>
            </div>
          `
              : html`
            <button class="btn-add" @click="${() => this._enableSection('persons', [])}">▶ ${this.getLabel('action-enable-section')}</button>
          `
          }
        </div>
      </sf-editor-accordion>
    `;
  }

  /** Toggle a person entity in config.persons (add if absent, remove if present). */
  private _togglePerson(entityId: string): void {
    const c = this._getNewConfig<SciFiBridgeConfig>();
    const current: BridgePersonEntry[] = c.persons ?? [];
    const exists = current.some((p) => p.entity === entityId);
    const updated: BridgePersonEntry[] = exists
      ? current.filter((p) => p.entity !== entityId)
      : [...current, {entity: entityId}];
    this._dispatch({...c, persons: updated.length ? updated : []});
  }

  // ── Section enable / disable ────────────────────────────────────────────────

  private _disableSection(key: SectionKey): void {
    this._edit((c) => disableSection(c, key));
  }

  private _enableSection<K extends SectionKey>(
    key: K,
    value: NonNullable<SciFiBridgeConfig[K]>
  ): void {
    this._edit((c) => enableSection(c, key, value));
  }
}

declare global {
  interface HTMLElementTagNameMap {
    [TAG]: SciFiBridgeEditor;
  }
}
