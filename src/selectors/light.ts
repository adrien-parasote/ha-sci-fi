/**
 * Light domain selectors
 * Pure, stateless functions. No mutation.
 */
import {DOMAIN} from '../types/domains.js';
import type {HassEntityEntry, HomeAssistantExt} from '../types/ha.js';
import {getEntitiesByAreaAndDomain} from './house.js';

/**
 * Returns all light entity entries in a given area.
 * Disabled entities and the `ignored` ids are excluded.
 */
export function getLightEntities(
  hass: HomeAssistantExt,
  areaId: string,
  ignored: readonly string[] = []
): readonly HassEntityEntry[] {
  return getEntitiesByAreaAndDomain(hass, areaId, DOMAIN.LIGHT).filter(
    (entry) => !ignored.includes(entry.entity_id)
  );
}

/**
 * Counts light entities that are currently on in a given area.
 */
export function countActiveLights(
  hass: HomeAssistantExt,
  areaId: string,
  ignored: readonly string[] = []
): number {
  return getLightEntities(hass, areaId, ignored).filter((entry) => {
    const state = hass.states[entry.entity_id];
    return state?.state === 'on';
  }).length;
}

/**
 * Returns true if any light in the area is on.
 */
export function hasActiveLights(
  hass: HomeAssistantExt,
  areaId: string,
  ignored: readonly string[] = []
): boolean {
  return countActiveLights(hass, areaId, ignored) > 0;
}
