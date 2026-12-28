/**
 * SciFiBaseEditor — Abstract base class for every card editor.
 * (Said "all 8" until 2026-11-01; there are 11.)
 * Manages config updates and dispatches 'config-changed' for Lovelace.
 *
 * Spec 10 additions:
 *  - _getNewConfig<T>()   — deep-clone of current config (immutable updates)
 *  - _dispatchChange()    — dispatch 'config-changed' + sync local state
 *  - getLabel(key)        — i18n label dictionary (80+ keys)
 */
import {msg, str, updateWhenLocaleChanges} from '@lit/localize';
import {LitElement, type TemplateResult, html} from 'lit';
import {property} from 'lit/decorators.js';

import {syncLocale} from '../locales/sync-locale.js';
import type {SciFiBaseConfig} from '../types/config.js';
import type {HomeAssistantExt} from '../types/ha.js';

import '../components/sf-icon/sf-icon.js';

/**
 * Labels shared by two or more card editors, or reached only through a
 * dynamically built key. Everything card-specific lives in
 * src/cards/<card>/labels.ts (ADR-017).
 *
 * A key here must have a live consumer: `getLabel()` returns '' for an unknown
 * key, so an orphaned entry is invisible until an extract run drifts the xliff.
 *
 * A function, not a const: msg() must re-resolve on every lookup so labels
 * follow a locale change.
 */
export function sharedEditorLabels(): Record<string, string> {
  return {
    'section-title-header': msg('Header'),
    'section-title-settings': msg('Settings'),
    'section-title-vehicle': msg('Vehicle'),
    'section-title-weather': msg('Weather'),
    'section-title-technical': msg('Technical'),
    'section-title-appearance': msg('Appearance'),
    'section-title-entity': msg('Entity'),
    'section-title-storage': msg('Storage'),
    'section-title-energy': msg('Energy'),
    'section-title-other': msg('Others'),
    'section-title-monitoring': msg('Monitoring'),
    'section-title-device': msg('Device'),
    'section-title-custom-actions': msg('Custom actions'),
    'text-optional': msg('(optional)'),
    'text-required': msg('(required)'),
    'text-child-lock': msg('Child lock?'),
    'text-power-outage-memory': msg('Power outage memory'),
    'text-other-sensor': msg('Others sensors'),
    'edit-section-title': msg('Edit'),
    'action-back': msg('Back'),
    'action-delete': msg('Delete'),
    'input-entities-to-exclude': msg('Entities to exclude'),
    'input-icon': msg('Icon'),
    'input-weather-alert-entity-id': msg('Weather alert entity id'),
    'input-message-text': msg('Message'),
    'input-weather-entity': msg('Weather entity'),
    'input-name': msg('Name'),
    'input-active-icon': msg('Active icon'),
    'input-inactive-icon': msg('Inactive icon'),
    'input-entity-id': msg('Entity id'),
    'input-alert-green': msg('Green state'),
    'input-alert-yellow': msg('Yellow state'),
    'input-alert-orange': msg('Orange state'),
    'input-alert-red': msg('Red state'),
  };
}

/** Section-title icons shared by two or more card editors. Static, no i18n. */
const SHARED_SECTION_ICONS: Record<string, string> = {
  'section-title-header': 'mdi:page-layout-header',
  'section-title-settings': 'mdi:tune-vertical-variant',
  'section-title-vehicle': 'mdi:selection-ellipse-arrow-inside',
  'section-title-weather': 'mdi:theme-light-dark',
  'section-title-technical': 'mdi:cog-outline',
  'section-title-appearance': 'mdi:palette-outline',
  'section-title-entity': 'mdi:selection-ellipse-arrow-inside',
  'section-title-storage': 'mdi:archive-outline',
  'section-title-energy': 'mdi:flash-outline',
  'section-title-other': 'mdi:dots-horizontal-circle-outline',
  'section-title-monitoring': 'mdi:monitor-eye',
  'section-title-device': 'mdi:devices',
  'section-title-custom-actions': 'mdi:gesture-tap-button',
};

export abstract class SciFiBaseEditor extends LitElement {
  private _hassInternal?: HomeAssistantExt;

  get hass(): HomeAssistantExt | undefined {
    return this._hassInternal;
  }

  @property({attribute: false})
  set hass(hass: HomeAssistantExt | undefined) {
    this._hassInternal = hass;
    syncLocale(hass);
    if (hass) this.onHass(hass);
  }

  /**
   * Called each time Home Assistant hands over its state: the place to derive lists from it.
   * Override this, never the `hass` setter: a setter alone hides the getter, and `this.hass`
   * then reads undefined.
   */
  protected onHass(_hass: HomeAssistantExt): void {}

  @property({attribute: false})
  config!: SciFiBaseConfig;

  constructor() {
    super();
    updateWhenLocaleChanges(this);
  }

  // ─── Config input ───────────────────────────────────────────────────────────

  setConfig(config: SciFiBaseConfig): void {
    this.config = config;
  }

  // ─── Immutable config helpers (Spec 10) ─────────────────────────────────────

  /**
   * Deep-clones the current config to ensure immutable updates.
   * Returns Mutable<T> so callers can freely assign cloned (non-readonly) fields.
   * Falls back to an empty object if config is not yet set.
   */
  protected _getNewConfig<T extends SciFiBaseConfig>(): {
    -readonly [K in keyof T]: T[K];
  } {
    return this.config
      ? (JSON.parse(JSON.stringify(this.config)) as {
          -readonly [K in keyof T]: T[K];
        })
      : ({} as {-readonly [K in keyof T]: T[K]});
  }

  /**
   * Updates local config reference synchronously (prevents stale state/race
   * conditions) then dispatches 'config-changed' to Lovelace.
   *
   * @param newConfig — the complete new config object (NOT a partial patch)
   */
  protected _dispatchChange(newConfig: SciFiBaseConfig): void {
    this.config = newConfig; // CRITICAL: sync local ref before Lovelace updates
    this.dispatchEvent(
      new CustomEvent<{config: SciFiBaseConfig}>('config-changed', {
        bubbles: true,
        composed: true,
        detail: {config: newConfig},
      })
    );
  }

  // ─── Label lookup (Spec 10 — i18n; ADR-017 — per-card dictionaries) ─────────

  /**
   * Labels owned by this editor's card. Subclasses override with their own
   * dictionary from src/cards/<card>/labels.ts. A card key shadows a shared one.
   */
  protected get cardLabels(): Record<string, string> {
    return {};
  }

  /** Section-title icons owned by this editor's card. Same contract as cardLabels. */
  protected get cardSectionIcons(): Record<string, string> {
    return {};
  }

  /**
   * Returns a localized label string for the given key.
   * Returns '' for unknown keys to prevent crashes.
   */
  getLabel(key: string): string {
    const labels: Record<string, string> = {
      ...sharedEditorLabels(),
      ...this.cardLabels,
    };
    return (key in labels ? labels[key] : '') ?? '';
  }

  /** What the button beside a person or an entity does: hide it when it is shown, else show it. */
  protected toggleLabel(name: string, shown: boolean): string {
    return shown ? msg(str`Hide ${name}`) : msg(str`Show ${name}`);
  }

  /** Who a row of a list of persons is about: the picture, or the initial without one, and the name. */
  protected renderPerson(person: {
    readonly friendlyName: string;
    readonly entityPicture: string | null;
  }): TemplateResult {
    const initial = person.friendlyName.charAt(0).toUpperCase();
    return html`
      <div class="avatar">
        ${
          person.entityPicture
            ? html`<img src="${person.entityPicture}" alt="${person.friendlyName}" />`
            : html`<span class="avatar-initial">${initial}</span>`
        }
      </div>
      <div class="person-name">${person.friendlyName}</div>
    `;
  }

  /**
   * Section icon + label for use inside <h1>. Falls back to a neutral icon for
   * a key neither the kernel nor the card declares.
   */
  getSectionTitle(key: string): TemplateResult {
    const icons: Record<string, string> = {
      ...SHARED_SECTION_ICONS,
      ...this.cardSectionIcons,
    };
    const icon = icons[key] ?? 'mdi:circle-small';
    return html`
      <sf-icon icon="${icon}" style="--icon-width:16px;--icon-height:16px;"></sf-icon>
      <span>${this.getLabel(key)}</span>
    `;
  }

  // ─── Sealed render ──────────────────────────────────────────────────────────

  override render(): TemplateResult {
    if (!this.config) return html`<div>${msg('No config')}</div>`;
    try {
      return this.renderEditor();
    } catch (err) {
      console.error(`[${this.tagName}] Render error:`, err);
      return html`<div role="alert">${msg('This editor cannot show the configuration. Use the code editor.')}</div>`;
    }
  }

  /** Subclasses implement this to render the editor UI. */
  protected abstract renderEditor(): TemplateResult;
}
