/** A television and all Home Assistant tells about it, its remote control on the page, and what a person does with it. */
import {vi} from 'vitest';

import {makeMockEntity, makeMockHass} from '../fixtures/mock-hass.js';
import {type Changes, type Raw, one, shown} from './plugs-page.js';
import {type Card, now, text} from './workbench-page.js';

export const TV = 'media_player.tv';
export const SOUND = 'media_player.sound';
export const CAST = 'media_player.cast';
export const REMOTE = 'remote.tv';

/** The sources a person may write: a name, or an action. */
export const SOURCES = [
  'HDMI 1',
  {
    name: 'Films',
    action: 'call-service',
    service: 'media_player.play_media',
    data: {media_content_id: 'films'},
  },
  {name: 'Kitchen', action: 'navigate', navigation_path: '/kitchen'},
];

/** Every option of the card but the custom actions. */
export const FULL = {
  name: 'Living room',
  volume_entity: SOUND,
  remote_entity: REMOTE,
  app_entity: CAST,
  sources: SOURCES,
};

const USUAL: Record<string, Raw> = {
  [TV]: {state: 'on', attributes: {volume_level: 0.2, source: 'HDMI 1'}},
  [SOUND]: {state: 'on', attributes: {volume_level: 0.35}},
  [CAST]: {state: 'idle'},
  [REMOTE]: {state: 'on'},
  'light.hall': {state: 'off'},
};

export interface Home {
  /** Answers the calls of the card; it says yes when it is not given. */
  readonly service?: () => unknown;
  readonly language?: string;
}

/** What the card asked since the test began: a line per service call. */
export const calls: string[] = [];
/** The actions the card handed to Home Assistant since the test began. */
export const actions: unknown[] = [];

const listen = (e: Event): void => {
  actions.push((e as CustomEvent).detail);
};
export function setUpCalls(): void {
  calls.length = 0;
  actions.length = 0;
  document.addEventListener('hass-action', listen);
}
export const tearDownCalls = (): void =>
  document.removeEventListener('hass-action', listen);

/** The `hass` of the house; the attributes of `changes` replace the usual ones whole, `null` takes an entity away. */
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
  return makeMockHass({
    states,
    language,
    callService: (domain: string, name: string, data: Raw) => {
      calls.push(`${domain}.${name} ${JSON.stringify(data)}`);
      return service();
    },
  }) as unknown as Raw;
}

/** The television alone, in a state, with these attributes. */
export const tv = (attributes: Raw = {}, state = 'on'): Changes => ({
  [TV]: {state, attributes},
});

export const configure = (el: Card, config: Raw): void =>
  el.setConfig({type: 'custom:sci-fi-tv', entity: TV, ...config});

export async function open(
  config: Raw = FULL,
  hass: Raw = home()
): Promise<Card> {
  const el = document.createElement('sci-fi-tv') as Card;
  configure(el, config);
  el.hass = hass;
  document.body.appendChild(el);
  await now();
  return el;
}

/** Everything the card draws, the inside of its pictures included. */
export const picture = (el: Card): string => shown(el, 'ha-card').join('\n');

export const read = (el: Card, selector: string): string =>
  text(one(el, selector));

/** Clicks the button of a selector, as a person does. */
export async function click(el: Card, selector: string): Promise<void> {
  one(el, selector).click();
  await now();
}

/** Where the dial is on the page: square, as the card draws it, and away from the corner by a distance of its own on each axis. */
const BOX = {left: 10, top: 30, width: 400, height: 400};
export type At = readonly [x: number, y: number];

/** The point of the dial at an angle, clockwise from its right, and at a distance of its center. */
export const at = (degrees: number, radius = 75): At => [
  100 + radius * Math.cos((degrees * Math.PI) / 180),
  100 + radius * Math.sin((degrees * Math.PI) / 180),
];

/** The dial of a card: what a finger does on it, and the fingers it holds. */
export class Dial {
  readonly held: number[] = [];
  readonly svg: Element;
  constructor(
    readonly el: Card,
    box: Partial<typeof BOX> = {}
  ) {
    this.svg = one(el, '.dial-svg');
    Object.assign(this.svg, {
      getBoundingClientRect: () => ({...BOX, ...box}),
      setPointerCapture: (id: number) => this.held.push(id),
      releasePointerCapture: (id: number) =>
        this.held.splice(this.held.indexOf(id), 1),
    });
  }

  /** One event at a point of the dial; says whether the card keeps the browser from acting on it. */
  touch(type: string, [x, y]: At, pointerId = 1): boolean {
    const event = new PointerEvent(type, {
      pointerId,
      clientX: BOX.left + (x / 200) * BOX.width,
      clientY: BOX.top + (y / 200) * BOX.height,
      bubbles: true,
      cancelable: true,
    });
    this.svg.dispatchEvent(event);
    return event.defaultPrevented;
  }

  /** The same, then the time the card takes to draw. */
  async play(type: string, point: At, pointerId = 1): Promise<boolean> {
    const prevented = this.touch(type, point, pointerId);
    await now();
    return prevented;
  }
}

/** The volumes sent since the test began, all to the same entity. */
export function volumes(entity: string = SOUND): number[] {
  return calls.map((call) => {
    const [service, data] = call.split(/ (.*)/);
    const {entity_id, volume_level, ...others} = JSON.parse(data!) as Raw;
    if (
      service !== 'media_player.volume_set' ||
      entity_id !== entity ||
      Object.keys(others).length > 0
    )
      throw new Error(`not a volume of ${entity}: ${call}`);
    return volume_level as number;
  });
}

export const wait = (ms: number): void => {
  vi.setSystemTime(Date.now() + ms);
};
