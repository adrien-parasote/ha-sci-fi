/** The crew section of the bridge editor: every person of the house, shown on the card or not. */
import {type TemplateResult, html} from 'lit';

import {DOMAIN} from '../../../types/domains.js';
import type {HassEntity} from '../../../types/ha.js';
import type {SciFiBridgeConfig} from '../config.js';
import {
  type EditorContext,
  type EditorSection,
  renderSection,
} from './fields.js';

import '../../../components/buttons/sf-button.js';

/** The section also shows people the way every card editor does. */
export interface CrewContext extends EditorContext {
  renderPerson(person: {
    readonly friendlyName: string;
    readonly entityPicture: string | null;
  }): TemplateResult;
  toggleLabel(name: string, shown: boolean): string;
}

const SECTION: EditorSection<'persons'> = {
  key: 'persons',
  title: 'section-title-crew',
  icon: 'mdi:account-group',
  created: () => [],
};

export function renderCrewSection(ctx: CrewContext): TemplateResult {
  const persons = ctx.config.persons;
  return renderSection(
    ctx,
    SECTION,
    persons &&
      html`
        <div class="people">
          ${ctx.entities(DOMAIN.PERSON).map((person) =>
            renderCrewMember(
              ctx,
              person,
              persons.some((p) => p.entity === person.entity_id)
            )
          )}
        </div>
      `
  );
}

function renderCrewMember(
  ctx: CrewContext,
  person: HassEntity,
  active: boolean
): TemplateResult {
  const friendlyName = person.attributes.friendly_name ?? person.entity_id;
  const entityPicture = person.attributes.entity_picture ?? null;
  return html`
    <div class="people-row">
      ${ctx.renderPerson({friendlyName, entityPicture})}
      <sf-button
        icon="${active ? 'mdi:account-check' : 'mdi:account-off-outline'}"
        label="${ctx.toggleLabel(friendlyName, active)}"
        style="--btn-icon-color: ${active ? 'var(--secondary-light-color, rgb(102,156,210))' : 'rgba(224,232,255,0.25)'};"
        @button-click="${() => ctx.edit((c) => togglePerson(c, person.entity_id))}"
      ></sf-button>
    </div>
  `;
}

/** The config with the person added to the crew, or taken out of it. */
function togglePerson(
  config: SciFiBridgeConfig,
  entity: string
): SciFiBridgeConfig {
  const crew = config.persons ?? [];
  const others = crew.filter((p) => p.entity !== entity);
  const wasThere = others.length < crew.length;
  return {...config, persons: wasThere ? others : [...crew, {entity}]};
}
