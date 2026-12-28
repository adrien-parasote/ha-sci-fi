/**
 * water-selection.ts — which entities the water card shows, on which floors, and
 * which floor is open. Spec: docs/specs/cards/water.md § Features 1 and 2.
 */
import {getAreasByFloor, getFloors} from '../../selectors/house.js';
import type {
  HassDeviceEntry,
  HassEntityEntry,
  HassFloor,
  HomeAssistantExt,
} from '../../types/ha.js';
import type {SciFiWaterManagementConfig} from './config.js';

const DEFAULT_LABEL = 'water';

function deviceOf(
  hass: HomeAssistantExt,
  entity: HassEntityEntry
): HassDeviceEntry | undefined {
  return entity.device_id ? hass.devices?.[entity.device_id] : undefined;
}

/** The enabled entities that carry the label, by themselves or through their device. */
export function findWaterEntities(
  hass: HomeAssistantExt | undefined,
  config: SciFiWaterManagementConfig
): readonly HassEntityEntry[] {
  if (!hass) return [];
  const label = config.filter_label || DEFAULT_LABEL;
  const ignored = config.ignored_entities || [];
  return Object.values(hass.entities ?? {}).filter(
    (e) =>
      !e.disabled_by &&
      !ignored.includes(e.entity_id) &&
      (e.labels?.includes(label) || deviceOf(hass, e)?.labels?.includes(label))
  );
}

/** Those whose area, or their device's, is on the floor. */
export function waterEntitiesOfFloor(
  hass: HomeAssistantExt,
  waterEntities: readonly HassEntityEntry[],
  floorId: string
): readonly HassEntityEntry[] {
  const floorAreas = getAreasByFloor(hass, floorId).map((a) => a.area_id);
  return waterEntities.filter((e) => {
    const areaId = e.area_id || deviceOf(hass, e)?.area_id;
    return !!areaId && floorAreas.includes(areaId);
  });
}

/** The floors the selector offers: those with a water entity. */
export function waterFloors(
  hass: HomeAssistantExt,
  waterEntities: readonly HassEntityEntry[]
): readonly HassFloor[] {
  return getFloors(hass).filter(
    (f) => waterEntitiesOfFloor(hass, waterEntities, f.floor_id).length > 0
  );
}

/**
 * The active floor while the selector offers it, else the configured one, by id or by
 * name, else the first. With no floor to offer, the active one is kept for later.
 */
export function resolveFloorId(
  floors: readonly HassFloor[],
  activeFloorId: string | null,
  configuredFloor: string | undefined
): string | null {
  if (floors.length === 0 || floors.some((f) => f.floor_id === activeFloorId))
    return activeFloorId;
  const target = configuredFloor?.toLowerCase();
  const configured = floors.find(
    (f) =>
      f.floor_id.toLowerCase() === target || f.name?.toLowerCase() === target
  );
  return (configured ?? floors[0])?.floor_id ?? null;
}
