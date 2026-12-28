// @vitest-environment happy-dom
/** The power chart lives while its card is on the page. */
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import '../../../src/cards/plugs/sci-fi-plugs.js';

import {makeMockEntity, makeMockHass} from '../../fixtures/mock-hass.js';

const charts = vi.hoisted(
  () => [] as Array<{destroy: ReturnType<typeof vi.fn>}>
);
vi.mock('chart.js/auto', () => ({
  default: class {
    readonly destroy = vi.fn();
    constructor() {
      charts.push(this);
    }
  },
}));

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('power chart', () => {
  beforeEach(() => {
    charts.length = 0;
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      {} as never
    );
  });
  afterEach(() => {
    document.body.replaceChildren();
    vi.restoreAllMocks();
  });

  const mount = async () => {
    const el = document.createElement('sci-fi-plugs') as any;
    el.setConfig({
      type: 'custom:sci-fi-plugs',
      devices: [
        {
          device_id: 'tv',
          entity_id: 'switch.tv',
          sensors: {'sensor.tv': {power: true, show: true}},
        },
      ],
    });
    const callApi = vi.fn().mockResolvedValue([
      Array.from({length: 5}, (_, i) => ({
        state: String(i + 1),
        last_changed: new Date(2026, 11, 27, 10, i).toISOString(),
      })),
    ]);
    el.hass = {
      ...makeMockHass({
        states: {
          'switch.tv': makeMockEntity({entity_id: 'switch.tv', state: 'on'}),
          'sensor.tv': makeMockEntity({entity_id: 'sensor.tv', state: '45'}),
        },
      }),
      callApi,
    };
    document.body.appendChild(el);
    await vi.waitFor(() => expect(charts).toHaveLength(1));
    const switchOff = () => {
      const states = {
        ...el.hass.states,
        'switch.tv': makeMockEntity({entity_id: 'switch.tv', state: 'off'}),
      };
      el.hass = {...el.hass, states};
    };
    return {el, callApi, switchOff};
  };

  it('is destroyed with the card, and drawn again without a request when the card comes back', async () => {
    const {el, callApi} = await mount();
    el.remove();
    expect(charts[0]!.destroy).toHaveBeenCalledTimes(1);

    document.body.appendChild(el);
    await settle();
    expect(charts).toHaveLength(2);
    expect(callApi).toHaveBeenCalledTimes(1);
  });

  it('is destroyed while no plug is found, and drawn again without a request when they are back', async () => {
    const {el, callApi} = await mount();
    const {states} = el.hass;
    el.hass = {...el.hass, states: {}};
    await el.updateComplete;
    expect(charts[0]!.destroy).toHaveBeenCalledTimes(1);

    el.hass = {...el.hass, states};
    await el.updateComplete;
    expect(charts).toHaveLength(2);
    expect(charts[1]!.destroy).not.toHaveBeenCalled();
    expect(callApi).toHaveBeenCalledTimes(1);
  });

  it('is not drawn by an update that reaches a removed card', async () => {
    const {el, switchOff} = await mount();
    el.remove();
    switchOff();
    await el.updateComplete;
    expect(charts).toHaveLength(1);
    expect(charts[0]!.destroy).toHaveBeenCalledTimes(1);
  });

  it('is not drawn by an update pending when the card is removed', async () => {
    const {el, switchOff} = await mount();
    switchOff();
    el.remove();
    await el.updateComplete;
    expect(charts).toHaveLength(1);
    expect(charts[0]!.destroy).toHaveBeenCalledTimes(1);
  });
});
