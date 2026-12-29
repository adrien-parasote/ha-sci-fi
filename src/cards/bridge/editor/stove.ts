/** The stove section of the bridge editor. */
import {type TemplateResult, html} from 'lit';

import {DOMAIN} from '../../../types/domains.js';
import type {BridgeStoveConfig} from '../config.js';
import {patchSection} from './config-edits.js';
import {
  type EditorContext,
  type EditorSection,
  entityField,
  numberField,
  renderSection,
  renderSectionIcon,
} from './fields.js';

const SECTION: EditorSection<'stove'> = {
  key: 'stove',
  title: 'section-title-stove',
  icon: 'sci:stove',
  created: () => ({pellet_quantity: '', pellet_stock: '', status: ''}),
};

export function renderStoveSection(ctx: EditorContext): TemplateResult {
  const stove = ctx.config.stove;
  return renderSection(ctx, SECTION, stove && renderStoveFields(ctx, stove));
}

function renderStoveFields(
  ctx: EditorContext,
  stove: BridgeStoveConfig
): TemplateResult {
  const update = (patch: Partial<BridgeStoveConfig>): void =>
    ctx.edit((c) => patchSection(c, 'stove', patch));
  return html`
    ${renderSectionIcon(ctx, SECTION)}
    ${entityField({
      label: ctx.getLabel('input-pellet-qty-sensor'),
      required: true,
      value: stove.pellet_quantity,
      items: ctx.entities(DOMAIN.SENSOR),
      change: (pellet_quantity) => update({pellet_quantity}),
    })}
    ${entityField({
      label: ctx.getLabel('input-bag-counter'),
      required: true,
      value: stove.pellet_stock,
      items: ctx.entities(DOMAIN.COUNTER),
      change: (pellet_stock) => update({pellet_stock}),
    })}
    ${entityField({
      label: ctx.getLabel('input-status-sensor'),
      required: true,
      value: stove.status,
      // The fumis integration of Home Assistant gives the status as a sensor, others as a binary_sensor.
      items: ctx.entities(DOMAIN.BINARY_SENSOR, DOMAIN.SENSOR),
      change: (status) => update({status}),
    })}
    ${numberField({
      label: ctx.getLabel('input-pellet-low-threshold'),
      value: stove.low_threshold,
      fallback: 0.3,
      change: (low_threshold) => update({low_threshold}),
    })}
  `;
}
