/** The appliances section of the bridge editor: cycles, with the states that mean running, and consumables. */
import {type TemplateResult, html, nothing} from 'lit';

import {DOMAIN} from '../../../types/domains.js';
import type {HassEntity} from '../../../types/ha.js';
import type {
  BridgeAppliancesConfig,
  BridgeConsumableEntry,
  BridgeCycleEntry,
} from '../config.js';
import {
  addEntry,
  changeEntry,
  patchEntry,
  removeEntry,
} from './config-edits.js';
import {
  type EditorContext,
  type EditorSection,
  choiceField,
  entityField,
  iconField,
  renderAddButton,
  renderEntry,
  renderSection,
  renderSectionIcon,
  textField,
} from './fields.js';

/** The section also reads and keeps the running states being typed. */
export interface AppliancesContext extends EditorContext {
  /** The text typed in each running states field, by cycle index, until the field is left. */
  readonly typedStates: Map<number, string>;
  /** Shows the fields again when no config was sent. */
  refresh(): void;
}

const SECTION: EditorSection<'appliances'> = {
  key: 'appliances',
  title: 'section-title-appliances',
  icon: 'mdi:washing-machine',
  created: () => ({cycles: []}),
};

export function renderAppliancesSection(
  ctx: AppliancesContext
): TemplateResult {
  const appliances = ctx.config.appliances;
  return renderSection(
    ctx,
    SECTION,
    appliances && renderApplianceLists(ctx, appliances),
    renderAddButton(ctx.getLabel('action-add-consumable'), () =>
      ctx.edit((c) =>
        addEntry(c, 'appliances', 'consumables', {
          entity: '',
          name: '',
          ok_when: 'off',
        })
      )
    )
  );
}

function renderApplianceLists(
  ctx: AppliancesContext,
  appliances: BridgeAppliancesConfig
): TemplateResult {
  const cycleEntities = ctx.entities(DOMAIN.BINARY_SENSOR, DOMAIN.SENSOR);
  const consumableEntities = ctx.entities(DOMAIN.BINARY_SENSOR);
  return html`
    ${renderSectionIcon(ctx, SECTION)}

    <div class="sub-title">${ctx.getLabel('input-appliances')}</div>
    ${(appliances.cycles ?? []).map((cycle, i) => renderCycle(ctx, cycle, i, cycleEntities))}
    ${renderAddButton(ctx.getLabel('action-add-appliance'), () => addCycle(ctx))}

    <div class="sub-title">${ctx.getLabel('input-consumables')}</div>
    ${(appliances.consumables ?? []).map((consumable, i) => renderConsumable(ctx, consumable, i, consumableEntities))}
  `;
}

// ── Cycles ───────────────────────────────────────────────────────────────────

const isSensor = (entity: string): boolean =>
  entity.startsWith(`${DOMAIN.SENSOR}.`);

/** The cycle without its `running_states` key (a blank value leaves no `undefined` behind). */
function withoutRunningStates(cycle: BridgeCycleEntry): BridgeCycleEntry {
  const next = {...cycle};
  delete next.running_states;
  return next;
}

function renderCycle(
  ctx: AppliancesContext,
  cycle: BridgeCycleEntry,
  i: number,
  offered: HassEntity[]
): TemplateResult {
  const update = (patch: Partial<BridgeCycleEntry>): void =>
    updateCycle(ctx, i, patch);
  return renderEntry(
    ctx,
    html`
      ${entityField({
        label: ctx.getLabel('input-entity-id'),
        required: true,
        value: cycle.entity,
        items: offered,
        change: (entity) => update({entity}),
      })}
      <div class="field-row">
        ${textField({
          label: ctx.getLabel('input-name'),
          value: cycle.name,
          change: (name) => update({name}),
        })}
        ${iconField({
          label: ctx.getLabel('input-icon'),
          required: true,
          value: cycle.icon,
          change: (icon) => update({icon}),
        })}
      </div>
      ${
        typeof cycle.entity === 'string' && isSensor(cycle.entity)
          ? renderRunningStates(ctx, cycle, i)
          : nothing
      }
    `,
    () => {
      ctx.typedStates.clear();
      ctx.edit((c) => removeEntry(c, 'appliances', 'cycles', i));
    }
  );
}

function addCycle(ctx: AppliancesContext): void {
  ctx.typedStates.clear();
  ctx.edit((c) =>
    addEntry(c, 'appliances', 'cycles', {
      entity: '',
      name: '',
      icon: 'mdi:washing-machine',
    })
  );
}

/** Only a sensor has running states: a cycle given another entity loses its own. */
function updateCycle(
  ctx: AppliancesContext,
  i: number,
  patch: Partial<BridgeCycleEntry>
): void {
  const leavesSensor = patch.entity !== undefined && !isSensor(patch.entity);
  if (leavesSensor) ctx.typedStates.delete(i);
  ctx.edit((c) =>
    changeEntry(c, 'appliances', 'cycles', i, (cycle) => ({
      ...(leavesSensor ? withoutRunningStates(cycle) : cycle),
      ...patch,
    }))
  );
}

// ── Running states ───────────────────────────────────────────────────────────

function renderRunningStates(
  ctx: AppliancesContext,
  cycle: BridgeCycleEntry,
  i: number
): TemplateResult {
  return textField({
    label: ctx.getLabel('input-running-states'),
    value: ctx.typedStates.get(i) ?? storedStates(cycle.running_states),
    change: (typed) => updateRunningStates(ctx, i, typed),
    leave: () => {
      if (ctx.typedStates.delete(i)) ctx.refresh();
    },
  });
}

/** The states a config holds, as one text; one written by hand may hold a text already. */
function storedStates(stored: unknown): string {
  if (Array.isArray(stored)) return stored.join(', ');
  return typeof stored === 'string' ? stored : '';
}

function updateRunningStates(
  ctx: AppliancesContext,
  i: number,
  typed: string
): void {
  ctx.typedStates.set(i, typed);
  const states = typed
    .split(',')
    .map((state) => state.trim())
    .filter((state) => state !== '');
  ctx.edit((c) =>
    changeEntry(c, 'appliances', 'cycles', i, (cycle) => ({
      ...withoutRunningStates(cycle),
      ...(states.length ? {running_states: states} : {}),
    }))
  );
}

// ── Consumables ──────────────────────────────────────────────────────────────

function renderConsumable(
  ctx: EditorContext,
  consumable: BridgeConsumableEntry,
  i: number,
  offered: HassEntity[]
): TemplateResult {
  const update = (patch: Partial<BridgeConsumableEntry>): void =>
    ctx.edit((c) => patchEntry(c, 'appliances', 'consumables', i, patch));
  return renderEntry(
    ctx,
    html`
      ${entityField({
        label: ctx.getLabel('input-binary-sensor-entity'),
        required: true,
        value: consumable.entity,
        items: offered,
        change: (entity) => update({entity}),
      })}
      <div class="field-row">
        ${textField({
          label: ctx.getLabel('input-name'),
          value: consumable.name,
          change: (name) => update({name}),
        })}
        ${choiceField({
          label: ctx.getLabel('input-ok-when'),
          value: consumable.ok_when,
          items: ['off', 'on'],
          change: (ok_when) => update({ok_when}),
        })}
      </div>
    `,
    () => ctx.edit((c) => removeEntry(c, 'appliances', 'consumables', i))
  );
}
