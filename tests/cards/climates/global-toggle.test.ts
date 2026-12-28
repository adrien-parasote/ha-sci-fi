// @vitest-environment happy-dom
/** The header toggle of the climates card: one mode per radiator, one message for all. */
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import '../../../src/sci-fi.js';

import {setLocale} from '../../../src/locales/localization.js';
import {
  makeMockEntity,
  makeMockEntityEntry,
  makeMockHass,
} from '../../fixtures/mock-hass.js';

type Radiator = {state: string; hvac_modes?: string[]; name?: string};

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

async function mount(
  radiators: Record<string, Radiator>,
  callService: (...args: any[]) => Promise<any>
) {
  const ids = Object.keys(radiators);
  const el = document.createElement('sci-fi-climates') as any;
  el.setConfig({type: 'custom:sci-fi-climates', header: {display: true}});
  el.hass = makeMockHass({
    language: 'en',
    callService,
    entities: Object.fromEntries(
      ids.map((id) => [
        id,
        makeMockEntityEntry({
          entity_id: id,
          area_id: 'living_room',
          domain: 'climate',
        }),
      ])
    ),
    states: Object.fromEntries(
      Object.entries(radiators).map(([id, {state, hvac_modes, name}]) => [
        id,
        makeMockEntity({
          entity_id: id,
          state,
          attributes: {
            ...(hvac_modes && {hvac_modes}),
            ...(name && {friendly_name: name}),
          },
        }),
      ])
    ),
  });
  document.body.appendChild(el);
  await el.updateComplete;
  const toast = vi.spyOn(el.shadowRoot.querySelector('sf-toast'), 'addMessage');
  return {
    toast,
    press: () => el.shadowRoot.querySelector('.header .action').click(),
  };
}

const modes = (callService: ReturnType<typeof vi.fn>) =>
  Object.fromEntries(
    callService.mock.calls.map(([, , data]) => [data.entity_id, data.hvac_mode])
  );

describe('climates global on/off', () => {
  beforeEach(() => setLocale('en'));
  afterEach(async () => {
    document.body.replaceChildren();
    await setLocale('fr');
  });

  it('turns each radiator on in the first mode it offers, auto before heat', async () => {
    const callService = vi.fn().mockResolvedValue({});
    const {press} = await mount(
      {
        'climate.auto': {state: 'off', hvac_modes: ['heat', 'off', 'auto']},
        'climate.heat': {state: 'off', hvac_modes: ['off', 'heat']},
        'climate.dual': {state: 'off', hvac_modes: ['off', 'heat_cool']},
        'climate.cooler': {state: 'off', hvac_modes: ['off', 'cool']},
        'climate.silent': {state: 'off'},
      },
      callService
    );
    press();
    expect(modes(callService)).toEqual({
      'climate.auto': 'auto',
      'climate.heat': 'heat',
      'climate.dual': 'heat_cool',
      'climate.silent': 'heat',
    });
  });

  it('turns every radiator off when one is on', async () => {
    const callService = vi.fn().mockResolvedValue({});
    const {press} = await mount(
      {
        'climate.a': {state: 'auto', hvac_modes: ['off', 'auto']},
        'climate.b': {state: 'off', hvac_modes: ['off', 'heat']},
      },
      callService
    );
    press();
    expect(modes(callService)).toEqual({
      'climate.a': 'off',
      'climate.b': 'off',
    });
  });

  it('announces the mode only once every radiator has answered', async () => {
    const answers: Array<(value: unknown) => void> = [];
    const {press, toast} = await mount(
      {
        'climate.a': {state: 'heat'},
        'climate.b': {state: 'heat'},
      },
      () => new Promise((resolve) => answers.push(resolve))
    );
    press();
    answers[0]!({});
    await settle();
    expect(toast).not.toHaveBeenCalled();
    answers[1]!({});
    await settle();
    expect(toast.mock.calls).toEqual([['Mode applied', false]]);
  });

  it('names the radiators that failed instead of announcing success', async () => {
    const failing: Record<string, unknown> = {
      'climate.a': {code: 'x', message: 'Device offline'},
      'climate.c': 3,
    };
    const {press, toast} = await mount(
      {
        'climate.a': {state: 'heat', name: 'Salon'},
        'climate.b': {state: 'heat'},
        'climate.c': {state: 'heat'},
      },
      (_d, _s, {entity_id}) =>
        entity_id in failing
          ? // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors
            Promise.reject(failing[entity_id])
          : Promise.resolve({})
    );
    press();
    await settle();
    expect(toast.mock.calls).toEqual([
      ['Salon: Device offline, climate.c: Action failed', true],
    ]);
  });

  it('says nothing when no radiator offers the mode', async () => {
    const callService = vi.fn();
    const {press, toast} = await mount(
      {'climate.a': {state: 'off', hvac_modes: ['off', 'cool']}},
      callService
    );
    press();
    await settle();
    expect(callService).not.toHaveBeenCalled();
    expect(toast).not.toHaveBeenCalled();
  });
});
