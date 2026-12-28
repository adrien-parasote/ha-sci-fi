/** The actions section of the bridge editor. Its own icon is set in YAML only: no field offers it. */
import {type TemplateResult, html} from 'lit';

import {DOMAIN} from '../../../types/domains.js';
import type {HassEntity} from '../../../types/ha.js';
import type {BridgeActionItem, BridgeActionsConfig} from '../config.js';
import {addEntry, patchEntry, removeEntry} from './config-edits.js';
import {
  type EditorContext,
  type EditorSection,
  entityField,
  iconField,
  renderAddButton,
  renderEntry,
  renderSection,
  textField,
} from './fields.js';

const SECTION: EditorSection<'actions'> = {
  key: 'actions',
  title: 'section-title-actions',
  icon: 'mdi:lightning-bolt',
  created: () => ({items: []}),
};

export function renderActionsSection(ctx: EditorContext): TemplateResult {
  const actions = ctx.config.actions;
  return renderSection(
    ctx,
    SECTION,
    actions && renderActionList(ctx, actions),
    renderAddButton(ctx.getLabel('section-title-action'), () =>
      ctx.edit((c) => addEntry(c, 'actions', 'items', {entity: ''}))
    )
  );
}

function renderActionList(
  ctx: EditorContext,
  actions: BridgeActionsConfig
): TemplateResult {
  const offered = ctx.entities(
    DOMAIN.INPUT_BUTTON,
    DOMAIN.SCRIPT,
    DOMAIN.AUTOMATION
  );
  return html`${(actions.items ?? []).map((item, i) => renderActionEntry(ctx, item, i, offered))}`;
}

function renderActionEntry(
  ctx: EditorContext,
  item: BridgeActionItem,
  i: number,
  offered: HassEntity[]
): TemplateResult {
  const update = (patch: Partial<BridgeActionItem>): void =>
    ctx.edit((c) => patchEntry(c, 'actions', 'items', i, patch));
  return renderEntry(
    ctx,
    html`
      ${entityField({
        label: ctx.getLabel('input-action-entity'),
        required: true,
        value: item.entity,
        items: offered,
        change: (entity) => update({entity}),
      })}
      <div class="field-row">
        ${textField({
          label: ctx.getLabel('input-name'),
          value: item.name,
          change: (name) => update({name: name || undefined}),
        })}
        ${iconField({
          label: ctx.getLabel('input-icon-optional'),
          value: item.icon,
          change: (icon) => update({icon: icon || undefined}),
        })}
        ${textField({
          label: ctx.getLabel('input-color-optional'),
          value: item.color,
          change: (color) => update({color: color || undefined}),
        })}
      </div>
    `,
    () => ctx.edit((c) => removeEntry(c, 'actions', 'items', i))
  );
}
