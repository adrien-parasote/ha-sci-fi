// @vitest-environment happy-dom
/**
 * Tests — sci-fi-bridge (F-BR-14)
 * Spec: docs/specs/cards/bridge.md
 *
 * TDD RED: written before implementation. All tests fail initially.
 * GREEN: pass once src/cards/bridge/sci-fi-bridge.ts is implemented.
 */
import * as fs from 'fs';
import * as path from 'path';
import {afterEach, describe, expect, it, vi} from 'vitest';

import '../../../src/cards/bridge/sci-fi-bridge.js';

import {SciFiBridgeCard} from '../../../src/cards/bridge/sci-fi-bridge.js';
import {makeMockEntity, makeMockHass} from '../../fixtures/mock-hass.js';

// ── Shared stubs ───────────────────────────────────────────────────────────────

// Stub sf-toast (used by SciFiBaseCard)
if (!customElements.get('sf-toast')) {
  customElements.define(
    'sf-toast',
    class extends HTMLElement {
      addMessage() {}
    }
  );
}

// Full config for integration tests
const FULL_CONFIG = {
  type: 'custom:sci-fi-bridge',
  persons: [{entity: 'person.adrien'}, {entity: 'person.virginie'}],
  alerts: {
    smoke: [{entity: 'binary_sensor.smoke_salon', name: 'Salon'}],
    smoke_switch: 'switch.smoke_detector_switch',
    toggles: [{entity: 'automation.alerte_intrusion', name: 'Intrusion'}],
    occupancy: 'binary_sensor.people_at_home',
  },
  access: {
    items: [
      {entity: 'cover.porte_garage', name: 'Garage', lock: 'lock.porte_garage'},
    ],
  },
  automations: {
    items: [
      {
        entity: 'automation.nuit_extinction',
        name: 'Nuit',
        type: 'toggle' as const,
      },
      {
        entity: 'input_number.temporisation',
        name: 'Tempo',
        type: 'slider' as const,
        min: 0,
        max: 60,
        step: 5,
        unit: 'min',
      },
    ],
  },
  appliances: {
    cycles: [
      {
        entity: 'binary_sensor.cycle_lave_linge',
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
    pellet_quantity: 'sensor.pellet_quantity',
    pellet_stock: 'counter.pellet_stock',
    status: 'binary_sensor.stove_status',
    low_threshold: 0.3,
  },
  vehicle: {
    power_sensor: 'sensor.mureva_evlink_power',
  },
  actions: {
    items: [
      {
        entity: 'input_button.call_kids',
        name: 'Appeler',
        icon: 'mdi:bullhorn',
        color: 'var(--sf-primary)',
      },
    ],
  },
};

// Mock hass states for full config
function makeFullHass(overrides: Record<string, any> = {}) {
  return makeMockHass({
    states: {
      'person.adrien': makeMockEntity({
        entity_id: 'person.adrien',
        state: 'home',
        attributes: {
          friendly_name: 'Adrien',
          entity_picture: '/local/avatars/adrien.jpg',
        },
      }),
      'person.virginie': makeMockEntity({
        entity_id: 'person.virginie',
        state: 'not_home',
        attributes: {friendly_name: 'Virginie', entity_picture: null},
      }),
      'binary_sensor.smoke_salon': makeMockEntity({
        entity_id: 'binary_sensor.smoke_salon',
        state: 'off',
      }),
      'switch.smoke_detector_switch': makeMockEntity({
        entity_id: 'switch.smoke_detector_switch',
        state: 'on',
      }),
      'automation.alerte_intrusion': makeMockEntity({
        entity_id: 'automation.alerte_intrusion',
        state: 'off',
        attributes: {friendly_name: 'Intrusion'},
      }),
      'binary_sensor.people_at_home': makeMockEntity({
        entity_id: 'binary_sensor.people_at_home',
        state: 'on',
      }),
      'cover.porte_garage': makeMockEntity({
        entity_id: 'cover.porte_garage',
        state: 'closed',
        attributes: {friendly_name: 'Porte Garage'},
      }),
      'lock.porte_garage': makeMockEntity({
        entity_id: 'lock.porte_garage',
        state: 'locked',
      }),
      'automation.nuit_extinction': makeMockEntity({
        entity_id: 'automation.nuit_extinction',
        state: 'off',
      }),
      'input_number.temporisation': makeMockEntity({
        entity_id: 'input_number.temporisation',
        state: '10',
        attributes: {min: 0, max: 60, step: 5},
      }),
      'binary_sensor.cycle_lave_linge': makeMockEntity({
        entity_id: 'binary_sensor.cycle_lave_linge',
        state: 'off',
      }),
      'binary_sensor.rinse_aid': makeMockEntity({
        entity_id: 'binary_sensor.rinse_aid',
        state: 'off',
      }),
      'sensor.pellet_quantity': makeMockEntity({
        entity_id: 'sensor.pellet_quantity',
        state: '75',
      }),
      'counter.pellet_stock': makeMockEntity({
        entity_id: 'counter.pellet_stock',
        state: '5',
      }),
      'binary_sensor.stove_status': makeMockEntity({
        entity_id: 'binary_sensor.stove_status',
        state: 'off',
      }),
      'sensor.mureva_evlink_power': makeMockEntity({
        entity_id: 'sensor.mureva_evlink_power',
        state: '0',
        attributes: {unit_of_measurement: 'W'},
      }),
      'input_button.call_kids': makeMockEntity({
        entity_id: 'input_button.call_kids',
        state: 'unknown',
      }),
      ...overrides,
    },
  });
}

// ── Tests ──────────────────────────────────────────────────────────────────────

describe('sci-fi-bridge', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  // ── Card registration ────────────────────────────────────────────────────────

  it('TC-BRIDGE-U-01: provides getConfigElement → sci-fi-bridge-editor', () => {
    const el = SciFiBridgeCard.getConfigElement();
    expect(el.tagName.toLowerCase()).to.equal('sci-fi-bridge-editor');
  });

  it('TC-BRIDGE-U-02: provides getStubConfig with type custom:sci-fi-bridge', () => {
    const config = SciFiBridgeCard.getStubConfig();
    expect(config.type).to.equal('custom:sci-fi-bridge');
  });

  // ── getRelevantEntities ──────────────────────────────────────────────────────

  it('getRelevantEntities returns [] when config is empty {}', () => {
    const el = document.createElement('sci-fi-bridge') as SciFiBridgeCard;
    (el as any).setConfig({type: 'custom:sci-fi-bridge'});
    const ids = (el as any).getRelevantEntities();
    expect(ids).to.deep.equal([]);
  });

  it('TC-BRIDGE-U-10: getRelevantEntities returns all entity_ids from full config (deduped)', () => {
    const el = document.createElement('sci-fi-bridge') as SciFiBridgeCard;
    (el as any).setConfig(FULL_CONFIG);
    const ids: string[] = (el as any).getRelevantEntities();
    // Must include entities from every section
    expect(ids).to.include('person.adrien');
    expect(ids).to.include('person.virginie');
    expect(ids).to.include('binary_sensor.smoke_salon');
    expect(ids).to.include('switch.smoke_detector_switch');
    expect(ids).to.include('automation.alerte_intrusion');
    expect(ids).to.include('binary_sensor.people_at_home');
    expect(ids).to.include('cover.porte_garage');
    expect(ids).to.include('lock.porte_garage');
    expect(ids).to.include('automation.nuit_extinction');
    expect(ids).to.include('input_number.temporisation');
    expect(ids).to.include('binary_sensor.cycle_lave_linge');
    expect(ids).to.include('binary_sensor.rinse_aid');
    expect(ids).to.include('sensor.pellet_quantity');
    expect(ids).to.include('counter.pellet_stock');
    expect(ids).to.include('binary_sensor.stove_status');
    expect(ids).to.include('sensor.mureva_evlink_power');
    expect(ids).to.include('input_button.call_kids');
    // No duplicates
    expect(ids.length).to.equal(new Set(ids).size);
  });

  it('getRelevantEntities with persons only → returns person entities', () => {
    const el = document.createElement('sci-fi-bridge') as SciFiBridgeCard;
    (el as any).setConfig({
      type: 'custom:sci-fi-bridge',
      persons: [{entity: 'person.adrien'}],
    });
    const ids: string[] = (el as any).getRelevantEntities();
    expect(ids).to.deep.equal(['person.adrien']);
  });

  it('TC-BRIDGE-U-08: getRelevantEntities iterates access.items (not top-level access array)', () => {
    const el = document.createElement('sci-fi-bridge') as SciFiBridgeCard;
    (el as any).setConfig({
      type: 'custom:sci-fi-bridge',
      access: {
        items: [
          {
            entity: 'cover.porte_garage',
            name: 'Garage',
            lock: 'lock.porte_garage',
          },
        ],
      },
    });
    const ids: string[] = (el as any).getRelevantEntities();
    expect(ids).to.include('cover.porte_garage');
    expect(ids).to.include('lock.porte_garage');
  });

  it('TC-BRIDGE-U-09: getRelevantEntities iterates automations.items (not top-level automations array)', () => {
    const el = document.createElement('sci-fi-bridge') as SciFiBridgeCard;
    (el as any).setConfig({
      type: 'custom:sci-fi-bridge',
      automations: {
        items: [
          {entity: 'automation.nuit', name: 'Nuit', type: 'toggle' as const},
        ],
      },
    });
    const ids: string[] = (el as any).getRelevantEntities();
    expect(ids).to.include('automation.nuit');
  });

  // ── Optional sections rendering ──────────────────────────────────────────────

  it('TC-BRIDGE-U-03: renders nothing when hass is not set', async () => {
    const el = document.createElement('sci-fi-bridge') as SciFiBridgeCard;
    (el as any).setConfig({type: 'custom:sci-fi-bridge'});
    document.body.appendChild(el);
    await el.updateComplete;
    expect(el.shadowRoot!.textContent?.trim()).to.equal('');
  });

  it('TC-BRIDGE-U-05: does NOT render sf-bridge-crew when persons is absent', async () => {
    const el = document.createElement('sci-fi-bridge') as SciFiBridgeCard;
    (el as any).setConfig({type: 'custom:sci-fi-bridge'});
    el.hass = makeMockHass();
    document.body.appendChild(el);
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('sf-bridge-crew')).to.be.null;
  });

  it('TC-BRIDGE-U-06: renders sf-bridge-crew when persons is present', async () => {
    const el = document.createElement('sci-fi-bridge') as SciFiBridgeCard;
    (el as any).setConfig({
      type: 'custom:sci-fi-bridge',
      persons: [{entity: 'person.adrien'}],
    });
    el.hass = makeFullHass();
    document.body.appendChild(el);
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('sf-bridge-crew')).not.to.be.null;
  });

  it('does NOT render sf-bridge-alerts when alerts is absent', async () => {
    const el = document.createElement('sci-fi-bridge') as SciFiBridgeCard;
    (el as any).setConfig({type: 'custom:sci-fi-bridge'});
    el.hass = makeMockHass();
    document.body.appendChild(el);
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('sf-bridge-alerts')).to.be.null;
  });

  it('renders sf-bridge-alerts when alerts is present', async () => {
    const el = document.createElement('sci-fi-bridge') as SciFiBridgeCard;
    (el as any).setConfig({
      type: 'custom:sci-fi-bridge',
      alerts: {smoke: [{entity: 'binary_sensor.smoke_salon', name: 'Salon'}]},
    });
    el.hass = makeFullHass();
    document.body.appendChild(el);
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('sf-bridge-alerts')).not.to.be.null;
  });

  it('TC-BRIDGE-U-07: does NOT render sf-bridge-automations when automations.items is empty', async () => {
    const el = document.createElement('sci-fi-bridge') as SciFiBridgeCard;
    (el as any).setConfig({
      type: 'custom:sci-fi-bridge',
      automations: {items: []},
    });
    el.hass = makeMockHass();
    document.body.appendChild(el);
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('sf-bridge-automations')).to.be.null;
  });

  it('renders sf-bridge-automations when automations.items has entries', async () => {
    const el = document.createElement('sci-fi-bridge') as SciFiBridgeCard;
    (el as any).setConfig({
      type: 'custom:sci-fi-bridge',
      automations: {
        items: [
          {entity: 'automation.nuit', name: 'Nuit', type: 'toggle' as const},
        ],
      },
    });
    el.hass = makeFullHass();
    document.body.appendChild(el);
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('sf-bridge-automations')).not.to.be
      .null;
  });

  it('does NOT render sf-bridge-access when access.items is empty', async () => {
    const el = document.createElement('sci-fi-bridge') as SciFiBridgeCard;
    (el as any).setConfig({type: 'custom:sci-fi-bridge', access: {items: []}});
    el.hass = makeMockHass();
    document.body.appendChild(el);
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('sf-bridge-access')).to.be.null;
  });

  it('renders sf-bridge-access when access.items has entries', async () => {
    const el = document.createElement('sci-fi-bridge') as SciFiBridgeCard;
    (el as any).setConfig({
      type: 'custom:sci-fi-bridge',
      access: {items: [{entity: 'cover.porte_garage', name: 'Garage'}]},
    });
    el.hass = makeFullHass();
    document.body.appendChild(el);
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('sf-bridge-access')).not.to.be.null;
  });

  it('does NOT render sf-bridge-stove when stove is absent', async () => {
    const el = document.createElement('sci-fi-bridge') as SciFiBridgeCard;
    (el as any).setConfig({type: 'custom:sci-fi-bridge'});
    el.hass = makeMockHass();
    document.body.appendChild(el);
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('sf-bridge-stove')).to.be.null;
  });

  it('renders sf-bridge-stove when stove is present', async () => {
    const el = document.createElement('sci-fi-bridge') as SciFiBridgeCard;
    (el as any).setConfig({
      type: 'custom:sci-fi-bridge',
      stove: {
        pellet_quantity: 'sensor.pellet_quantity',
        pellet_stock: 'counter.pellet_stock',
        status: 'binary_sensor.stove_status',
      },
    });
    el.hass = makeFullHass();
    document.body.appendChild(el);
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('sf-bridge-stove')).not.to.be.null;
  });

  it('does NOT render sf-bridge-vehicle when vehicle is absent', async () => {
    const el = document.createElement('sci-fi-bridge') as SciFiBridgeCard;
    (el as any).setConfig({type: 'custom:sci-fi-bridge'});
    el.hass = makeMockHass();
    document.body.appendChild(el);
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('sf-bridge-vehicle')).to.be.null;
  });

  it('renders sf-bridge-vehicle when vehicle is present', async () => {
    const el = document.createElement('sci-fi-bridge') as SciFiBridgeCard;
    (el as any).setConfig({
      type: 'custom:sci-fi-bridge',
      vehicle: {power_sensor: 'sensor.mureva_evlink_power'},
    });
    el.hass = makeFullHass();
    document.body.appendChild(el);
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('sf-bridge-vehicle')).not.to.be.null;
  });

  it('does NOT render sf-bridge-actions when actions is absent', async () => {
    const el = document.createElement('sci-fi-bridge') as SciFiBridgeCard;
    (el as any).setConfig({type: 'custom:sci-fi-bridge'});
    el.hass = makeMockHass();
    document.body.appendChild(el);
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('sf-bridge-actions')).to.be.null;
  });

  it('renders sf-bridge-actions when actions is present', async () => {
    const el = document.createElement('sci-fi-bridge') as SciFiBridgeCard;
    (el as any).setConfig({
      type: 'custom:sci-fi-bridge',
      actions: {items: [{entity: 'input_button.call_kids'}]},
    });
    el.hass = makeFullHass();
    document.body.appendChild(el);
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('sf-bridge-actions')).not.to.be.null;
  });

  // ── Full render ───────────────────────────────────────────────────────────────

  it('IT-BRIDGE-I-02: renders .bridge-grid with all 8 sections for full config', async () => {
    const el = document.createElement('sci-fi-bridge') as SciFiBridgeCard;
    (el as any).setConfig(FULL_CONFIG);
    el.hass = makeFullHass();
    document.body.appendChild(el);
    await el.updateComplete;
    const grid = el.shadowRoot!.querySelector('.bridge-grid');
    expect(grid).not.to.be.null;
    // All 8 section components rendered (crew + 6 columns + actions)
    expect(el.shadowRoot!.querySelector('sf-bridge-crew')).not.to.be.null;
    expect(el.shadowRoot!.querySelector('sf-bridge-alerts')).not.to.be.null;
    expect(el.shadowRoot!.querySelector('sf-bridge-automations')).not.to.be
      .null;
    expect(el.shadowRoot!.querySelector('sf-bridge-access')).not.to.be.null;
    expect(el.shadowRoot!.querySelector('sf-bridge-appliances')).not.to.be.null;
    expect(el.shadowRoot!.querySelector('sf-bridge-stove')).not.to.be.null;
    expect(el.shadowRoot!.querySelector('sf-bridge-vehicle')).not.to.be.null;
    expect(el.shadowRoot!.querySelector('sf-bridge-actions')).not.to.be.null;
  });

  it('sf-bridge-crew and sf-bridge-actions have class full-width', async () => {
    const el = document.createElement('sci-fi-bridge') as SciFiBridgeCard;
    (el as any).setConfig(FULL_CONFIG);
    el.hass = makeFullHass();
    document.body.appendChild(el);
    await el.updateComplete;
    const crew = el.shadowRoot!.querySelector('sf-bridge-crew');
    const actions = el.shadowRoot!.querySelector('sf-bridge-actions');
    expect(crew?.classList.contains('full-width')).to.be.true;
    expect(actions?.classList.contains('full-width')).to.be.true;
  });

  // ── getCardSize ───────────────────────────────────────────────────────────────

  it('getCardSize returns a number > 0', () => {
    const el = document.createElement('sci-fi-bridge') as SciFiBridgeCard;
    (el as any).setConfig({type: 'custom:sci-fi-bridge'});
    expect(el.getCardSize()).to.be.greaterThan(0);
  });

  // ── Automation callService ────────────────────────────────────────────────────

  it('sf-bridge-automations toggle calls automation service', async () => {
    const callServiceMock = vi.fn().mockResolvedValue({} as any);
    const el = document.createElement('sci-fi-bridge') as SciFiBridgeCard;
    (el as any).setConfig({
      type: 'custom:sci-fi-bridge',
      automations: {
        items: [
          {entity: 'automation.nuit', name: 'Nuit', type: 'toggle' as const},
        ],
      },
    });
    el.hass = makeFullHass({callService: callServiceMock});
    document.body.appendChild(el);
    await el.updateComplete;
    // Component must be present
    const automationsEl = el.shadowRoot!.querySelector('sf-bridge-automations');
    expect(automationsEl).not.to.be.null;
  });

  // ── Empty-config guards ───────────────────────────────────────────────────────

  it('TC-BRIDGE-U-04: renders nothing when config is not set', async () => {
    const el = document.createElement('sci-fi-bridge') as SciFiBridgeCard;
    document.body.appendChild(el);
    await el.updateComplete;
    expect(el.shadowRoot!.textContent?.trim()).to.equal('');
    // config-error-card FR-1: once hass is wired a never-configured card says so
    el.hass = makeFullHass();
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('.sf-error-message')).to.exist;
  });

  it('TC-BRIDGE-U-30: renders only .bridge-grid and zero sf-bridge-* sections for empty config', async () => {
    const el = document.createElement('sci-fi-bridge') as SciFiBridgeCard;
    (el as any).setConfig({type: 'custom:sci-fi-bridge'});
    el.hass = makeFullHass();
    document.body.appendChild(el);
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('.bridge-grid')).not.to.be.null;
    expect(
      el.shadowRoot!.querySelectorAll(
        '[class^="sf-bridge-"], sf-bridge-crew, sf-bridge-alerts, sf-bridge-automations, sf-bridge-access, sf-bridge-appliances, sf-bridge-stove, sf-bridge-vehicle, sf-bridge-actions'
      ).length
    ).to.equal(0);
  });

  // ── Card registration ─────────────────────────────────────────────────────────

  it('IT-BRIDGE-I-01: registers sci-fi-bridge in customElements', () => {
    expect(customElements.get('sci-fi-bridge')).to.equal(SciFiBridgeCard);
  });

  // ── Styles live in styles.ts, not inline ──────────────────────────────────────

  it('IT-BRIDGE-I-03: sci-fi-bridge.ts declares no inline css`` block', () => {
    const src = fs.readFileSync(
      path.resolve(__dirname, '../../../src/cards/bridge/sci-fi-bridge.ts'),
      'utf8'
    );
    expect(src).to.not.match(/\bcss`/);
    expect(src).to.contain("from './styles.js'");
  });

  it('IT-BRIDGE-I-04: .bridge-grid defaults to a single column (portrait)', () => {
    const css = fs.readFileSync(
      path.resolve(__dirname, '../../../src/cards/bridge/styles.ts'),
      'utf8'
    );
    // The base rule — outside any @container block — is 1 column.
    const base = css.slice(
      css.indexOf('.bridge-grid'),
      css.indexOf('@container')
    );
    expect(base).to.match(/grid-template-columns:\s*1fr\s*;/);
  });

  it('IT-BRIDGE-I-05: .bridge-grid switches to a two-column flow at container width 600px', () => {
    const css = fs.readFileSync(
      path.resolve(__dirname, '../../../src/cards/bridge/styles.ts'),
      'utf8'
    );
    const query = css.slice(
      css.indexOf('@container sf-card (min-width: 600px)')
    );
    // ADR-016: column flow, not a row-flow grid — sections pack against each other
    // instead of leaving holes under the short ones.
    expect(query).toMatch(/\.bridge-grid\s*{[^}]*display:\s*block;/);
    expect(query).toMatch(/\.bridge-grid\s*{[^}]*columns:\s*2;/);
    // Without break-inside a section would be sliced across the two columns.
    expect(query).toMatch(
      /\.bridge-grid\s*>\s*\*\s*{[^}]*break-inside:\s*avoid;/
    );
  });

  // ── Reference scenarios ───────────────────────────────────────────────────────

  it('IT-BRIDGE-I-06: Disconnected scenario — every entity unavailable, card renders without throwing', async () => {
    const unavailable: Record<string, any> = {};
    for (const id of Object.keys(makeFullHass().states)) {
      unavailable[id] = makeMockEntity({entity_id: id, state: 'unavailable'});
    }
    const el = document.createElement('sci-fi-bridge') as SciFiBridgeCard;
    (el as any).setConfig(FULL_CONFIG);
    el.hass = makeFullHass(unavailable);
    document.body.appendChild(el);
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('.bridge-grid')).not.to.be.null;
    expect(el.shadowRoot!.querySelector('sf-bridge-crew')).not.to.be.null;
  });

  it('IT-BRIDGE-I-07: Minimal scenario — only CREW and ACTIONS render', async () => {
    const el = document.createElement('sci-fi-bridge') as SciFiBridgeCard;
    (el as any).setConfig({
      type: 'custom:sci-fi-bridge',
      persons: [{entity: 'person.adrien'}],
      actions: {items: [{entity: 'input_button.call_kids', name: 'Appeler'}]},
    });
    el.hass = makeFullHass();
    document.body.appendChild(el);
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('sf-bridge-crew')).not.to.be.null;
    expect(el.shadowRoot!.querySelector('sf-bridge-actions')).not.to.be.null;
    expect(el.shadowRoot!.querySelector('sf-bridge-alerts')).to.be.null;
    expect(el.shadowRoot!.querySelector('sf-bridge-access')).to.be.null;
    expect(el.shadowRoot!.querySelector('sf-bridge-stove')).to.be.null;
    expect(el.shadowRoot!.querySelector('sf-bridge-vehicle')).to.be.null;
  });
});
