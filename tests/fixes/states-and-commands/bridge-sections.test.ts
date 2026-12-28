// @vitest-environment happy-dom
import {afterEach, describe, expect, it, vi} from 'vitest';

import '../../../src/cards/bridge/sections/sf-bridge-alerts.js';
import '../../../src/cards/bridge/sections/sf-bridge-appliances.js';
import '../../../src/cards/bridge/sections/sf-bridge-automations.js';
import '../../../src/cards/bridge/sections/sf-bridge-stove.js';

import {makeMockHass} from '../../fixtures/mock-hass.js';
import {entity, mount} from './fixture.js';

const hassOf = (
  states: Record<string, string>,
  callService: any = vi.fn().mockResolvedValue({})
): any =>
  makeMockHass({
    states: Object.fromEntries(
      Object.entries(states).map(([id, s]) => [id, entity(id, s)])
    ),
    callService,
  } as any);

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

describe('bridge entities without a reading', () => {
  it.each(['unavailable', 'unknown'])(
    'o2 a %s smoke detector or occupancy sensor claims nothing',
    async (state) => {
      const el = await mount('sf-bridge-alerts', {
        config: {
          smoke: [{entity: 'binary_sensor.s', name: 'S'}],
          occupancy: 'binary_sensor.o',
        },
        hass: hassOf({'binary_sensor.s': state, 'binary_sensor.o': state}),
      });
      const chip = el.shadowRoot.querySelector('.smoke-chip');
      expect(chip.classList.contains('smoke-unknown')).toBe(true);
      expect(chip.classList.contains('smoke-ok')).toBe(false);
      expect(chip.querySelector('.smoke-state-placeholder').textContent).toBe(
        '--'
      );
      expect(chip.querySelector('sf-icon[icon="mdi:check-circle"]')).toBeNull();
      expect(
        el.shadowRoot.querySelector('.occupancy-pill').textContent.trim()
      ).toBe('--');
    }
  );

  it('o2 a readable smoke detector still reads ok or active', async () => {
    const chips = async (s: string) =>
      (
        await mount('sf-bridge-alerts', {
          config: {smoke: [{entity: 'binary_sensor.s', name: 'S'}]},
          hass: hassOf({'binary_sensor.s': s}),
        })
      ).shadowRoot.querySelector('.smoke-chip').className;
    expect(await chips('off')).toContain('smoke-ok');
    expect(await chips('on')).toContain('smoke-active');
  });

  it('o2 an unavailable appliance, consumable or stove status claims nothing', async () => {
    const appliances = await mount('sf-bridge-appliances', {
      config: {
        cycles: [
          {entity: 'binary_sensor.c', name: 'C', icon: 'mdi:washing-machine'},
        ],
        consumables: [{entity: 'binary_sensor.k', name: 'K', ok_when: 'off'}],
      },
      hass: hassOf({
        'binary_sensor.c': 'unavailable',
        'binary_sensor.k': 'unavailable',
      }),
    });
    expect(
      appliances.shadowRoot.querySelector('.cycle-status').textContent.trim()
    ).toBe('--');
    expect(
      appliances.shadowRoot.querySelector('.consumable-chip').className
    ).toContain('consumable-unknown');
    const stove = await mount('sf-bridge-stove', {
      config: {
        pellet_quantity: 'sensor.q',
        pellet_stock: 'sensor.p',
        status: 'sensor.st',
      },
      hass: hassOf({
        'sensor.q': '0.5',
        'sensor.p': '2',
        'sensor.st': 'unavailable',
      }),
    });
    expect(
      stove.shadowRoot.querySelector('.stove-status-chip').textContent.trim()
    ).toBe('--');
  });

  it('o2 toggles and slider of an unavailable entity call nothing', async () => {
    vi.useFakeTimers();
    const callService = vi.fn().mockResolvedValue({});
    const el = await mount('sf-bridge-automations', {
      config: {
        items: [
          {entity: 'switch.t', name: 'T', type: 'toggle'},
          {
            entity: 'input_number.n',
            name: 'N',
            type: 'slider',
            min: 5,
            max: 60,
          },
        ],
      },
      hass: hassOf(
        {'switch.t': 'unavailable', 'input_number.n': 'unavailable'},
        callService
      ),
    });
    const input = el.shadowRoot.querySelector('input');
    expect(el.shadowRoot.querySelector('.slider-value').textContent).toBe('--');
    expect(input.disabled).toBe(true);
    input.value = '30';
    input.dispatchEvent(new Event('input'));
    el.shadowRoot.querySelector('button.sf-toggle').click();
    await vi.advanceTimersByTimeAsync(400);
    expect(callService).not.toHaveBeenCalled();
  });
});

describe('siren toggle', () => {
  it.each([
    ['input_boolean.siren', 'on', 'input_boolean', 'turn_off'],
    ['automation.siren', 'off', 'automation', 'turn_on'],
    ['switch.siren', 'on', 'switch', 'turn_off'],
  ])('o3 %s (%s) calls %s.%s', async (id, state, domain, service) => {
    const callService = vi.fn().mockResolvedValue({});
    const el = await mount('sf-bridge-alerts', {
      config: {smoke_switch: id},
      hass: hassOf({[id]: state}, callService),
    });
    el.shadowRoot.querySelector('.siren-row button').click();
    expect(callService.mock.calls).toEqual([
      [domain, service, {entity_id: id}],
    ]);
  });
});

describe('automation slider', () => {
  const config = {
    items: [
      {entity: 'input_number.t', name: 'T', type: 'slider', min: 0, max: 100},
    ],
  };
  const shown = (el: any) =>
    el.shadowRoot.querySelector('.slider-value').textContent;
  const drag = async (el: any, value: string) => {
    const input = el.shadowRoot.querySelector('input');
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await el.updateComplete;
  };
  const report = async (el: any, value: string, callService?: any) => {
    el.hass = hassOf({'input_number.t': value}, callService);
    await el.updateComplete;
  };

  it('o5 follows Home Assistant again after a local change', async () => {
    vi.useFakeTimers();
    const el = await mount('sf-bridge-automations', {
      config,
      hass: hassOf({'input_number.t': '15'}),
    });
    await drag(el, '30');
    expect(shown(el)).toBe('30');
    await vi.advanceTimersByTimeAsync(300);
    await report(el, '30');
    await report(el, '10');
    expect(shown(el)).toBe('10');
    expect(el.shadowRoot.querySelector('input').value).toBe('10');
  });

  it('o5 keeps the value being dragged while a report arrives', async () => {
    vi.useFakeTimers();
    const el = await mount('sf-bridge-automations', {
      config,
      hass: hassOf({'input_number.t': '15'}),
    });
    await drag(el, '40');
    await report(el, '20');
    expect(shown(el)).toBe('40');
  });

  it('o5 returns to the entity value when the call fails', async () => {
    vi.useFakeTimers();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const failing = vi.fn().mockRejectedValue(new Error('refused'));
    const el = await mount('sf-bridge-automations', {
      config,
      hass: hassOf({'input_number.t': '15'}, failing),
    });
    await drag(el, '30');
    await vi.advanceTimersByTimeAsync(300);
    await el.updateComplete;
    expect(failing).toHaveBeenCalledOnce();
    expect(shown(el)).toBe('15');
  });

  it('o5 sends nothing when the entity becomes unavailable before the value leaves', async () => {
    vi.useFakeTimers();
    const callService = vi.fn().mockResolvedValue({});
    const el = await mount('sf-bridge-automations', {
      config: {items: [{...config.items[0], min: 5}]},
      hass: hassOf({'input_number.t': '15'}, callService),
    });
    await drag(el, '40');
    await report(el, 'unavailable', callService);
    expect(shown(el)).toBe('--');
    expect(el.shadowRoot.querySelector('input').value).toBe('5');
    await vi.advanceTimersByTimeAsync(400);
    expect(callService).not.toHaveBeenCalled();
    await report(el, '20', callService);
    expect(shown(el)).toBe('20');
  });

  it('o5 forgets an unsent value when the section leaves the page', async () => {
    vi.useFakeTimers();
    const el = await mount('sf-bridge-automations', {
      config,
      hass: hassOf({'input_number.t': '15'}),
    });
    await drag(el, '30');
    el.remove();
    document.body.appendChild(el);
    await el.updateComplete;
    expect(shown(el)).toBe('15');
  });
});
