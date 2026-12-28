/**
 * <sci-fi-bridge-editor> — Graphical editor for the sci-fi-bridge card.
 * Spec: docs/specs/cards/bridge.md §Editor
 * Extends: SciFiBaseEditor (src/utils/base-editor.ts)
 *
 * It holds the config and sends the changes; each section shows its own part of it, from `editor/`.
 */
import {type TemplateResult, html} from 'lit';
import {customElement} from 'lit/decorators.js';

import {sciFiEditorCommonStyles} from '../../styles/editor-common.js';
import type {Domain} from '../../types/domains.js';
import type {HassEntity} from '../../types/ha.js';
import {SciFiBaseEditor} from '../../utils/base-editor.js';
import type {SciFiBridgeConfig} from './config.js';
import {renderAccessSection} from './editor/access.js';
import {renderActionsSection} from './editor/actions.js';
import {renderAlertsSection} from './editor/alerts.js';
import {
  type AppliancesContext,
  renderAppliancesSection,
} from './editor/appliances.js';
import {renderAutomationsSection} from './editor/automations.js';
import {type CrewContext, renderCrewSection} from './editor/crew.js';
import {bridgeEditorStyles} from './editor/editor-styles.js';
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

  /** The running states being typed, by cycle index: dropped once the field is left. */
  private readonly _typedStates = new Map<number, string>();
  private _lastEmitted: unknown;

  /** A config the editor did not emit comes from outside: the typed strings no longer apply. */
  override setConfig(config: SciFiBridgeConfig): void {
    if (config !== this._lastEmitted) this._typedStates.clear();
    super.setConfig(config);
  }

  /** Sends what `change` makes of the config held when the person acts. */
  private _edit(
    change: (config: SciFiBridgeConfig) => SciFiBridgeConfig
  ): void {
    const updated = change(this._getNewConfig<SciFiBridgeConfig>());
    this._lastEmitted = updated;
    this._dispatchChange(updated);
  }

  /** Filter hass entities by domain prefix(es) */
  private _entitiesByDomain(...domains: Domain[]): HassEntity[] {
    return Object.values(this.hass?.states ?? {}).filter((e) =>
      domains.some((d) => e.entity_id.startsWith(`${d}.`))
    );
  }

  /** What the sections are given to show the config on screen and to change the one held. */
  private get _context(): AppliancesContext & CrewContext {
    return {
      config: this.config as SciFiBridgeConfig,
      getLabel: (key) => this.getLabel(key),
      entities: (...domains) => this._entitiesByDomain(...domains),
      edit: (change) => this._edit(change),
      typedStates: this._typedStates,
      refresh: () => this.requestUpdate(),
      renderPerson: (person) => this.renderPerson(person),
      toggleLabel: (name, shown) => this.toggleLabel(name, shown),
    };
  }

  protected override renderEditor(): TemplateResult {
    const ctx = this._context;
    return html`
      <div class="editor-body">
        ${renderCrewSection(ctx)}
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
}

declare global {
  interface HTMLElementTagNameMap {
    [TAG]: SciFiBridgeEditor;
  }
}
