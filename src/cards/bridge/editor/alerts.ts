/** The alerts section of the bridge editor: smoke sensors, siren, alert toggles and occupancy. */
import {type TemplateResult, html} from 'lit';

import {DOMAIN} from '../../../types/domains.js';
import type {HassEntity} from '../../../types/ha.js';
import type {
  BridgeAlertsConfig,
  BridgeSmokeEntry,
  BridgeToggleEntry,
} from '../config.js';
import {
  addEntry,
  patchEntry,
  patchSection,
  removeEntry,
} from './config-edits.js';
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

const SECTION: EditorSection<'alerts'> = {
  key: 'alerts',
  title: 'section-title-alerts',
  icon: 'mdi:shield-alert',
  created: () => ({}),
};

export function renderAlertsSection(ctx: EditorContext): TemplateResult {
  const alerts = ctx.config.alerts;
  return renderSection(ctx, SECTION, alerts && renderAlertFields(ctx, alerts));
}

function renderAlertFields(
  ctx: EditorContext,
  alerts: BridgeAlertsConfig
): TemplateResult {
  const binarySensors = ctx.entities(DOMAIN.BINARY_SENSOR);
  const switches = ctx.entities(
    DOMAIN.SWITCH,
    DOMAIN.INPUT_BOOLEAN,
    DOMAIN.AUTOMATION
  );
  const update = (patch: Partial<BridgeAlertsConfig>): void =>
    ctx.edit((c) => patchSection(c, 'alerts', patch));
  return html`
    ${renderSectionIcon(ctx, SECTION)}

    <div class="sub-title">${ctx.getLabel('input-smoke-sensors')}</div>
    ${renderAlertList(ctx, 'smoke', alerts.smoke, {
      label: ctx.getLabel('input-binary-sensor-entity'),
      items: binarySensors,
    })}
    ${renderAddButton(ctx.getLabel('action-add-smoke'), () => addAlert(ctx, 'smoke'))}
    ${entityField({
      label: ctx.getLabel('input-siren-switch'),
      value: alerts.smoke_switch,
      items: switches,
      change: (entity) => update({smoke_switch: entity || undefined}),
    })}

    <div class="sub-title">${ctx.getLabel('input-alert-toggles')}</div>
    ${renderAlertList(ctx, 'toggles', alerts.toggles, {
      label: ctx.getLabel('input-entity-id'),
      items: switches,
    })}
    ${renderAddButton(ctx.getLabel('action-add-toggle'), () => addAlert(ctx, 'toggles'))}
    ${entityField({
      label: ctx.getLabel('input-occupancy-entity'),
      value: alerts.occupancy,
      items: binarySensors,
      change: (entity) => update({occupancy: entity || undefined}),
    })}
  `;
}

type AlertList = 'smoke' | 'toggles';
type AlertEntry = BridgeSmokeEntry | BridgeToggleEntry;

function addAlert(ctx: EditorContext, list: AlertList): void {
  ctx.edit((c) => addEntry(c, 'alerts', list, {entity: '', name: ''}));
}

/** The smoke sensors or the alert toggles: the same entries, each list with its own entities to choose from. */
function renderAlertList(
  ctx: EditorContext,
  list: AlertList,
  entries: AlertEntry[] | undefined,
  entity: {readonly label: string; readonly items: HassEntity[]}
): TemplateResult[] {
  return (entries ?? []).map((entry, i) => {
    const update = (patch: Partial<AlertEntry>): void =>
      ctx.edit((c) => patchEntry(c, 'alerts', list, i, patch));
    return renderEntry(
      ctx,
      html`
        ${entityField({
          ...entity,
          required: true,
          value: entry.entity,
          change: (chosen) => update({entity: chosen}),
        })}
        ${nameAndIconFields(ctx, entry, update)}
      `,
      () => ctx.edit((c) => removeEntry(c, 'alerts', list, i))
    );
  });
}
