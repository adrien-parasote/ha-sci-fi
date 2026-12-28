// @vitest-environment happy-dom
/**
 * Tests — sci-fi-bridge-editor
 * Spec: docs/specs/cards/bridge.md §Editor
 *
 * Covers: setConfig, render, Persons, Alerts, Access, Automations,
 *         Appliances, Sections enable/disable, Actions.
 * Target: ≥ 80% lines on sci-fi-bridge-editor.ts
 */
// ── Imports ────────────────────────────────────────────────────────────────────
import {afterEach, describe, expect, it} from 'vitest';

import '../../../src/cards/bridge/sci-fi-bridge-editor.js';

import {makeMockEntity, makeMockHass} from '../../fixtures/mock-hass.js';

// ── Stubs for unknown custom elements (must appear before component import) ────

const STUB_ELEMENTS = [
  'sf-editor-dropdown-icon',
  'sf-editor-accordion',
  'sf-editor-input',
  'sf-editor-dropdown',
  'sf-editor-dropdown-entity',
  'sf-icon',
  'sf-button',
];
for (const tag of STUB_ELEMENTS) {
  if (!customElements.get(tag)) {
    customElements.define(tag, class extends HTMLElement {});
  }
}

// ── Helpers ────────────────────────────────────────────────────────────────────

function makeEditorEl(): any {
  const el = document.createElement('sci-fi-bridge-editor') as any;
  return el;
}

function makeEditorHass() {
  return makeMockHass({
    states: {
      'person.adrien': makeMockEntity({
        entity_id: 'person.adrien',
        state: 'home',
        attributes: {friendly_name: 'Adrien'},
      }),
      'person.virginie': makeMockEntity({
        entity_id: 'person.virginie',
        state: 'not_home',
        attributes: {friendly_name: 'Virginie'},
      }),
      'binary_sensor.smoke_salon': makeMockEntity({
        entity_id: 'binary_sensor.smoke_salon',
        state: 'off',
      }),
      'binary_sensor.people_at_home': makeMockEntity({
        entity_id: 'binary_sensor.people_at_home',
        state: 'on',
      }),
      'switch.sirene': makeMockEntity({
        entity_id: 'switch.sirene',
        state: 'off',
      }),
      'cover.porte_garage': makeMockEntity({
        entity_id: 'cover.porte_garage',
        state: 'closed',
      }),
      'lock.porte_garage': makeMockEntity({
        entity_id: 'lock.porte_garage',
        state: 'locked',
      }),
      'automation.nuit': makeMockEntity({
        entity_id: 'automation.nuit',
        state: 'off',
      }),
      'input_number.tempo': makeMockEntity({
        entity_id: 'input_number.tempo',
        state: '10',
      }),
      'binary_sensor.lave_linge': makeMockEntity({
        entity_id: 'binary_sensor.lave_linge',
        state: 'off',
      }),
      'binary_sensor.rinse_aid': makeMockEntity({
        entity_id: 'binary_sensor.rinse_aid',
        state: 'off',
      }),
      'sensor.pellet': makeMockEntity({
        entity_id: 'sensor.pellet',
        state: '75',
      }),
      'counter.stock': makeMockEntity({entity_id: 'counter.stock', state: '5'}),
      'input_button.call_kids': makeMockEntity({
        entity_id: 'input_button.call_kids',
        state: 'unknown',
      }),
    },
  });
}

/** Mount el in body, wait for Lit update, return the fired config. */
async function mountAndListen(
  el: any,
  action: (el: any) => void
): Promise<any> {
  document.body.appendChild(el);
  await el.updateComplete;

  let received: any = null;
  el.addEventListener('config-changed', (e: Event) => {
    received = (e as CustomEvent).detail.config;
  });

  action(el);

  return received;
}

/** The accordion of a section, found by the label key of its title. */
function sectionOf(el: any, titleKey: string): HTMLElement {
  const found = Array.from<HTMLElement>(
    el.shadowRoot.querySelectorAll('sf-editor-accordion')
  ).find((a) => a.getAttribute('title') === el.getLabel(titleKey));
  expect(found, `no section ${titleKey}`).not.to.be.undefined;
  return found!;
}

/** Presses the button of a section that shows this label. */
function press(el: any, titleKey: string, labelKey: string): void {
  const button = Array.from(
    sectionOf(el, titleKey).querySelectorAll('button')
  ).find((b) => b.textContent!.includes(el.getLabel(labelKey)));
  expect(button, `no button ${labelKey} in ${titleKey}`).not.to.be.undefined;
  button!.click();
}

/** Presses the toggle beside a person, found by its rank in the crew. */
function pressPerson(el: any, index: number): void {
  const crew = sectionOf(el, 'section-title-crew');
  const toggle = crew.querySelectorAll('sf-button')[index]!;
  toggle.dispatchEvent(new CustomEvent('button-click'));
}

/** Gives a value to the first field of a section that carries this label. */
function fill(el: any, titleKey: string, labelKey: string, value: string) {
  const field = Array.from(
    sectionOf(el, titleKey).querySelectorAll<any>(
      'sf-editor-input, sf-editor-dropdown, sf-editor-dropdown-entity, sf-editor-dropdown-icon'
    )
  ).find((f) => f.label === el.getLabel(labelKey));
  expect(field, `no field ${labelKey} in ${titleKey}`).not.to.be.undefined;
  field.dispatchEvent(new CustomEvent('input-update', {detail: {value}}));
}

// ── Tests ──────────────────────────────────────────────────────────────────────

describe('sci-fi-bridge-editor', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  // ── 1. setConfig + render de base ────────────────────────────────────────────

  describe('setConfig + render', () => {
    it('setConfig stores the config', () => {
      const el = makeEditorEl();
      el.setConfig({type: 'custom:sci-fi-bridge'});
      expect(el.config).to.deep.equal({type: 'custom:sci-fi-bridge'});
    });

    it('renders with empty config (no crash)', async () => {
      const el = makeEditorEl();
      el.setConfig({type: 'custom:sci-fi-bridge'});
      el.hass = makeEditorHass();
      document.body.appendChild(el);
      await el.updateComplete;
      expect(el.shadowRoot).not.to.be.null;
    });

    it('renders with full config (no crash)', async () => {
      const el = makeEditorEl();
      el.setConfig({
        type: 'custom:sci-fi-bridge',
        persons: [{entity: 'person.adrien'}],
        alerts: {
          smoke: [{entity: 'binary_sensor.smoke_salon', name: 'Salon'}],
          toggles: [{entity: 'automation.nuit', name: 'Nuit'}],
          occupancy: 'binary_sensor.people_at_home',
        },
        access: {items: [{entity: 'cover.porte_garage', name: 'Garage'}]},
        automations: {
          items: [
            {entity: 'automation.nuit', name: 'Nuit', type: 'toggle' as const},
          ],
        },
        appliances: {
          cycles: [
            {
              entity: 'binary_sensor.lave_linge',
              name: 'Lave-linge',
              icon: 'mdi:washing-machine',
            },
          ],
          consumables: [
            {
              entity: 'binary_sensor.rinse_aid',
              name: 'Liquide',
              ok_when: 'off' as const,
            },
          ],
        },
        stove: {
          pellet_quantity: 'sensor.pellet',
          pellet_stock: 'counter.stock',
          status: 'binary_sensor.smoke_salon',
        },
        vehicle: {power_sensor: 'sensor.pellet'},
        actions: {items: [{entity: 'input_button.call_kids'}]},
      });
      el.hass = makeEditorHass();
      document.body.appendChild(el);
      await el.updateComplete;
      expect(el.shadowRoot).not.to.be.null;
    });
  });

  // ── 2. Persons (crew) ────────────────────────────────────────────────────────

  describe('Persons', () => {
    it('turning a person on adds it and dispatches config-changed', async () => {
      const el = makeEditorEl();
      el.setConfig({type: 'custom:sci-fi-bridge', persons: []});
      el.hass = makeEditorHass();

      const received = await mountAndListen(el, (e) => {
        pressPerson(e, 0);
      });

      expect(received).not.to.be.null;
      expect(received.persons).to.deep.equal([{entity: 'person.adrien'}]);
    });

    it('turning a person on, then off, removes the person', async () => {
      const el = makeEditorEl();
      el.setConfig({type: 'custom:sci-fi-bridge', persons: []});
      el.hass = makeEditorHass();
      document.body.appendChild(el);
      await el.updateComplete;

      const received: any[] = [];
      el.addEventListener('config-changed', (e: Event) => {
        received.push((e as CustomEvent).detail.config);
      });

      pressPerson(el, 0);
      await el.updateComplete;
      pressPerson(el, 0);

      // Last dispatched config should have no person.adrien
      const last = received[received.length - 1];
      expect(last.persons.some((p: any) => p.entity === 'person.adrien')).to.be
        .false;
    });
  });

  // ── 3. Alerts ────────────────────────────────────────────────────────────────

  describe('Alerts', () => {
    it('adding a smoke sensor dispatches config with smoke.length + 1', async () => {
      const el = makeEditorEl();
      el.setConfig({type: 'custom:sci-fi-bridge', alerts: {smoke: []}});
      el.hass = makeEditorHass();

      const received = await mountAndListen(el, (e) =>
        press(e, 'section-title-alerts', 'action-add-smoke')
      );

      expect(received).not.to.be.null;
      expect(received.alerts.smoke).to.have.length(1);
    });

    it('removing a smoke sensor dispatches config without item at index 0', async () => {
      const el = makeEditorEl();
      el.setConfig({
        type: 'custom:sci-fi-bridge',
        alerts: {smoke: [{entity: 'binary_sensor.smoke_salon', name: 'Salon'}]},
      });
      el.hass = makeEditorHass();

      const received = await mountAndListen(el, (e) =>
        press(e, 'section-title-alerts', 'action-remove')
      );

      expect(received).not.to.be.null;
      // smoke becomes undefined when empty (or absent key)
      expect(
        received.alerts.smoke === undefined ||
          received.alerts.smoke?.length === 0
      ).to.be.true;
    });

    it('choosing a smoke sensor dispatches config with smoke[0].entity updated', async () => {
      const el = makeEditorEl();
      el.setConfig({
        type: 'custom:sci-fi-bridge',
        alerts: {smoke: [{entity: 'binary_sensor.smoke_salon', name: 'Salon'}]},
      });
      el.hass = makeEditorHass();

      const received = await mountAndListen(el, (e) =>
        fill(
          e,
          'section-title-alerts',
          'input-binary-sensor-entity',
          'binary_sensor.new'
        )
      );

      expect(received.alerts.smoke[0].entity).to.equal('binary_sensor.new');
    });

    it('adding an alert toggle dispatches config with toggles.length + 1', async () => {
      const el = makeEditorEl();
      el.setConfig({type: 'custom:sci-fi-bridge', alerts: {toggles: []}});
      el.hass = makeEditorHass();

      const received = await mountAndListen(el, (e) =>
        press(e, 'section-title-alerts', 'action-add-toggle')
      );

      expect(received.alerts.toggles).to.have.length(1);
    });

    it('removing an alert toggle dispatches config without toggle at index 0', async () => {
      const el = makeEditorEl();
      el.setConfig({
        type: 'custom:sci-fi-bridge',
        alerts: {toggles: [{entity: 'automation.nuit', name: 'Nuit'}]},
      });
      el.hass = makeEditorHass();

      const received = await mountAndListen(el, (e) =>
        press(e, 'section-title-alerts', 'action-remove')
      );

      expect(
        received.alerts.toggles === undefined ||
          received.alerts.toggles?.length === 0
      ).to.be.true;
    });

    it('choosing an alert toggle dispatches config with toggle[0].entity updated', async () => {
      const el = makeEditorEl();
      el.setConfig({
        type: 'custom:sci-fi-bridge',
        alerts: {toggles: [{entity: 'automation.nuit', name: 'Nuit'}]},
      });
      el.hass = makeEditorHass();

      const received = await mountAndListen(el, (e) =>
        fill(e, 'section-title-alerts', 'input-entity-id', 'auto.new')
      );

      expect(received.alerts.toggles[0].entity).to.equal('auto.new');
    });

    it('IT-BRIDGE-I-08: choosing an occupancy sensor dispatches config with alerts.occupancy set', async () => {
      const el = makeEditorEl();
      el.setConfig({type: 'custom:sci-fi-bridge', alerts: {}});
      el.hass = makeEditorHass();

      const received = await mountAndListen(el, (e) =>
        fill(
          e,
          'section-title-alerts',
          'input-occupancy-entity',
          'binary_sensor.x'
        )
      );

      expect(received.alerts.occupancy).to.equal('binary_sensor.x');
    });
  });

  // ── 4. Access ────────────────────────────────────────────────────────────────

  describe('Access', () => {
    it('adding a door dispatches config with access.items.length + 1', async () => {
      const el = makeEditorEl();
      el.setConfig({type: 'custom:sci-fi-bridge', access: {items: []}});
      el.hass = makeEditorHass();

      const received = await mountAndListen(el, (e) =>
        press(e, 'section-title-access', 'section-title-access')
      );

      expect(received.access.items).to.have.length(1);
    });

    it('removing a door dispatches config without item at index 0', async () => {
      const el = makeEditorEl();
      el.setConfig({
        type: 'custom:sci-fi-bridge',
        access: {items: [{entity: 'cover.porte_garage', name: 'Garage'}]},
      });
      el.hass = makeEditorHass();

      const received = await mountAndListen(el, (e) =>
        press(e, 'section-title-access', 'action-remove')
      );

      expect(received.access.items).to.have.length(0);
    });

    it('choosing a door dispatches config with item[0].entity updated', async () => {
      const el = makeEditorEl();
      el.setConfig({
        type: 'custom:sci-fi-bridge',
        access: {items: [{entity: 'cover.porte_garage', name: 'Garage'}]},
      });
      el.hass = makeEditorHass();

      const received = await mountAndListen(el, (e) =>
        fill(e, 'section-title-access', 'input-cover-entity', 'cover.new')
      );

      expect(received.access.items[0].entity).to.equal('cover.new');
    });
  });

  // ── 5. Automations ───────────────────────────────────────────────────────────

  describe('Automations', () => {
    it('adding an automation dispatches config with automations.items.length + 1', async () => {
      const el = makeEditorEl();
      el.setConfig({type: 'custom:sci-fi-bridge', automations: {items: []}});
      el.hass = makeEditorHass();

      const received = await mountAndListen(el, (e) =>
        press(e, 'section-title-automations', 'section-title-automations')
      );

      expect(received.automations.items).to.have.length(1);
    });

    it('removing an automation dispatches config without item at index 0', async () => {
      const el = makeEditorEl();
      el.setConfig({
        type: 'custom:sci-fi-bridge',
        automations: {
          items: [
            {entity: 'automation.nuit', name: 'Nuit', type: 'toggle' as const},
          ],
        },
      });
      el.hass = makeEditorHass();

      const received = await mountAndListen(el, (e) =>
        press(e, 'section-title-automations', 'action-remove')
      );

      expect(received.automations.items).to.have.length(0);
    });

    it('choosing an automation dispatches config with item[0].entity updated', async () => {
      const el = makeEditorEl();
      el.setConfig({
        type: 'custom:sci-fi-bridge',
        automations: {
          items: [
            {entity: 'automation.nuit', name: 'Nuit', type: 'toggle' as const},
          ],
        },
      });
      el.hass = makeEditorHass();

      const received = await mountAndListen(el, (e) =>
        fill(e, 'section-title-automations', 'input-entity-id', 'auto.new')
      );

      expect(received.automations.items[0].entity).to.equal('auto.new');
    });
  });

  // ── 6. Appliances ────────────────────────────────────────────────────────────

  describe('Appliances', () => {
    it('adding a cycle dispatches config with appliances.cycles.length + 1', async () => {
      const el = makeEditorEl();
      el.setConfig({type: 'custom:sci-fi-bridge', appliances: {cycles: []}});
      el.hass = makeEditorHass();

      const received = await mountAndListen(el, (e) =>
        press(e, 'section-title-appliances', 'action-add-appliance')
      );

      expect(received.appliances.cycles).to.have.length(1);
    });

    it('removing a cycle dispatches config without cycle at index 0', async () => {
      const el = makeEditorEl();
      el.setConfig({
        type: 'custom:sci-fi-bridge',
        appliances: {
          cycles: [
            {
              entity: 'binary_sensor.lave_linge',
              name: 'Lave-linge',
              icon: 'mdi:washing-machine',
            },
          ],
        },
      });
      el.hass = makeEditorHass();

      const received = await mountAndListen(el, (e) =>
        press(e, 'section-title-appliances', 'action-remove')
      );

      expect(received.appliances.cycles).to.have.length(0);
    });

    it('adding a consumable dispatches config with appliances.consumables.length + 1', async () => {
      const el = makeEditorEl();
      el.setConfig({
        type: 'custom:sci-fi-bridge',
        appliances: {cycles: [], consumables: []},
      });
      el.hass = makeEditorHass();

      const received = await mountAndListen(el, (e) =>
        press(e, 'section-title-appliances', 'action-add-consumable')
      );

      expect(received.appliances.consumables).to.have.length(1);
    });

    it('removing a consumable dispatches config without consumable at index 0', async () => {
      const el = makeEditorEl();
      el.setConfig({
        type: 'custom:sci-fi-bridge',
        appliances: {
          cycles: [],
          consumables: [
            {
              entity: 'binary_sensor.rinse_aid',
              name: 'Liquide',
              ok_when: 'off' as const,
            },
          ],
        },
      });
      el.hass = makeEditorHass();

      const received = await mountAndListen(el, (e) =>
        press(e, 'section-title-appliances', 'action-remove')
      );

      // consumables becomes undefined when empty
      expect(
        received.appliances.consumables === undefined ||
          received.appliances.consumables?.length === 0
      ).to.be.true;
    });
  });

  // ── 7. Sections enable / disable ─────────────────────────────────────────────

  describe('Section enable/disable', () => {
    it('enabling alerts dispatches config with alerts initialized', async () => {
      const el = makeEditorEl();
      el.setConfig({type: 'custom:sci-fi-bridge'});
      el.hass = makeEditorHass();

      const received = await mountAndListen(el, (e) =>
        press(e, 'section-title-alerts', 'action-enable-section')
      );

      expect(received.alerts).not.to.be.undefined;
    });

    it('disabling alerts dispatches config with alerts === undefined', async () => {
      const el = makeEditorEl();
      el.setConfig({type: 'custom:sci-fi-bridge', alerts: {smoke: []}});
      el.hass = makeEditorHass();

      const received = await mountAndListen(el, (e) =>
        press(e, 'section-title-alerts', 'action-disable')
      );

      expect(received.alerts).to.be.undefined;
    });

    it('enabling stove dispatches config with stove initialized', async () => {
      const el = makeEditorEl();
      el.setConfig({type: 'custom:sci-fi-bridge'});
      el.hass = makeEditorHass();

      const received = await mountAndListen(el, (e) =>
        press(e, 'section-title-stove', 'action-enable-section')
      );

      expect(received.stove).not.to.be.undefined;
      expect(received.stove.pellet_quantity).to.equal('');
    });

    it('enabling persons dispatches config with persons = []', async () => {
      const el = makeEditorEl();
      el.setConfig({type: 'custom:sci-fi-bridge'});
      el.hass = makeEditorHass();

      const received = await mountAndListen(el, (e) =>
        press(e, 'section-title-crew', 'action-enable-section')
      );

      expect(received.persons).to.deep.equal([]);
    });

    it('disabling persons dispatches config without persons key', async () => {
      const el = makeEditorEl();
      el.setConfig({type: 'custom:sci-fi-bridge', persons: []});
      el.hass = makeEditorHass();

      const received = await mountAndListen(el, (e) =>
        press(e, 'section-title-crew', 'action-disable')
      );

      expect(received.persons).to.be.undefined;
    });

    it('enabling access dispatches config with access.items = []', async () => {
      const el = makeEditorEl();
      el.setConfig({type: 'custom:sci-fi-bridge'});
      el.hass = makeEditorHass();

      const received = await mountAndListen(el, (e) =>
        press(e, 'section-title-access', 'action-enable-section')
      );

      expect(received.access).to.deep.equal({items: []});
    });

    it('disabling access dispatches config without access key', async () => {
      const el = makeEditorEl();
      el.setConfig({type: 'custom:sci-fi-bridge', access: {items: []}});
      el.hass = makeEditorHass();

      const received = await mountAndListen(el, (e) =>
        press(e, 'section-title-access', 'action-disable')
      );

      expect(received.access).to.be.undefined;
    });
  });

  // ── 8. Actions ───────────────────────────────────────────────────────────────

  describe('Actions', () => {
    it('adding an action dispatches config with actions.items.length + 1', async () => {
      const el = makeEditorEl();
      el.setConfig({type: 'custom:sci-fi-bridge', actions: {items: []}});
      el.hass = makeEditorHass();

      const received = await mountAndListen(el, (e) =>
        press(e, 'section-title-actions', 'section-title-action')
      );

      expect(received.actions.items).to.have.length(1);
    });

    it('removing an action dispatches config without action at index 0', async () => {
      const el = makeEditorEl();
      el.setConfig({
        type: 'custom:sci-fi-bridge',
        actions: {items: [{entity: 'input_button.call_kids'}]},
      });
      el.hass = makeEditorHass();

      const received = await mountAndListen(el, (e) =>
        press(e, 'section-title-actions', 'action-remove')
      );

      expect(received.actions.items).to.have.length(0);
    });

    it('choosing an action dispatches config with item[0].entity updated', async () => {
      const el = makeEditorEl();
      el.setConfig({
        type: 'custom:sci-fi-bridge',
        actions: {items: [{entity: 'input_button.call_kids'}]},
      });
      el.hass = makeEditorHass();

      const received = await mountAndListen(el, (e) =>
        fill(e, 'section-title-actions', 'input-action-entity', 'script.new')
      );

      expect(received.actions.items[0].entity).to.equal('script.new');
    });

    it('enabling actions dispatches config with actions initialized', async () => {
      const el = makeEditorEl();
      el.setConfig({type: 'custom:sci-fi-bridge'});
      el.hass = makeEditorHass();

      const received = await mountAndListen(el, (e) =>
        press(e, 'section-title-actions', 'action-enable-section')
      );

      expect(received.actions).to.deep.equal({items: []});
    });

    it('disabling actions dispatches config without actions key', async () => {
      const el = makeEditorEl();
      el.setConfig({type: 'custom:sci-fi-bridge', actions: {items: []}});
      el.hass = makeEditorHass();

      const received = await mountAndListen(el, (e) =>
        press(e, 'section-title-actions', 'action-disable')
      );

      expect(received.actions).to.be.undefined;
    });
  });

  // ── 9. Stove ─────────────────────────────────────────────────────────────────

  describe('Stove', () => {
    it('enabling stove dispatches config with stove section initialized', async () => {
      const el = makeEditorEl();
      el.setConfig({type: 'custom:sci-fi-bridge'});
      el.hass = makeEditorHass();

      const received = await mountAndListen(el, (e) =>
        press(e, 'section-title-stove', 'action-enable-section')
      );

      expect(received.stove).not.to.be.undefined;
      expect(received.stove.pellet_quantity).to.equal('');
    });

    it('disabling stove dispatches config without stove key', async () => {
      const el = makeEditorEl();
      el.setConfig({
        type: 'custom:sci-fi-bridge',
        stove: {
          pellet_quantity: 'sensor.pellet',
          pellet_stock: 'counter.stock',
          status: 'binary_sensor.smoke_salon',
        },
      });
      el.hass = makeEditorHass();

      const received = await mountAndListen(el, (e) =>
        press(e, 'section-title-stove', 'action-disable')
      );

      expect(received.stove).to.be.undefined;
    });

    it('renders stove section when stove is in config', async () => {
      const el = makeEditorEl();
      el.setConfig({
        type: 'custom:sci-fi-bridge',
        stove: {
          pellet_quantity: 'sensor.pellet',
          pellet_stock: 'counter.stock',
          status: 'binary_sensor.smoke_salon',
        },
      });
      el.hass = makeEditorHass();
      document.body.appendChild(el);
      await el.updateComplete;
      expect(el.shadowRoot).not.to.be.null;
    });

    // ── O1 (bead ha-sci-fi-jq5) — le champ status n'est PAS contraint au domaine
    //    binary_sensor : sur l'intégration core fumis c'est un sensor enum, et
    //    l'éditeur visuel est la seule voie sanctionnée.
    //    Spec: docs/specs/cards/bridge.md § sf-bridge-stove / isOn

    const CORE_STATUS = 'sensor.clou_detailed_stove_status';
    const HACS_STATUS = 'binary_sensor.clou_stove_status';

    function stoveHass() {
      return makeMockHass({
        states: {
          ...makeEditorHass().states,
          [CORE_STATUS]: makeMockEntity({
            entity_id: CORE_STATUS,
            state: 'combustion',
          }),
          [HACS_STATUS]: makeMockEntity({entity_id: HACS_STATUS, state: 'off'}),
        },
      });
    }

    /** The stove status dropdown, found by the value bound to it (label-agnostic). */
    async function mountStatusDropdown(status: string): Promise<any> {
      const el = makeEditorEl();
      el.setConfig({
        type: 'custom:sci-fi-bridge',
        stove: {
          pellet_quantity: 'sensor.pellet',
          pellet_stock: 'counter.stock',
          status,
        },
      });
      el.hass = stoveHass();
      document.body.appendChild(el);
      await el.updateComplete;
      const dropdown = Array.from(
        el.shadowRoot.querySelectorAll('sf-editor-dropdown-entity')
      ).find((d: any) => d.value === status);
      expect(dropdown, `no status dropdown bound to ${status}`).not.to.be
        .undefined;
      return dropdown;
    }

    it('test_O1_status_dropdown_offers_core_sensor_enum', async () => {
      const dropdown = await mountStatusDropdown(CORE_STATUS);
      const ids = (dropdown.items as any[]).map((e) => e.entity_id);

      expect(ids).to.include(CORE_STATUS);
    });

    it('test_O1_status_dropdown_still_offers_hacs_binary_sensor', async () => {
      const dropdown = await mountStatusDropdown(HACS_STATUS);
      const ids = (dropdown.items as any[]).map((e) => e.entity_id);

      expect(ids).to.include(HACS_STATUS);
    });

    it('test_O1_status_dropdown_excludes_unrelated_domains', async () => {
      const dropdown = await mountStatusDropdown(CORE_STATUS);
      const ids = (dropdown.items as any[]).map((e) => e.entity_id);

      expect(ids).not.to.include('counter.stock');
      expect(ids).not.to.include('person.adrien');
    });

    it('test_O1_status_label_no_longer_says_on_off', async () => {
      const dropdown = await mountStatusDropdown(CORE_STATUS);

      // Les deux valeurs du tableau des labels de la spec (EN, FR) : le test
      // ne présume pas la locale sous laquelle la suite démarre.
      expect(dropdown.label).to.not.match(/ON\/OFF/i);
      expect(['Stove status sensor', 'Capteur de statut du poêle']).to.include(
        dropdown.label
      );
    });
  });

  // ── 10. Vehicle ───────────────────────────────────────────────────────────────

  describe('Vehicle', () => {
    it('enabling vehicle dispatches config with vehicle section initialized', async () => {
      const el = makeEditorEl();
      el.setConfig({type: 'custom:sci-fi-bridge'});
      el.hass = makeEditorHass();

      const received = await mountAndListen(el, (e) =>
        press(e, 'section-title-vehicle', 'action-enable-section')
      );

      expect(received.vehicle).not.to.be.undefined;
      expect(received.vehicle.power_sensor).to.equal('');
    });

    it('disabling vehicle dispatches config without vehicle key', async () => {
      const el = makeEditorEl();
      el.setConfig({
        type: 'custom:sci-fi-bridge',
        vehicle: {power_sensor: 'sensor.pellet'},
      });
      el.hass = makeEditorHass();

      const received = await mountAndListen(el, (e) =>
        press(e, 'section-title-vehicle', 'action-disable')
      );

      expect(received.vehicle).to.be.undefined;
    });

    it('renders vehicle section when vehicle is in config', async () => {
      const el = makeEditorEl();
      el.setConfig({
        type: 'custom:sci-fi-bridge',
        vehicle: {power_sensor: 'sensor.pellet'},
      });
      el.hass = makeEditorHass();
      document.body.appendChild(el);
      await el.updateComplete;
      expect(el.shadowRoot).not.to.be.null;
    });
  });

  // ── 12. Appliances (additional) ───────────────────────────────────────────────

  describe('Appliances (additional)', () => {
    it('choosing a cycle sensor dispatches config with cycle[0] updated', async () => {
      const el = makeEditorEl();
      el.setConfig({
        type: 'custom:sci-fi-bridge',
        appliances: {
          cycles: [
            {
              entity: 'binary_sensor.lave_linge',
              name: 'Lave-linge',
              icon: 'mdi:washing-machine',
            },
          ],
        },
      });
      el.hass = makeEditorHass();

      const received = await mountAndListen(el, (e) =>
        fill(
          e,
          'section-title-appliances',
          'input-entity-id',
          'binary_sensor.new'
        )
      );

      expect(received.appliances.cycles[0].entity).to.equal(
        'binary_sensor.new'
      );
    });

    it('choosing a consumable sensor dispatches config with consumable[0] updated', async () => {
      const el = makeEditorEl();
      el.setConfig({
        type: 'custom:sci-fi-bridge',
        appliances: {
          cycles: [],
          consumables: [
            {
              entity: 'binary_sensor.rinse_aid',
              name: 'Liquide',
              ok_when: 'off' as const,
            },
          ],
        },
      });
      el.hass = makeEditorHass();

      const received = await mountAndListen(el, (e) =>
        fill(
          e,
          'section-title-appliances',
          'input-binary-sensor-entity',
          'binary_sensor.new_consumable'
        )
      );

      expect(received.appliances.consumables[0].entity).to.equal(
        'binary_sensor.new_consumable'
      );
    });

    it('enabling appliances dispatches config with appliances section', async () => {
      const el = makeEditorEl();
      el.setConfig({type: 'custom:sci-fi-bridge'});
      el.hass = makeEditorHass();

      const received = await mountAndListen(el, (e) =>
        press(e, 'section-title-appliances', 'action-enable-section')
      );

      expect(received.appliances).to.deep.equal({cycles: []});
    });

    it('disabling appliances dispatches config without appliances key', async () => {
      const el = makeEditorEl();
      el.setConfig({type: 'custom:sci-fi-bridge', appliances: {cycles: []}});
      el.hass = makeEditorHass();

      const received = await mountAndListen(el, (e) =>
        press(e, 'section-title-appliances', 'action-disable')
      );

      expect(received.appliances).to.be.undefined;
    });
  });

  // ── 13. Automations (additional) ─────────────────────────────────────────────

  describe('Automations (additional)', () => {
    it('enabling automations dispatches config with automations.items = []', async () => {
      const el = makeEditorEl();
      el.setConfig({type: 'custom:sci-fi-bridge'});
      el.hass = makeEditorHass();

      const received = await mountAndListen(el, (e) =>
        press(e, 'section-title-automations', 'action-enable-section')
      );

      expect(received.automations).to.deep.equal({items: []});
    });

    it('disabling automations dispatches config without automations key', async () => {
      const el = makeEditorEl();
      el.setConfig({type: 'custom:sci-fi-bridge', automations: {items: []}});
      el.hass = makeEditorHass();

      const received = await mountAndListen(el, (e) =>
        press(e, 'section-title-automations', 'action-disable')
      );

      expect(received.automations).to.be.undefined;
    });

    it('renders slider-specific fields when item type is slider', async () => {
      const el = makeEditorEl();
      el.setConfig({
        type: 'custom:sci-fi-bridge',
        automations: {
          items: [
            {
              entity: 'input_number.tempo',
              name: 'Tempo',
              type: 'slider' as const,
              min: 0,
              max: 60,
              step: 5,
              unit: 'min',
            },
          ],
        },
      });
      el.hass = makeEditorHass();
      document.body.appendChild(el);
      await el.updateComplete;
      // No crash = success; slider fields rendered inside editor accordion
      expect(el.shadowRoot).not.to.be.null;
    });
  });

  // ── O7. Stove icon default ───────────────────────────────────────────────────

  /**
   * O7 — the editor offered `mdi:fire` as the stove icon default while the
   * section renders `sci:stove` when the field is empty (sf-bridge-stove.ts:55):
   * opening the editor, touching nothing and closing it showed one icon in the
   * form and another on the card. The lot fix test-spec-divergence settled on
   * `sci:stove` (TC-BRIDGE-U-19).
   */
  describe('Stove icon default', () => {
    it('O7 — offers sci:stove as the stove icon default, like the section renders', async () => {
      const el = makeEditorEl();
      el.setConfig({
        type: 'custom:sci-fi-bridge',
        stove: {
          pellet_quantity: 'sensor.pellet',
          pellet_stock: 'counter.stock',
          status: 'binary_sensor.smoke_salon',
        },
      });
      el.hass = makeEditorHass();
      document.body.appendChild(el);
      await el.updateComplete;

      const accordion = el.shadowRoot.querySelector(
        'sf-editor-accordion[icon="sci:stove"]'
      );
      expect(accordion, 'the stove accordion carries the house icon').not.to.be
        .null;

      const picker = accordion.querySelector('sf-editor-dropdown-icon');
      expect(picker, 'the stove section has an icon picker').not.to.be.null;
      expect(picker.value).to.equal('sci:stove');
    });

    it('O7 — keeps a configured stove icon untouched', async () => {
      const el = makeEditorEl();
      el.setConfig({
        type: 'custom:sci-fi-bridge',
        stove: {
          pellet_quantity: 'sensor.pellet',
          pellet_stock: 'counter.stock',
          status: 'binary_sensor.smoke_salon',
          icon: 'mdi:fireplace',
        },
      });
      el.hass = makeEditorHass();
      document.body.appendChild(el);
      await el.updateComplete;

      const picker = el.shadowRoot
        .querySelector('sf-editor-accordion[icon="sci:stove"]')
        .querySelector('sf-editor-dropdown-icon');
      expect(picker.value).to.equal('mdi:fireplace');
    });
  });
});
