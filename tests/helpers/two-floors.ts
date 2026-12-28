/** two-floors — a house to browse floor by floor, and a card drawn on it. */
import {
  makeMockArea,
  makeMockEntity,
  makeMockEntityEntry,
  makeMockFloor,
  makeMockHass,
} from '../fixtures/mock-hass.js';
import {settle} from './keyboard.js';

const ROOMS = [
  {area_id: 'living', name: 'Living room', floor_id: 'ground'},
  {area_id: 'kitchen', name: 'Kitchen', floor_id: 'ground'},
  {area_id: 'bedroom', name: 'Bedroom', floor_id: 'up'},
  {area_id: 'office', name: 'Office', floor_id: 'up'},
];

/** Two floors of two rooms, « Ground » and « Up », with one entity of `domain` in each room. */
export function twoFloors(
  domain: string,
  state: string,
  attributes: Record<string, unknown> = {}
) {
  const inEachRoom = <T>(
    make: (room: string, entity_id: string) => T
  ): Record<string, T> =>
    Object.fromEntries(
      ROOMS.map(({area_id}) => [
        `${domain}.${area_id}`,
        make(area_id, `${domain}.${area_id}`),
      ])
    );
  return makeMockHass({
    floors: {
      ground: makeMockFloor({floor_id: 'ground', name: 'Ground', level: 0}),
      up: makeMockFloor({floor_id: 'up', name: 'Up', level: 1}),
    },
    areas: Object.fromEntries(
      ROOMS.map((room) => [room.area_id, makeMockArea(room)])
    ),
    entities: inEachRoom((area_id, entity_id) =>
      makeMockEntityEntry({entity_id, area_id, domain, labels: ['water']})
    ),
    states: inEachRoom((room, entity_id) =>
      makeMockEntity({
        entity_id,
        state,
        attributes: {friendly_name: `${room} ${domain}`, ...attributes},
      })
    ),
  });
}

/** Draws a card in the page. */
export async function mountCard(
  tag: string,
  hass: unknown,
  config: Record<string, unknown> = {}
): Promise<HTMLElement> {
  const card = document.createElement(tag) as any;
  card.setConfig({type: `custom:${tag}`, ...config});
  card.hass = hass;
  document.body.append(card);
  await settle();
  return card as HTMLElement;
}
