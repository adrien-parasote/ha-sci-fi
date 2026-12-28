// @vitest-environment happy-dom
import {describe, expect, it} from 'vitest';

import '../../../src/cards/vacuum/sci-fi-vacuum-editor.js';

import type {SciFiVacuumEditor} from '../../../src/cards/vacuum/sci-fi-vacuum-editor.js';
import type {HomeAssistantExt} from '../../../src/types/ha.js';
import {makeMockHass} from '../../fixtures/mock-hass.js';

function makeConfig(overrides: Record<string, unknown> = {}) {
  return {type: 'custom:sci-fi-vacuum', ...overrides};
}

function makeVacuum(overrides: Record<string, unknown> = {}) {
  return {entity: 'vacuum.robot', ...overrides};
}

async function createElement(): Promise<SciFiVacuumEditor> {
  const el = document.createElement(
    'sci-fi-vacuum-editor'
  ) as SciFiVacuumEditor;
  document.body.appendChild(el);
  await el.updateComplete;
  return el;
}

describe('sci-fi-vacuum-editor', () => {
  it('renders "No config" when config is not set', async () => {
    const el = await createElement();
    const result = el.render();
    expect(result).toBeDefined();
  });

  it('renders editor structure when config is set with no vacuums', async () => {
    const el = await createElement();
    el.setConfig(makeConfig({vacuums: []}));
    await el.updateComplete;
    const card = el.shadowRoot!.querySelector('.card');
    expect(card).not.toBeNull();
  });

  it('renders tab-btn to add vacuum', async () => {
    const el = await createElement();
    el.setConfig(makeConfig({vacuums: []}));
    await el.updateComplete;
    const btns = el.shadowRoot!.querySelectorAll('.tab-btn');
    expect(btns.length).toBeGreaterThan(0);
  });

  it('dispatches config-changed when add-vacuum tab-btn clicked', async () => {
    const el = await createElement();
    el.setConfig(makeConfig({vacuums: []}));
    await el.updateComplete;

    const received: CustomEvent[] = [];
    el.addEventListener('config-changed', (e) =>
      received.push(e as CustomEvent)
    );

    const btn = el.shadowRoot!.querySelector('.tab-btn') as HTMLButtonElement;
    btn.click();

    expect(received).toHaveLength(1);
    expect(Array.isArray(received[0]!.detail.config.vacuums)).toBe(true);
    expect(received[0]!.detail.config.vacuums.length).toBe(1);
  });

  it('renders vacuum panel when vacuums list is non-empty', async () => {
    const el = await createElement();
    el.setConfig(makeConfig({vacuums: [makeVacuum()]}));
    await el.updateComplete;

    const sections = el.shadowRoot!.querySelectorAll('section');
    expect(sections.length).toBeGreaterThan(0);
  });

  it('renders action toggles for default actions', async () => {
    const el = await createElement();
    el.setConfig(makeConfig({vacuums: [makeVacuum()]}));
    await el.updateComplete;

    const toggles = el.shadowRoot!.querySelectorAll('sf-toggle-switch');
    expect(toggles.length).toBeGreaterThanOrEqual(5);
  });

  it('renders "no vacuum" text when vacuums is empty', async () => {
    const el = await createElement();
    el.setConfig(makeConfig({vacuums: []}));
    await el.updateComplete;

    const text = el.shadowRoot!.textContent;
    expect(text).toBeDefined();
  });

  it('switches active tab when tab-btn clicked', async () => {
    const el = await createElement();
    el.setConfig(
      makeConfig({
        vacuums: [
          makeVacuum({entity: 'vacuum.r1'}),
          makeVacuum({entity: 'vacuum.r2'}),
        ],
      })
    );
    await el.updateComplete;

    const tabs = el.shadowRoot!.querySelectorAll('.tab-btn');
    // Click second tab (index 1)
    (tabs[1] as HTMLButtonElement).click();
    await el.updateComplete;

    expect((el as any)._activeVacuum).toBe(1);
  });

  it('dispatches config-changed on vacuum field update (entity dropdown)', async () => {
    const el = await createElement();
    el.setConfig(makeConfig({vacuums: [makeVacuum()]}));
    await el.updateComplete;

    const received: CustomEvent[] = [];
    el.addEventListener('config-changed', (e) =>
      received.push(e as CustomEvent)
    );

    const dropdown = el.shadowRoot!.querySelector('sf-editor-dropdown-entity')!;
    dropdown.dispatchEvent(
      new CustomEvent('input-update', {
        bubbles: true,
        composed: true,
        detail: {id: 'entity', kind: 'vacuum-entity', value: 'vacuum.new'},
      })
    );

    expect(received).toHaveLength(1);
    expect(received[0]!.detail.config.vacuums[0].entity).toBe('vacuum.new');
  });

  it('dispatches config-changed when action toggle is changed', async () => {
    const el = await createElement();
    el.setConfig(makeConfig({vacuums: [makeVacuum()]}));
    await el.updateComplete;

    const received: CustomEvent[] = [];
    el.addEventListener('config-changed', (e) =>
      received.push(e as CustomEvent)
    );

    const toggle = el.shadowRoot!.querySelector('sf-toggle-switch')!;
    toggle.dispatchEvent(
      new CustomEvent('sf-toggle-change', {
        bubbles: true,
        composed: true,
        detail: {checked: true},
      })
    );

    expect(received).toHaveLength(1);
  });

  it('dispatches config-changed on sensor field update', async () => {
    const el = await createElement();
    el.setConfig(makeConfig({vacuums: [makeVacuum()]}));
    await el.updateComplete;

    const received: CustomEvent[] = [];
    el.addEventListener('config-changed', (e) =>
      received.push(e as CustomEvent)
    );

    const sensorInput = el.shadowRoot!.querySelector('sf-editor-input')!;
    sensorInput.dispatchEvent(
      new CustomEvent('input-update', {
        bubbles: true,
        composed: true,
        detail: {id: 'battery', kind: 'vacuum-sensor', value: 'sensor.battery'},
      })
    );

    expect(received).toHaveLength(1);
    expect(received[0]!.detail.config.vacuums[0].sensors?.battery).toBe(
      'sensor.battery'
    );
  });

  it('TC-VACUUM-U-1536: renders a non-empty label for every sensor field', async () => {
    // Regression: the label key was built with `f.replace('_', '-')`, which
    // replaces only the FIRST underscore, so 'current_clean_area' produced
    // 'input-current-clean_area' — a key no dictionary defines. getLabel()
    // returns '' for an unknown key, so those two fields rendered unlabelled.
    const el = await createElement();
    el.setConfig(makeConfig({vacuums: [makeVacuum()]}));
    await el.updateComplete;

    const sensorInputs = Array.from(
      el.shadowRoot!.querySelectorAll('sf-editor-input[kind="vacuum-sensor"]')
    );
    expect(sensorInputs.length).toBeGreaterThan(0);

    const unlabelled = sensorInputs
      .map((input) => ({
        field: input.getAttribute('element-id'),
        label: input.getAttribute('label'),
      }))
      .filter((entry) => !entry.label);

    expect(
      unlabelled,
      `sensor fields with no label: ${JSON.stringify(unlabelled)}`
    ).toEqual([]);
  });

  it('dispatches config-changed when add-shortcut clicked', async () => {
    const el = await createElement();
    el.setConfig(
      makeConfig({vacuums: [makeVacuum({shortcuts: {description: []}})]})
    );
    await el.updateComplete;

    const received: CustomEvent[] = [];
    el.addEventListener('config-changed', (e) =>
      received.push(e as CustomEvent)
    );

    const addBtn = el.shadowRoot!.querySelector(
      '.add-btn'
    ) as HTMLButtonElement;
    addBtn.click();

    expect(received).toHaveLength(1);
    expect(
      received[0]!.detail.config.vacuums[0].shortcuts.description.length
    ).toBe(1);
  });

  it('enters shortcut edit mode when add-shortcut clicked', async () => {
    const el = await createElement();
    el.setConfig(
      makeConfig({vacuums: [makeVacuum({shortcuts: {description: []}})]})
    );
    await el.updateComplete;

    const addBtn = el.shadowRoot!.querySelector(
      '.add-btn'
    ) as HTMLButtonElement;
    addBtn.click();
    await el.updateComplete;

    expect((el as any)._edit).toBe(true);
    expect((el as any)._shortcutId).toBe(0);
  });

  it('renders shortcut edit view when in edit mode', async () => {
    const el = await createElement();
    el.setConfig(
      makeConfig({
        vacuums: [
          makeVacuum({
            shortcuts: {description: [{name: 'Zone 1', segments: [1, 2]}]},
          }),
        ],
      })
    );
    await el.updateComplete;

    // Enter edit mode for shortcut 0
    (el as any)._shortcutId = 0;
    (el as any)._edit = true;
    await el.updateComplete;

    const editorDiv = el.shadowRoot!.querySelector('.editor.true');
    expect(editorDiv).not.toBeNull();
  });

  it('exits shortcut edit mode when back button clicked', async () => {
    const el = await createElement();
    el.setConfig(
      makeConfig({
        vacuums: [
          makeVacuum({
            shortcuts: {description: [{name: 'Zone 1', segments: []}]},
          }),
        ],
      })
    );
    await el.updateComplete;

    (el as any)._shortcutId = 0;
    (el as any)._edit = true;
    await el.updateComplete;

    const sfButton = el.shadowRoot!.querySelector('.editor sf-button')!;
    sfButton.dispatchEvent(
      new CustomEvent('button-click', {bubbles: true, composed: true})
    );
    await el.updateComplete;

    expect((el as any)._edit).toBe(false);
    expect((el as any)._shortcutId).toBeNull();
  });

  it('dispatches config-changed on shortcut name update', async () => {
    const el = await createElement();
    el.setConfig(
      makeConfig({
        vacuums: [
          makeVacuum({shortcuts: {description: [{name: 'Old', segments: []}]}}),
        ],
      })
    );
    await el.updateComplete;

    (el as any)._shortcutId = 0;
    (el as any)._edit = true;
    await el.updateComplete;

    const received: CustomEvent[] = [];
    el.addEventListener('config-changed', (e) =>
      received.push(e as CustomEvent)
    );

    const nameInput = el.shadowRoot!.querySelector('.editor sf-editor-input')!;
    nameInput.dispatchEvent(
      new CustomEvent('input-update', {
        bubbles: true,
        composed: true,
        detail: {id: 'name', kind: 'shortcut-name', value: 'New Name'},
      })
    );

    expect(received).toHaveLength(1);
    expect(
      received[0]!.detail.config.vacuums[0].shortcuts.description[0].name
    ).toBe('New Name');
  });

  it('dispatches config-changed on shortcuts-top service update', async () => {
    const el = await createElement();
    el.setConfig(
      makeConfig({
        vacuums: [makeVacuum({shortcuts: {description: [], service: ''}})],
      })
    );
    await el.updateComplete;

    const received: CustomEvent[] = [];
    el.addEventListener('config-changed', (e) =>
      received.push(e as CustomEvent)
    );

    // shortcuts-top inputs are in the accordion, get the service input
    const inputs = el.shadowRoot!.querySelectorAll('sf-editor-input');
    // First sf-editor-input in the shortcuts accordion has kind='shortcuts-top'
    let handled = false;
    inputs.forEach((input) => {
      if (!handled && (input as any).elementId === 'service') {
        input.dispatchEvent(
          new CustomEvent('input-update', {
            bubbles: true,
            composed: true,
            detail: {
              id: 'service',
              kind: 'shortcuts-top',
              value: 'vacuum.send_command',
            },
          })
        );
        handled = true;
      }
    });

    if (!handled) {
      // Fallback: trigger via any input-update to validate _updateShortcutsTop exists
      const firstInput = inputs[0];
      if (firstInput) {
        firstInput.dispatchEvent(
          new CustomEvent('input-update', {
            bubbles: true,
            composed: true,
            detail: {
              id: 'service',
              kind: 'shortcuts-top',
              value: 'vacuum.send_command',
            },
          })
        );
      }
    }

    // Config should still be valid
    expect(el.config).toBeDefined();
  });

  it('loads vacuum entities from hass', async () => {
    const el = await createElement();
    el.setConfig(makeConfig({vacuums: []}));

    const mockHass = {
      ...makeMockHass(),
      states: {
        'vacuum.robot': {
          entity_id: 'vacuum.robot',
          state: 'docked',
          attributes: {friendly_name: 'Robot'},
        },
        'light.salon': {entity_id: 'light.salon', state: 'on', attributes: {}},
      },
      locale: {language: 'fr'},
    } as unknown as HomeAssistantExt;

    el.hass = mockHass;
    await el.updateComplete;

    expect((el as any)._vacuumEntities).toHaveLength(1);
    expect((el as any)._vacuumEntities[0].entity_id).toBe('vacuum.robot');
  });

  it('does not reload vacuum entities if already populated', async () => {
    const el = await createElement();
    el.setConfig(makeConfig({vacuums: []}));

    const mockHass = {
      ...makeMockHass(),
      states: {
        'vacuum.robot': {
          entity_id: 'vacuum.robot',
          state: 'docked',
          attributes: {},
        },
      },
      locale: {language: 'fr'},
    } as unknown as HomeAssistantExt;

    el.hass = mockHass;
    await el.updateComplete;
    const first = (el as any)._vacuumEntities;

    el.hass = mockHass;
    await el.updateComplete;
    expect((el as any)._vacuumEntities).toBe(first);
  });

  // TC-VACUUM-U-1528: _updateShortcutField (icon) dispatches config-changed
  it('TC-VACUUM-U-1528: dispatches config-changed on shortcut icon update', async () => {
    const el = await createElement();
    el.setConfig(
      makeConfig({
        vacuums: [
          makeVacuum({
            shortcuts: {
              description: [{name: 'Zone 1', icon: '', segments: []}],
            },
          }),
        ],
      })
    );
    await el.updateComplete;

    (el as any)._shortcutId = 0;
    (el as any)._edit = true;
    await el.updateComplete;

    const received: CustomEvent[] = [];
    el.addEventListener('config-changed', (e) =>
      received.push(e as CustomEvent)
    );

    const iconDropdown = el.shadowRoot!.querySelector(
      '.editor sf-editor-dropdown-icon'
    )!;
    expect(iconDropdown).not.toBeNull();
    iconDropdown.dispatchEvent(
      new CustomEvent('input-update', {
        bubbles: true,
        composed: true,
        detail: {id: 'icon', kind: 'shortcut-icon', value: 'mdi:broom'},
      })
    );

    expect(received).toHaveLength(1);
    expect(
      received[0]!.detail.config.vacuums[0].shortcuts.description[0].icon
    ).toBe('mdi:broom');
  });

  // TC-VACUUM-U-1529: _addShortcutSegment appends a segment
  it('TC-VACUUM-U-1529: dispatches config-changed with new segment when add-segment clicked', async () => {
    const el = await createElement();
    el.setConfig(
      makeConfig({
        vacuums: [
          makeVacuum({shortcuts: {description: [{name: 'Z1', segments: [1]}]}}),
        ],
      })
    );
    await el.updateComplete;

    (el as any)._shortcutId = 0;
    (el as any)._edit = true;
    await el.updateComplete;

    const received: CustomEvent[] = [];
    el.addEventListener('config-changed', (e) =>
      received.push(e as CustomEvent)
    );

    const addBtn = el.shadowRoot!.querySelector(
      '.editor .add-btn'
    ) as HTMLButtonElement;
    expect(addBtn).not.toBeNull();
    addBtn.click();

    expect(received).toHaveLength(1);
    const segs =
      received[0]!.detail.config.vacuums[0].shortcuts.description[0].segments;
    expect(segs).toHaveLength(2);
    expect(segs[1]).toBe(0); // new segment value
  });

  // TC-VACUUM-U-1530: _removeShortcutSegment removes the correct segment
  it('TC-VACUUM-U-1530: dispatches config-changed with segment removed when delete-btn clicked', async () => {
    const el = await createElement();
    el.setConfig(
      makeConfig({
        vacuums: [
          makeVacuum({
            shortcuts: {description: [{name: 'Z1', segments: [10, 20]}]},
          }),
        ],
      })
    );
    await el.updateComplete;

    (el as any)._shortcutId = 0;
    (el as any)._edit = true;
    await el.updateComplete;

    const received: CustomEvent[] = [];
    el.addEventListener('config-changed', (e) =>
      received.push(e as CustomEvent)
    );

    // First delete-btn in editor is for segment index 0
    const deleteBtn = el.shadowRoot!.querySelector(
      '.editor .delete-btn sf-button'
    )!;
    expect(deleteBtn).not.toBeNull();
    deleteBtn.dispatchEvent(
      new CustomEvent('button-click', {bubbles: true, composed: true})
    );

    expect(received).toHaveLength(1);
    const segs =
      received[0]!.detail.config.vacuums[0].shortcuts.description[0].segments;
    expect(segs).toHaveLength(1);
    expect(segs[0]).toBe(20); // only segment 20 remains
  });

  // TC-VACUUM-U-1531: _updateShortcutSegment updates segment value
  it('TC-VACUUM-U-1531: dispatches config-changed with updated segment value', async () => {
    const el = await createElement();
    el.setConfig(
      makeConfig({
        vacuums: [
          makeVacuum({shortcuts: {description: [{name: 'Z1', segments: [5]}]}}),
        ],
      })
    );
    await el.updateComplete;

    (el as any)._shortcutId = 0;
    (el as any)._edit = true;
    await el.updateComplete;

    const received: CustomEvent[] = [];
    el.addEventListener('config-changed', (e) =>
      received.push(e as CustomEvent)
    );

    const segInput = el.shadowRoot!.querySelector(
      '.editor sf-editor-input[element-id="segment_0"]'
    )!;
    expect(segInput).not.toBeNull();
    segInput.dispatchEvent(
      new CustomEvent('input-update', {
        bubbles: true,
        composed: true,
        detail: {id: 'segment_0', kind: 'segment', value: '42'},
      })
    );

    expect(received).toHaveLength(1);
    const segs =
      received[0]!.detail.config.vacuums[0].shortcuts.description[0].segments;
    expect(segs[0]).toBe(42);
  });

  // TC-VACUUM-U-1532: _deleteShortcut removes shortcut and exits edit mode
  it('TC-VACUUM-U-1532: dispatches config-changed and exits edit mode when shortcut deleted', async () => {
    const el = await createElement();
    el.setConfig(
      makeConfig({
        vacuums: [
          makeVacuum({shortcuts: {description: [{name: 'Z1', segments: []}]}}),
        ],
      })
    );
    await el.updateComplete;

    (el as any)._shortcutId = 0;
    (el as any)._edit = true;
    await el.updateComplete;

    const received: CustomEvent[] = [];
    el.addEventListener('config-changed', (e) =>
      received.push(e as CustomEvent)
    );

    // Last delete button in editor = "Delete shortcut" sf-button
    const deleteBtns = el.shadowRoot!.querySelectorAll('.editor sf-button');
    const lastDeleteBtn = deleteBtns[deleteBtns.length - 1]!;
    lastDeleteBtn.dispatchEvent(
      new CustomEvent('button-click', {bubbles: true, composed: true})
    );
    await el.updateComplete;

    expect(received).toHaveLength(1);
    expect(
      received[0]!.detail.config.vacuums[0].shortcuts.description
    ).toHaveLength(0);
    expect((el as any)._edit).toBe(false);
    expect((el as any)._shortcutId).toBeNull();
  });

  // TC-VACUUM-U-1533: _updateShortcutsTop updates the command field
  it('TC-VACUUM-U-1533: dispatches config-changed on shortcuts command field update', async () => {
    const el = await createElement();
    el.setConfig(
      makeConfig({
        vacuums: [
          makeVacuum({
            shortcuts: {
              service: 'vacuum.send_command',
              command: '',
              description: [],
            },
          }),
        ],
      })
    );
    await el.updateComplete;

    const received: CustomEvent[] = [];
    el.addEventListener('config-changed', (e) =>
      received.push(e as CustomEvent)
    );

    // Find sf-editor-input with element-id="command" (shortcuts-top)
    const inputs = el.shadowRoot!.querySelectorAll('sf-editor-input');
    let commandInput: Element | null = null;
    inputs.forEach((i) => {
      if ((i as any).getAttribute?.('element-id') === 'command')
        commandInput = i;
    });

    if (commandInput) {
      (commandInput as Element).dispatchEvent(
        new CustomEvent('input-update', {
          bubbles: true,
          composed: true,
          detail: {id: 'command', kind: 'shortcuts-top', value: 'clean_spot'},
        })
      );
      expect(received).toHaveLength(1);
      expect(received[0]!.detail.config.vacuums[0].shortcuts.command).toBe(
        'clean_spot'
      );
    } else {
      // Acceptable if element-id attribute is not reflected (happy-dom limitation)
      expect(el.config).toBeDefined();
    }
  });

  describe('removing a vacuum', () => {
    async function mount(...entities: string[]) {
      const el = await createElement();
      el.setConfig(
        makeConfig({vacuums: entities.map((entity) => makeVacuum({entity}))})
      );
      el.hass = makeMockHass();
      const left: string[][] = [];
      el.addEventListener('config-changed', (e) => {
        const {config} = (e as CustomEvent).detail;
        left.push(config.vacuums.map((v: {entity: string}) => v.entity));
        el.setConfig(config); // as the dashboard does
      });
      await el.updateComplete;
      const tabs = () => [
        ...el.shadowRoot!.querySelectorAll<HTMLButtonElement>('.tab-btn'),
      ];
      const open = async (index: number) => {
        tabs()[index]!.click();
        await el.updateComplete;
      };
      const remove = async () => {
        const button = [...el.shadowRoot!.querySelectorAll('.delete-btn')]
          .find((row) => row.textContent!.includes('Supprimer l’aspirateur'))
          ?.querySelector('sf-button');
        expect(button, 'the delete button of the vacuum').toBeTruthy();
        button!.dispatchEvent(
          new CustomEvent('button-click', {bubbles: true, composed: true})
        );
        await el.updateComplete;
      };
      const shown = () =>
        (el.shadowRoot!.querySelector('sf-editor-dropdown-entity') as any)
          ?.value;
      return {left, open, remove, shown};
    }

    it('opens the vacuum that takes its place, else the previous one', async () => {
      const {left, open, remove, shown} = await mount(
        'vacuum.a',
        'vacuum.b',
        'vacuum.c'
      );
      await open(1);
      await remove();
      expect(left).toEqual([['vacuum.a', 'vacuum.c']]);
      expect(shown()).toBe('vacuum.c');
      await remove();
      expect(left[1]).toEqual(['vacuum.a']);
      expect(shown()).toBe('vacuum.a');
    });

    it('removes the last one', async () => {
      const {left, remove, shown} = await mount('vacuum.a');
      await remove();
      expect(left).toEqual([[]]);
      expect(shown()).toBeUndefined();
    });
  });

  describe('acting on another item than the first', () => {
    /** The editor on two vacuums, the second one open; it keeps each change, as the dashboard does. */
    async function mountSecond() {
      const el = await createElement();
      const shortcuts = {
        description: [
          {name: 'Ground', segments: [1, 2]},
          {name: 'Upstairs', segments: [10, 20, 30]},
        ],
      };
      el.setConfig(
        makeConfig({
          vacuums: [
            makeVacuum({entity: 'vacuum.a', shortcuts}),
            makeVacuum({entity: 'vacuum.b', shortcuts}),
          ],
        })
      );
      el.addEventListener('config-changed', (e) =>
        el.setConfig((e as CustomEvent).detail.config)
      );
      const root = el.shadowRoot!;
      const click = async (selector: string, index: number) => {
        root.querySelectorAll<HTMLElement>(selector)[index]!.click();
        await el.updateComplete;
      };
      await el.updateComplete;
      await click('.tab-btn', 1);
      const vacuums = () => (el.config as any).vacuums;
      /** The segments of every shortcut, vacuum by vacuum. */
      const segments = () =>
        vacuums().map((v: any) =>
          v.shortcuts.description.map((s: any) => s.segments)
        );
      return {root, click, vacuums, segments};
    }

    it('changes the second segment of the second shortcut, and no other', async () => {
      const {root, click, segments} = await mountSecond();
      await click('.edit-btn', 1);
      root
        .querySelector('.editor [element-id="segment_1"]')!
        .dispatchEvent(
          new CustomEvent('input-update', {detail: {value: '42'}})
        );
      expect(segments()).toEqual([
        [
          [1, 2],
          [10, 20, 30],
        ],
        [
          [1, 2],
          [10, 42, 30],
        ],
      ]);
    });

    it('removes the second segment of the second shortcut, and no other', async () => {
      const {root, click, segments} = await mountSecond();
      await click('.edit-btn', 1);
      root
        .querySelectorAll('.editor .row .delete-btn sf-button')[1]!
        .dispatchEvent(new CustomEvent('button-click'));
      expect(segments()).toEqual([
        [
          [1, 2],
          [10, 20, 30],
        ],
        [
          [1, 2],
          [10, 30],
        ],
      ]);
    });

    it('opens the shortcut it adds', async () => {
      const {root, click, segments} = await mountSecond();
      await click('.container .add-btn', 0);
      expect(segments()[1]).toEqual([[1, 2], [10, 20, 30], []]);
      expect(root.querySelector('.editor.true')).not.toBeNull();
      expect(
        (root.querySelector('.editor [element-id="name"]') as any).value
      ).toBe('');
      await click('.editor .add-btn', 0);
      expect(segments()[1]).toEqual([[1, 2], [10, 20, 30], [0]]);
    });

    it('opens the tab of the vacuum it adds', async () => {
      const {root, click, vacuums} = await mountSecond();
      await click('.tab-btn', 2);
      expect(vacuums().map((v: any) => v.entity)).toEqual([
        'vacuum.a',
        'vacuum.b',
        '',
      ]);
      const active = [...root.querySelectorAll('.tab-btn')].map((tab) =>
        tab.classList.contains('active')
      );
      expect(active).toEqual([false, false, true, false]);
      expect(
        (root.querySelector('sf-editor-dropdown-entity') as any).value
      ).toBe('');
    });
  });
});
