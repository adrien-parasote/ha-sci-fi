/** A stove with everything Home Assistant can tell about it, its card on the page, and what the card shows of it. */
import {vi} from 'vitest';

import {makeMockEntity, makeMockHass} from '../fixtures/mock-hass.js';
import {type Card, all, text} from './workbench-page.js';

export type Raw = Record<string, unknown>;
/** A state to put in place of the usual one; `null` takes the entity away. */
export type Changes = Record<string, Raw | null>;

export const STOVE = 'climate.stove';
export const POWER = 'number.power';
export const FAN = 'number.fan';

export const SENSORS = {
  sensor_actual_power: 'sensor.rendered',
  sensor_combustion_chamber_temperature: 'sensor.chamber',
  sensor_inside_temperature: 'sensor.inside',
  sensor_pellet_quantity: 'sensor.pellets',
  sensor_power: 'sensor.consumed',
  sensor_status: 'sensor.status',
  sensor_fan_speed: 'sensor.fan',
  sensor_pressure: 'sensor.pressure',
  sensor_time_to_service: 'sensor.service',
  sensor_door: 'binary_sensor.door',
  sensor_alert: 'sensor.alert',
  sensor_error: 'sensor.error',
  sensor_heating_time: 'sensor.heating_time',
  sensor_fuel_used: 'sensor.fuel_used',
  sensor_igniter_starts: 'sensor.igniter_starts',
  sensor_misfires: 'sensor.misfires',
  sensor_overheatings: 'sensor.overheatings',
};

/** Every option of the card. */
export const FULL = {
  sensors: SENSORS,
  storage_counter: 'counter.bags',
  pellet_cost: 'input_number.cost',
  switch_eco_mode: 'switch.eco',
  number_power_level: POWER,
  number_fan_speed: FAN,
};

const RANGE = {min: 1, max: 5, step: 1};
const USUAL: Record<string, Raw> = {
  [STOVE]: {
    state: 'heat',
    attributes: {
      friendly_name: 'Pellet stove',
      hvac_modes: ['off', 'heat', 'cool', 'auto'],
      preset_modes: ['none', 'eco', 'turbo'],
      preset_mode: 'none',
      temperature: 21,
      current_temperature: 19,
      min_temp: 18,
      max_temp: 23,
    },
  },
  [POWER]: {state: '2', attributes: RANGE},
  [FAN]: {state: '3', attributes: {...RANGE, min: 0}},
  'switch.eco': {state: 'off'},
  'counter.bags': {state: '12', attributes: {maximum: 20}},
  'input_number.cost': {
    state: '126.5',
    attributes: {unit_of_measurement: '€'},
  },
  'sensor.rendered': {state: '8.5', attributes: {unit_of_measurement: 'kW'}},
  'sensor.chamber': {state: '380'},
  'sensor.inside': {state: '20.5'},
  'sensor.pellets': {state: '65'},
  'sensor.consumed': {state: '120', attributes: {unit_of_measurement: 'W'}},
  'sensor.status': {state: 'combustion'},
  'sensor.fan': {state: '4', attributes: {unit_of_measurement: 'rpm'}},
  'sensor.pressure': {state: '37'},
  'sensor.service': {state: '900', attributes: {unit_of_measurement: 'hours'}},
  'binary_sensor.door': {state: 'off'},
  'sensor.alert': {state: 'none'},
  'sensor.error': {state: 'none'},
  'sensor.heating_time': {
    state: '1500.26',
    attributes: {unit_of_measurement: 'h'},
  },
  'sensor.fuel_used': {state: '2300', attributes: {unit_of_measurement: 'kg'}},
  'sensor.igniter_starts': {state: '410'},
  'sensor.misfires': {state: '3'},
  'sensor.overheatings': {state: '0'},
};

export interface Home {
  readonly service?: (domain: string, name: string, data: Raw) => unknown;
  readonly language?: string;
  /** Parts of `hass` in place of the usual ones. */
  readonly parts?: Raw;
}

/** The `hass` of the house; an attribute of `changes` replaces the usual attributes whole. */
export function home(changes: Changes = {}, options: Home = {}): Raw {
  const {service = () => Promise.resolve({}), language = 'en'} = options;
  const states = Object.fromEntries(
    Object.entries({...USUAL, ...changes})
      .filter(([, state]) => state !== null)
      .map(([entity_id, state]) => [
        entity_id,
        makeMockEntity({
          attributes: {},
          ...USUAL[entity_id],
          ...state,
          entity_id,
        }),
      ])
  );
  const hass = makeMockHass({
    states,
    language,
    callService: service,
    allowImpossibleStates: true,
  }) as unknown as Raw;
  return {
    ...hass,
    config: {unit_system: {temperature: '°F', pressure: 'hPa'}},
    ...options.parts,
  };
}

/** The usual attributes of the stove, some of them replaced. */
export const stoveWith = (attributes: Raw, state = 'heat'): Changes => ({
  [STOVE]: {
    state,
    attributes: {...(USUAL[STOVE]!.attributes as Raw), ...attributes},
  },
});

/** Runs what is due now: no clock moves. */
export const now = async (): Promise<void> => {
  for (let i = 0; i < 5; i++) await vi.advanceTimersByTimeAsync(0);
};

export async function open(
  config: Raw = FULL,
  hass: Raw = home()
): Promise<Card> {
  const el = document.createElement('sci-fi-stove') as Card;
  configure(el, config);
  el.hass = hass;
  document.body.appendChild(el);
  await now();
  return el;
}

export const configure = (el: Card, config: Raw): void =>
  el.setConfig({type: 'custom:sci-fi-stove', entity: STOVE, ...config});

export async function give(el: Card, hass: Raw): Promise<void> {
  el.hass = hass;
  await now();
}

const words = (value: string): string => value.replace(/\s+/g, ' ').trim();

/** An element in one line: its classes, its icons, its text. */
const line = (el: Element): string =>
  [
    words(el.className),
    [...el.querySelectorAll('sf-icon')]
      .map((icon) => icon.getAttribute('icon'))
      .join(' '),
    text(el),
  ].join(' | ');

/** The elements a selector finds, one line each. */
export const lines = (el: Card, selector: string): string[] =>
  all(el, selector).map(line);

/** The messages of the card, the oldest first. */
export const toasts = (el: Card): string[] =>
  all(all(el, 'sf-toast')[0]!, '.toast').map(
    (toast) =>
      `${toast.classList.contains('error') ? 'error' : 'success'} ${text(toast.querySelector('.toast-body'))}`
  );
