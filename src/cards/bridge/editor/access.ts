/** The access section of the bridge editor: covers, each with its lock. */
import {type TemplateResult, html} from 'lit';

import {DOMAIN} from '../../../types/domains.js';
import type {HassEntity} from '../../../types/ha.js';
import type {BridgeAccessConfig, BridgeAccessEntry} from '../config.js';
import {addEntry, patchEntry, removeEntry} from './config-edits.js';
import {
  type EditorContext,
  type EditorSection,
  entityField,
  nameAndIconFields,
  renderAddButton,
  renderEntry,
  renderSection,
  renderSectionIcon,
} from './fields.js';

const SECTION: EditorSection<'access'> = {
  key: 'access',
  title: 'section-title-access',
  icon: 'mdi:door-closed',
  created: () => ({items: []}),
};

export function renderAccessSection(ctx: EditorContext): TemplateResult {
  const access = ctx.config.access;
  return renderSection(
    ctx,
    SECTION,
    access && renderAccessFields(ctx, access),
    renderAddButton(ctx.getLabel('section-title-access'), () =>
      ctx.edit((c) => addEntry(c, 'access', 'items', {entity: '', name: ''}))
    )
  );
}

function renderAccessFields(
  ctx: EditorContext,
  access: BridgeAccessConfig
): TemplateResult {
  const offered = {
    covers: ctx.entities(DOMAIN.COVER),
    locks: ctx.entities(DOMAIN.LOCK),
  };
  return html`
    ${renderSectionIcon(ctx, SECTION)}
    ${(access.items ?? []).map((item, i) => renderAccessEntry(ctx, item, i, offered))}
  `;
}

function renderAccessEntry(
  ctx: EditorContext,
  item: BridgeAccessEntry,
  i: number,
  offered: {readonly covers: HassEntity[]; readonly locks: HassEntity[]}
): TemplateResult {
  const update = (patch: Partial<BridgeAccessEntry>): void =>
    ctx.edit((c) => patchEntry(c, 'access', 'items', i, patch));
  return renderEntry(
    ctx,
    html`
      ${entityField({
        label: ctx.getLabel('input-cover-entity'),
        required: true,
        value: item.entity,
        items: offered.covers,
        change: (entity) => update({entity}),
      })}
      ${nameAndIconFields(ctx, item, update)}
      ${entityField({
        label: ctx.getLabel('input-lock-optional'),
        value: item.lock,
        items: offered.locks,
        change: (lock) => update({lock: lock || undefined}),
      })}
    `,
    () => ctx.edit((c) => removeEntry(c, 'access', 'items', i))
  );
}
