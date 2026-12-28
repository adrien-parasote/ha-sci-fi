/** Three plugs and all Home Assistant tells about them, their card on the page, and what the card shows and draws of it. */
import {vi} from 'vitest';

import {
  makeMockArea,
  makeMockEntity,
  makeMockHass,
} from '../fixtures/mock-hass.js';
import {type Card, all, text} from './workbench-page.js';

export type Raw = Record<string, unknown>;
/** A state to put in place of the usual one; `null` takes the entity away. */
export type Changes = Record<string, Raw | null>;
export type Api = (method: string, path: string) => unknown;
export type Point = {last_changed: unknown; state: unknown};

/** A television whose plug tells everything, a lamp whose plug tells its power, a fan whose plug tells nothing. */
export const TV = {
  device_id: 'tv',
  entity_id: 'switch.tv',
  name: 'Television',
  active_icon: 'mdi:television',
  inactive_icon: 'mdi:television-off',
  sensors: {
    'switch.tv_lock': {name: 'Child lock', icon: 'mdi:lock', show: true},
    'sensor.tv_power': {power: true, show: true},
    'select.tv_boot': {name: 'After a cut', icon: 'mdi:restart'},
    'sensor.tv_energy': {name: 'Energy', icon: 'mdi:flash', show: true},
    'sensor.tv_hidden': {name: 'Hidden', show: false},
  },
};
export const LAMP = {
  device_id: 'lamp',
  entity_id: 'switch.lamp',
  sensors: {'sensor.lamp_power': {power: true}},
};
export const FAN = {device_id: 'fan', entity_id: 'switch.fan'};

const USUAL: Record<string, Raw> = {
  'switch.tv': {state: 'on', attributes: {friendly_name: 'TV plug'}},
  'switch.tv_lock': {state: 'on'},
  'sensor.tv_power': {state: '45', attributes: {unit_of_measurement: 'W'}},
  'select.tv_boot': {
    state: 'previous',
    attributes: {options: ['on', 'off', 'previous']},
  },
  'sensor.tv_energy': {
    state: '1.2',
    attributes: {unit_of_measurement: 'kWh'},
  },
  'sensor.tv_hidden': {state: '7'},
  'switch.lamp': {state: 'off', attributes: {friendly_name: 'Lamp plug'}},
  'sensor.lamp_power': {state: '0'},
  'switch.fan': {state: 'off'},
};

export interface Home {
  readonly api?: Api;
  readonly service?: (domain: string, name: string, data: Raw) => unknown;
  readonly language?: string;
  /** Parts of `hass` in place of the usual ones. */
  readonly parts?: Raw;
}

export const never = (): Promise<never> => new Promise<never>(() => {});

/** The `hass` of the house; the attributes of `changes` replace the usual ones whole. */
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
    areas: {
      salon: makeMockArea({area_id: 'salon', icon: 'mdi:sofa'}),
      attic: makeMockArea({area_id: 'attic', icon: null}),
    },
  }) as unknown as Raw;
  return {
    ...hass,
    devices: {tv: {area_id: 'salon', model: 'SP 120', manufacturer: 'Innr'}},
    callApi: options.api ?? never,
    ...options.parts,
  };
}

/** Runs what is due now: no clock moves. */
export const now = async (): Promise<void> => {
  for (let i = 0; i < 5; i++) await vi.advanceTimersByTimeAsync(0);
};

export const configure = (el: Card, ...devices: Raw[]): void =>
  el.setConfig({type: 'custom:sci-fi-plugs', devices});

export async function open(
  devices: Raw[] = [TV],
  hass: Raw = home()
): Promise<Card> {
  const el = document.createElement('sci-fi-plugs') as Card;
  configure(el, ...devices);
  el.hass = hass;
  document.body.appendChild(el);
  await now();
  return el;
}

export async function give(el: Card, hass: Raw): Promise<void> {
  el.hass = hass;
  await now();
}

export async function reconfigure(el: Card, ...devices: Raw[]): Promise<void> {
  configure(el, ...devices);
  await now();
}

export const one = (el: Element, selector: string): HTMLElement => {
  const [found, ...others] = all(el, selector);
  if (!found || others.length > 0)
    throw new Error(`${selector}: ${others.length + (found ? 1 : 0)} found`);
  return found;
};

/** Presses the button of a shared component, as a person does. */
export const press = async (host: Element): Promise<void> => {
  one(host, '.btn').click();
  await now();
};

/** Shows the plug of that rank, by its button at the foot of the card. */
export const choose = (el: Card, rank: number): Promise<void> =>
  press(all(el, '.footer .number sf-button')[rank]!);

const words = (value: string): string => value.replace(/\s+/g, ' ').trim();

/** What the card itself draws under a selector: a line per element, its attributes, its own text. What an icon draws is its own. */
export function shown(el: Card, selector: string): string[] {
  const lines = (node: Element, depth: number): string[] => [
    `${'  '.repeat(depth)}${[
      node.localName,
      ...[...node.attributes]
        .map(({name, value}) => [name, words(value)])
        .map(([name, value]) => (value === '' ? name : `${name}="${value}"`)),
      ...[...node.childNodes]
        .filter((child) => child.nodeType === Node.TEXT_NODE)
        .map((child) => words(child.textContent ?? ''))
        .filter((part) => part !== ''),
    ].join(' ')}`,
    ...(node.localName === 'sf-icon' ? [] : [...node.children]).flatMap(
      (child) => lines(child, depth + 1)
    ),
  ];
  return all(el, selector).flatMap((node) => lines(node, 0));
}

/** The messages of the card, the oldest first. */
export const toasts = (el: Card): string[] =>
  all(one(el, 'sf-toast'), '.toast').map(
    (toast) =>
      `${toast.classList.contains('error') ? 'error' : 'success'} ${text(toast.querySelector('.toast-body'))}`
  );

/** What the zone of the chart shows: its state, then whether the chart itself is there. */
export function chartZone(el: Card): string[] {
  const said = ['.history-loading', '.history-error span', '.msg-container']
    .flatMap((selector) => all(el, selector))
    .map(text)
    .filter((part) => part !== '');
  const {display} = one(el, '.chart-container').style;
  return [...said, ...(display === 'none' ? [] : [`chart ${display}`])];
}

/** Points a minute apart from `from`, one per value. */
export const points = (
  values: unknown[],
  from = new Date(2026, 5, 15, 8)
): Point[] =>
  values.map((state, i) => ({
    last_changed: new Date(from.getTime() + i * 60_000).toISOString(),
    state,
  }));

/** An answer that comes when the test says so. */
export function later(): {
  promise: Promise<unknown>;
  resolve: (answer: unknown) => void;
  reject: (reason: unknown) => void;
} {
  let resolve!: (answer: unknown) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<unknown>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return {promise, resolve, reject};
}

type Dataset = Raw & {data: number[]};

/** Stands for the chart of Chart.js: it keeps what it is asked to draw. */
export class DrawnChart {
  static readonly every: DrawnChart[] = [];
  destroyed = 0;
  constructor(
    readonly ctx: {canvas: HTMLCanvasElement},
    readonly config: {
      type: string;
      data: {labels: string[]; datasets: Dataset[]};
      options: Raw;
    }
  ) {
    DrawnChart.every.push(this);
  }
  destroy(): void {
    this.destroyed++;
  }
}

/** The bars of each chart drawn since the test began, the oldest first. */
export const bars = (): number[][] =>
  DrawnChart.every.map(({config}) => config.data.datasets[0]!.data);
/** The bars of the charts nobody destroyed. */
export const alive = (): number[][] =>
  DrawnChart.every
    .filter(({destroyed}) => destroyed === 0)
    .map(({config}) => config.data.datasets[0]!.data);

/** No chart drawn yet, and a page whose canvas can be drawn on. */
export function setUpCanvas(): void {
  DrawnChart.every.length = 0;
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    function (this: HTMLCanvasElement) {
      return {canvas: this} as never;
    }
  );
}
