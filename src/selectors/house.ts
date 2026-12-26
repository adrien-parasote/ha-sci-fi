/**
 * Domain selectors — house (floors + areas)
 * Pure, stateless functions. No mutation. Returns new readonly arrays.
 * selectHouseState() is REMOVED per ADR-004 — use direct selectors instead.
 *
 * Area resolution order (mirrors HA UI behaviour):
 *   1. entity.area_id (direct assignment on the entity)
 *   2. device.area_id (inherited from the device the entity belongs to)
 * Both cases must be handled — the standard HA pattern is to assign the DEVICE
 * to an area, which leaves entity.area_id = null for every entity on that device.
 */

import type { HomeAssistantExt, HassFloor, HassArea, HassEntityEntry } from '../types/ha.js';
import type { Domain } from '../types/domains.js';

/**
 * Resolves the effective area_id for an entity entry.
 * Returns the entity's own area_id, or falls back to the area of its device.
 */
function resolveEntityAreaId(
  hass: HomeAssistantExt,
  entry: HassEntityEntry
): string | null {
  if (entry.area_id) return entry.area_id;
  if (entry.device_id && hass.devices) {
    return hass.devices[entry.device_id]?.area_id ?? null;
  }
  return null;
}

// ─── Floors ───────────────────────────────────────────────────────────────────

/**
 * Returns all floors registered in HA, sorted by level (nulls last).
 */
export function getFloors(hass: HomeAssistantExt): readonly HassFloor[] {
  if (!hass.floors) return [];
  return Object.values(hass.floors)
    .filter((f): f is HassFloor => f !== null && f !== undefined)
    .sort((a, b) => {
    if (a.level === null && b.level === null) return 0;
    if (a.level === null) return 1;
    if (b.level === null) return -1;
    return a.level - b.level;
  });
}

/**
 * Returns a single floor by its floor_id, or undefined if not found.
 */
export function getFloorById(
  hass: HomeAssistantExt,
  floorId: string
): HassFloor | undefined {
  return hass.floors?.[floorId];
}

// ─── Areas ────────────────────────────────────────────────────────────────────

/**
 * Returns all areas registered in HA.
 */
export function getAreas(hass: HomeAssistantExt): readonly HassArea[] {
  if (!hass.areas) return [];
  return Object.values(hass.areas);
}

/**
 * Returns areas belonging to a specific floor.
 */
export function getAreasByFloor(
  hass: HomeAssistantExt,
  floorId: string
): readonly HassArea[] {
  return getAreas(hass).filter(area => area?.floor_id === floorId);
}

/**
 * Returns a single area by its area_id, or undefined if not found.
 */
export function getAreaById(
  hass: HomeAssistantExt,
  areaId: string
): HassArea | undefined {
  return hass.areas?.[areaId];
}

// ─── Entity entries ───────────────────────────────────────────────────────────

/**
 * Returns all entity entries in an area.
 * Resolves area via the entity directly OR via the entity's device (HA standard pattern).
 */
export function getEntitiesByArea(
  hass: HomeAssistantExt,
  areaId: string
): readonly HassEntityEntry[] {
  if (!hass.entities) return [];
  return Object.values(hass.entities).filter(
    entry => resolveEntityAreaId(hass, entry) === areaId
  );
}

/**
 * Returns entity entries in an area filtered by domain.
 * Domain is DERIVED from entity_id prefix — the HA entity_registry API does NOT send a `domain` field.
 * Excludes disabled entities (disabled_by is often absent — treat undefined as not disabled).
 * Resolves area via entity OR device.
 */
export function getEntitiesByAreaAndDomain(
  hass: HomeAssistantExt,
  areaId: string,
  domain: Domain
): readonly HassEntityEntry[] {
  return getEntitiesByArea(hass, areaId).filter(entry => {
    const entryDomain = entry.entity_id.split('.')[0];
    const isDisabled = entry.disabled_by !== null && entry.disabled_by !== undefined;
    return entryDomain === domain && !isDisabled;
  });
}

const REGISTRIES = ['entities', 'devices', 'areas', 'floors'] as const;

/** Whether a registry was replaced: Home Assistant hands over a new object on every change. */
export function registriesChanged(before: HomeAssistantExt, after: HomeAssistantExt): boolean {
  return REGISTRIES.some((registry) => before[registry] !== after[registry]);
}

const isEmpty = (registry: object | undefined): boolean => Object.keys(registry ?? {}).length === 0;

/**
 * Whether the rooms or the entities were still missing before this registry change. Home
 * Assistant may deliver the registries one by one: a choice made on the first ones is provisional.
 */
export function houseWasIncomplete(before: HomeAssistantExt, after: HomeAssistantExt): boolean {
  return registriesChanged(before, after) && (isEmpty(before.areas) || isEmpty(before.entities));
}
