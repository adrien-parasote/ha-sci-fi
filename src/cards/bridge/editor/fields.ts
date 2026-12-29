/**
 * What the sections of the bridge editor are made of: their frame, their entries, and their fields, each
 * a label, a value and what a change of it does.
 */
import {type TemplateResult, html, nothing} from 'lit';
import {live} from 'lit/directives/live.js';

import type {InputUpdateDetail} from '../../../components/editor-inputs/sf-editor-input.js';
import type {Domain} from '../../../types/domains.js';
import type {HassEntity} from '../../../types/ha.js';
import {readNumber} from '../../../utils/entity-state.js';
import {withKey} from '../../../utils/with-key.js';
import type {SciFiBridgeConfig} from '../config.js';
import {
  type SectionKey,
  type SettingsKey,
  disableSection,
  enableSection,
} from './config-edits.js';

import '../../../components/editor-inputs/sf-editor-accordion.js';
import '../../../components/editor-inputs/sf-editor-dropdown-entity.js';
import '../../../components/editor-inputs/sf-editor-dropdown-icon.js';
import '../../../components/editor-inputs/sf-editor-dropdown.js';
import '../../../components/editor-inputs/sf-editor-input.js';

/** What a section reads and does. */
export interface EditorContext {
  /** The config on screen. */
  readonly config: SciFiBridgeConfig;
  getLabel(key: string): string;
  entities(...domains: Domain[]): HassEntity[];
  /** Sends what `change` makes of the config held at that moment, which may be newer than the one on screen. */
  edit(change: (config: SciFiBridgeConfig) => SciFiBridgeConfig): void;
}

export interface EditorSection<K extends SectionKey> {
  readonly key: K;
  /** The label key of its title. */
  readonly title: string;
  readonly icon: string;
  /** What the section holds once enabled. */
  created(): NonNullable<SciFiBridgeConfig[K]>;
}

/** The accordion of a section: `content` and the way to disable it, or the way to enable it while it has none. */
export function renderSection<K extends SectionKey>(
  ctx: EditorContext,
  section: EditorSection<K>,
  content: TemplateResult | undefined,
  addButton: TemplateResult | typeof nothing = nothing
): TemplateResult {
  const {key, title, icon} = section;
  return html`
    <sf-editor-accordion icon="${icon}" title="${ctx.getLabel(title)}" ?open="${!!content}">
      <div class="panel">
        ${
          content
            ? html`
          ${content}
          <div class="btn-row">
            ${addButton}
            <button class="btn-action" @click="${() => ctx.edit((c) => disableSection(c, key))}">✕ ${ctx.getLabel('action-disable')}</button>
          </div>
        `
            : html`
          <button class="btn-add" @click="${() => ctx.edit((c) => enableSection(c, key, section.created()))}">▶ ${ctx.getLabel('action-enable-section')}</button>
        `
        }
      </div>
    </sf-editor-accordion>
  `;
}

/** The icon of a section: its default shows, with nothing to clear, while none is configured. */
export function renderSectionIcon(
  ctx: EditorContext,
  section: EditorSection<SettingsKey>
): TemplateResult {
  const {key} = section;
  const icon = ctx.config[key]?.icon;
  return html`
    <sf-editor-dropdown-icon
      .label="${ctx.getLabel('input-icon-section')}"
      ?required="${!icon}"
      .value="${live(icon || section.icon)}"
      @input-update="${(e: CustomEvent<InputUpdateDetail>) => ctx.edit((c) => ({...c, [key]: withKey(c[key], 'icon', e.detail.value)}))}"
    ></sf-editor-dropdown-icon>
  `;
}

export function renderAddButton(
  label: string,
  add: () => void
): TemplateResult {
  return html`<button class="btn-add" @click="${add}">+ ${label}</button>`;
}

/** An entry of a list: its fields, and the button that removes it. */
export function renderEntry(
  ctx: EditorContext,
  fields: TemplateResult,
  remove: () => void
): TemplateResult {
  return html`
    <div class="list-row">
      ${fields}
      <button class="btn-delete" @click="${remove}">✕ ${ctx.getLabel('action-remove')}</button>
    </div>
  `;
}

interface Field {
  readonly label: string;
  readonly value: string | undefined;
  readonly required?: boolean;
  change(value: string): void;
}

const changed =
  (field: Pick<Field, 'change'>) =>
  (e: CustomEvent<InputUpdateDetail>): void =>
    field.change(e.detail.value);

export function entityField(
  field: Field & {readonly items: HassEntity[]}
): TemplateResult {
  return html`
    <sf-editor-dropdown-entity
      .label="${field.label}"
      ?required="${field.required}"
      .value="${field.value ?? ''}"
      .items="${field.items}"
      @input-update="${changed(field)}"
    ></sf-editor-dropdown-entity>
  `;
}

export function iconField(field: Field): TemplateResult {
  return html`
    <sf-editor-dropdown-icon
      .label="${field.label}"
      ?required="${field.required}"
      .value="${field.value ?? ''}"
      @input-update="${changed(field)}"
    ></sf-editor-dropdown-icon>
  `;
}

export function textField(
  field: Omit<Field, 'required'> & {leave?(): void}
): TemplateResult {
  return html`
    <sf-editor-input
      .label="${field.label}"
      .value="${field.value ?? ''}"
      @input-update="${changed(field)}"
      @focusout="${field.leave}"
    ></sf-editor-input>
  `;
}

/** Emptied, it hands `undefined`, and shows in grey the number the card then takes. */
export function numberField(field: {
  readonly label: string;
  readonly value: number | undefined;
  readonly fallback: number;
  change(value: number | undefined): void;
}): TemplateResult {
  return html`
    <sf-editor-input
      type="number"
      .label="${field.label}"
      .value="${String(field.value ?? '')}"
      .placeholder="${String(field.fallback)}"
      @input-update="${(e: CustomEvent<InputUpdateDetail>) => field.change(readNumber(e.detail.value))}"
    ></sf-editor-input>
  `;
}

/** One of a few values, never left empty. */
export function choiceField<T extends string>(field: {
  readonly label: string;
  readonly value: T | undefined;
  readonly items: readonly T[];
  change(value: T): void;
}): TemplateResult {
  return html`
    <sf-editor-dropdown
      .label="${field.label}"
      required
      .value="${field.value ?? ''}"
      .items="${field.items}"
      disabled-filter
      @input-update="${(e: CustomEvent<InputUpdateDetail>) => field.change(e.detail.value as T)}"
    ></sf-editor-dropdown>
  `;
}

/** The name of an entry beside the icon that replaces its default. */
export function nameAndIconFields(
  ctx: EditorContext,
  entry: {readonly name?: string; readonly icon?: string},
  update: (patch: {name?: string; icon?: string}) => void
): TemplateResult {
  return html`
    <div class="field-row">
      ${textField({
        label: ctx.getLabel('input-name'),
        value: entry.name,
        change: (name) => update({name}),
      })}
      ${iconField({
        label: ctx.getLabel('input-icon-optional'),
        value: entry.icon,
        change: (icon) => update({icon: icon || undefined}),
      })}
    </div>
  `;
}
