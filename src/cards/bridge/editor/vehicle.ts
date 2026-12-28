/** The vehicle section of the bridge editor. */
import {type TemplateResult, html} from 'lit';

import {DOMAIN} from '../../../types/domains.js';
import {patchSection} from './config-edits.js';
import {
  type EditorContext,
  type EditorSection,
  entityField,
  renderSection,
  renderSectionIcon,
} from './fields.js';

const SECTION: EditorSection<'vehicle'> = {
  key: 'vehicle',
  title: 'section-title-vehicle',
  icon: 'sci:landspeeder',
  created: () => ({power_sensor: ''}),
};

export function renderVehicleSection(ctx: EditorContext): TemplateResult {
  const vehicle = ctx.config.vehicle;
  return renderSection(
    ctx,
    SECTION,
    vehicle &&
      html`
        ${renderSectionIcon(ctx, SECTION)}
        ${entityField({
          label: ctx.getLabel('input-power-sensor'),
          required: true,
          value: vehicle.power_sensor,
          items: ctx.entities(DOMAIN.SENSOR),
          change: (power_sensor) =>
            ctx.edit((c) => patchSection(c, 'vehicle', {power_sensor})),
        })}
      `
  );
}
