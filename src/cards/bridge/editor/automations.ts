/** The automations section of the bridge editor: toggles, and sliders with their range. */
import {type TemplateResult, html, nothing} from 'lit';

import {DOMAIN} from '../../../types/domains.js';
import type {HassEntity} from '../../../types/ha.js';
import type {
  BridgeAutomationEntry,
  BridgeAutomationsConfig,
} from '../config.js';
import {addEntry, patchEntry, removeEntry} from './config-edits.js';
import {
  type EditorContext,
  type EditorSection,
  choiceField,
  entityField,
  nameAndIconFields,
  numberField,
  renderAddButton,
  renderEntry,
  renderSection,
  renderSectionIcon,
  textField,
} from './fields.js';

const SECTION: EditorSection<'automations'> = {
  key: 'automations',
  title: 'section-title-automations',
  icon: 'mdi:robot',
  created: () => ({items: []}),
};

export function renderAutomationsSection(ctx: EditorContext): TemplateResult {
  const automations = ctx.config.automations;
  return renderSection(
    ctx,
    SECTION,
    automations && renderAutomationFields(ctx, automations),
    renderAddButton(ctx.getLabel('section-title-automations'), () =>
      ctx.edit((c) =>
        addEntry(c, 'automations', 'items', {
          entity: '',
          name: '',
          type: 'toggle',
        })
      )
    )
  );
}

function renderAutomationFields(
  ctx: EditorContext,
  automations: BridgeAutomationsConfig
): TemplateResult {
  const offered = ctx.entities(
    DOMAIN.AUTOMATION,
    DOMAIN.INPUT_NUMBER,
    DOMAIN.SWITCH,
    DOMAIN.INPUT_BOOLEAN,
    DOMAIN.NUMBER
  );
  return html`
    ${renderSectionIcon(ctx, SECTION)}
    ${(automations.items ?? []).map((item, i) => renderAutomationEntry(ctx, item, i, offered))}
  `;
}

function renderAutomationEntry(
  ctx: EditorContext,
  item: BridgeAutomationEntry,
  i: number,
  offered: HassEntity[]
): TemplateResult {
  const update = (patch: Partial<BridgeAutomationEntry>): void =>
    ctx.edit((c) => patchEntry(c, 'automations', 'items', i, patch));
  return renderEntry(
    ctx,
    html`
      ${entityField({
        label: ctx.getLabel('input-entity-id'),
        required: true,
        value: item.entity,
        items: offered,
        change: (entity) => update({entity}),
      })}
      ${nameAndIconFields(ctx, item, update)}
      ${choiceField({
        label: ctx.getLabel('input-type'),
        value: item.type,
        items: ['toggle', 'slider'],
        change: (type) => update({type}),
      })}
      ${item.type === 'slider' ? renderRange(ctx, item, update) : nothing}
    `,
    () => ctx.edit((c) => removeEntry(c, 'automations', 'items', i))
  );
}

function renderRange(
  ctx: EditorContext,
  item: BridgeAutomationEntry,
  update: (patch: Partial<BridgeAutomationEntry>) => void
): TemplateResult {
  return html`
    <div class="field-row">
      ${numberField({
        label: ctx.getLabel('input-min'),
        value: item.min,
        fallback: 0,
        change: (min) => update({min}),
      })}
      ${numberField({
        label: ctx.getLabel('input-max'),
        value: item.max,
        fallback: 100,
        change: (max) => update({max}),
      })}
      ${numberField({
        label: ctx.getLabel('input-step'),
        value: item.step,
        fallback: 1,
        change: (step) => update({step}),
      })}
      ${textField({
        label: ctx.getLabel('input-unit'),
        value: item.unit,
        change: (unit) => update({unit: unit || undefined}),
      })}
    </div>
  `;
}
