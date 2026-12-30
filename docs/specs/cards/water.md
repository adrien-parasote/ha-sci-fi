# Tactical Water Management

> Document type: Implementation

## Blueprint Coverage

| Feature ID | Description | Covered here | Covers |
|---|---|---|---|
| F-WATER-01 | Dynamic Floor Selector — onglets hexagonaux par étage, barre de nom d'étage et bouton de synchronisation | ✅ This spec § Features | tests/cards/water/sci-fi-water-management.test.ts (« renders floors and water entities based on labels », sans id de cas ; le cas de changement d'étage de l'historique épingle le déclencheur `expanded` hérité, que cette spec interdit : il ne compte pas comme couverture) |
| F-WATER-02 | Label-based Discovery — découverte des entités portant le label `water` ou le label configuré | ✅ This spec § Configuration & Tags (Labels) | tests/cards/water/sci-fi-water-management.test.ts (« renders floors and water entities based on labels », sans id de cas) |
| F-WATER-03 | Smart Entity Controls — interrupteur sci-fi pour `switch`/`valve`/`automation`/`input_boolean`, valeur pour `sensor`/`binary_sensor`/`number`/`input_number`/`counter`, liste des options pour `select`/`input_select` | ✅ This spec § Features | tests/cards/water/sci-fi-water-management.test.ts :: TC-WATER-U-010, TC-WATER-U-003, TC-WATER-U-011, TC-WATER-U-012, TC-WATER-U-013, TC-WATER-U-014, TC-WATER-U-015, TC-WATER-U-016, TC-WATER-U-018, TC-WATER-U-019, TC-WATER-U-020, TC-WATER-U-021 |
| F-WATER-04 | Grouped Accordions — un `sf-editor-accordion` par appareil, un accordéon « Automations » pour les entités sans appareil, état d'ouverture indépendant | ✅ This spec § Internal State | tests/cards/water/sci-fi-water-management.test.ts :: TC-WATER-U-006, TC-WATER-U-017 |
| F-WATER-05 | Execution Log per Accordion — journal filtré sur les seules entités de l'accordéon | ✅ This spec § Key Methods | tests/cards/water_history/sci-fi-water-management-history.test.ts :: TC-WATER-HISTORY-U-003, TC-WATER-HISTORY-U-008 |
| F-WATER-06 | History Fetch Strategy — `history/history_during_period` une fois par étage sur 7 jours, repli `logbook/get_events`, domaines restreints, `significant_changes_only` | ✅ This spec § Key Methods | tests/cards/water/sci-fi-water-management.test.ts :: TC-WATER-U-008 · tests/cards/water_history/sci-fi-water-management-history.test.ts :: IT-WATER-HISTORY-I-004, IT-WATER-HISTORY-I-005, IT-WATER-HISTORY-I-008 |
| F-WATER-07 | Resilient UI — aucun étage ou aucune entité eau ne provoque ni erreur ni carte vide | ✅ This spec § Features | tests/cards/water/sci-fi-water-management.test.ts (« renders empty message if no floors exist » et « … if no water entities exist in the house », sans id) |
| F-WATER-08 | i18n — toutes les chaînes visibles passent par `@lit/localize` et suivent la langue de HA | ✅ This spec § Features | ⬜ aucun cas ne vérifie la localisation de cette carte |

> Cette table a été créée le 2026-11-01 par le lot fix `ids-tracabilite` (bead
> `ha-sci-fi-p6v.2`) : la spec était typée `Implementation` et n'en portait aucune,
> si bien que ses exigences n'étaient listées nulle part. Les huit lignes reprennent
> les huit points de § Features, qui en tenait lieu sans ids.

---

## Context
A dynamic, spaceship-style dashboard component designed to display and manage water-related entities across different floors/areas. It acts as a unified hub for water control, adapting dynamically to the user's Home Assistant setup based on tags/labels rather than static configuration.

## Features
1. **Dynamic Floor Selector**: Hexagonal tabs for floors (e.g., Ground, First Floor, Exterior). Selecting a floor filters the entities shown below. Floor name and a sync button are displayed in a horizontal bar below the selector.
2. **Label-based Discovery**: Automatically finds and lists any HA entity labeled with `water` (or a custom configured label). An entity disabled in the registry is not listed.
3. **Smart Entity Controls**:
   - `switch`, `valve`, `automation`, `input_boolean`: Rendered with an ON/OFF state and a sci-fi toggle switch. A `valve` is never `on`: it reads ON while `open` or `opening`, and its toggle calls `valve.close_valve` / `valve.open_valve` (the domain has no `turn_on` / `turn_off`). The floor hexagon counts an open valve as active.
   - `sensor`, `binary_sensor`, `number`, `input_number`, `counter`: Rendered with their current value, without a control: none has a service to turn it on or off. A `binary_sensor` reads ACTIVE or OFF, and its raw state when it is neither (`unavailable`, `unknown`).
   - `select`, `input_select`: Rendered as the list of their options.
4. **Grouped Accordions**: Entities are grouped by device. Each device gets its own `sf-editor-accordion`. Entities without a device (automations, standalone switches) are grouped under a dedicated "Automations" accordion. Each accordion manages its own expanded/collapsed state independently.
5. **Execution Log per Accordion**: Every accordion (Automations + each device) shows a filtered execution log displaying state changes for that accordion's entities only, rendered while the accordion is open.
6. **History Fetch Strategy**:
   - Fetches history **once per floor load** using `history/history_during_period` (HA recorder API). Payload must specify `start_time` as `now - 7 days` (e.g., `new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()`) and omit `end_time` to fetch up to now.
   - Falls back to `logbook/get_events` if the recorder API is unavailable.
   - Only queries meaningful domains: `switch`, `valve`, `automation`, `binary_sensor`, `input_boolean`, `sensor`. `input_boolean` is a control domain of this card (Features 3, F-WATER-03): its ON/OFF changes are execution events like a `switch`'s, so it is queried too (fix lot `water`, bead `ha-sci-fi-7kb`: the list once omitted it while the code and water_history.md queried it).
   - Uses `significant_changes_only: true` to suppress high-frequency sensor noise.
   - Manual refresh via sync button (`mdi:refresh`) in the floor bar.
7. **Resilient UI**: Gracefully handles states where no floors exist, or no water entities are present on the selected floor.
8. **i18n**: All user-visible strings are translated via `@lit/localize`. Language follows HA's current language.

## Configuration & Tags (Labels)

For entities to appear automatically in the card, they must:
1. Have the configured label (default: `water`).
2. Be assigned to a **Room (Area)**, which is itself assigned to a **Floor**.

## Visuals
- Matches the overarching Sci-Fi theme: glowing neon borders (`var(--sf-primary)`), dark translucent backgrounds, sci-fi toggles, and customized SVG corner cutouts on entity rows.
- Dynamic Island / Hexagonal tabs with `scale` transforms on selection/hover.
- Execution log: two-row layout per entry (timestamp+badge row + name→state row) for full readability on mobile.
- Sync button: bare `mdi:refresh` icon (no border), spins during loading.

## Code Contracts
- **Card**: `sci-fi-water-management` (extends [SciFiBaseCard](../03_base_classes.md#scifibasecard))
- **Editor**: `sci-fi-water-management-editor` (extends [SciFiBaseEditor](../10_card_editors.md#scifibaseeditor))
- **Config Interface**: `SciFiWaterManagementConfig`

### Properties
- `header_message` (string, optional): Title at the top.
- `filter_label` (string, optional): HA label to look for (default: `water`).
- `first_floor_to_render` (string, optional): Default selected floor. Resolves by `floor_id` or case-insensitive floor name.
- `default_icon` (string, optional): Fallback icon for entities without an explicit icon.
- `ignored_entities` (string[], optional): List of `entity_id`s to exclude from rendering.

### Internal State
| Property | Type | Description |
|----------|------|-------------|
| `_activeFloorId` | `string \| null` | Currently selected floor |
| `_expandedMap` | `Map<string, boolean>` | Expanded state per accordion key (device_id or `no_device`) |
| `history` | `HistoryState` | What was last read for the current floor: every history entry (unfiltered), whether a fetch is in progress, whether both sources failed, and when the last success was. `WaterHistory` (`water-history.ts`) publishes it whole |
| `_activeFilter` | `'all' \| 'alerts'` | Log filter toggle |
| `entityIds` | `string[]` | All water entity IDs for current floor |

### Key Methods
| Method | Description |
|--------|-------------|
| `WaterHistory.fetch()` (`water-history.ts`) | Fetches 7-day history via `history/history_during_period`, falls back to logbook; discards a superseded response, keeps the rows and retries once after 5 s when both fail |
| `_syncLogs()` | Starts a fetch: on a floor load, and on the sync button |
| `_renderHistoryLogs(entityIds: string[])` | Hands the history, the active filter and the entity IDs of one accordion to `renderWaterLog` (`water-log.ts`), which renders the log console |
| `renderEntityRow(view)` (`water-entity-row.ts`) | Renders one entity: its value, its list or its toggle. A control hands the service it asks for (`toggleRequest`, `selectRequest`) to the card, which calls it and shows how it ended |
| `_renderFloorInfo(floor)` | Renders floor name bar + sync button |
| `_renderEntitiesGrouped(entities)` | Groups entities by device_id, renders one accordion per group |
| `findWaterEntities(hass, config)` (`water-selection.ts`) | Returns the enabled, not ignored entities that carry the label, by themselves or through their device |
| `waterEntitiesOfFloor(hass, waterEntities, floorId)` (`water-selection.ts`) | Returns all water-labeled entities assigned to areas on this floor |
| `waterFloors(hass, waterEntities)`, `resolveFloorId(floors, activeFloorId, configuredFloor)` (`water-selection.ts`) | The floors the selector offers, and the one it opens |

### Events
| Event | Source | Handler |
|-------|--------|---------|
| `sf-accordion-toggle` | `sf-editor-accordion` | Updates `_expandedMap` for that accordion key |

## Anti-Patterns

| Anti-Pattern | Violation | Correct Behavior |
|--------------|-----------|------------------|
| Hardcoding entities | **Do NOT hardcode entities**: card must remain dynamic based on labels and areas. | Rely on HA labels and area discovery. |
| Using `getAreas()` alone | **Do NOT use `getAreas()` alone**: resolve floor first. | Use `getFloors()` → get areas per floor. |
| `@click` on accordion host | **Do NOT use `@click` to toggle accordion**: conflicts with native label+checkbox toggle → double-click bug. | Listen to `sf-accordion-toggle` custom event dispatched by the component. |
| Fetch on accordion open | **Do NOT fetch history on every accordion open**: too many WS calls, stale state risk. | Fetch once on floor load; manual sync via button. |
| Logbook-only for history | **Do NOT rely solely on `logbook/get_events`**: many domains excluded by default. | Use `history/history_during_period` (recorder) with logbook fallback. |
| Global expanded state | **Do NOT use a single `expanded` boolean**: one accordion's state bleeds into others. | Use `_expandedMap: Map<string, boolean>` keyed by device_id or `no_device`. |
| `white-space: nowrap` on log text | Truncates names on mobile screens. | Use `white-space: normal; word-break: break-word` with column flex layout. |
| Ignoring missing state | Failing to render when no floors or water entities exist. | Render a graceful fallback UI. |

## Cross-Spec Contracts
### Produces
N/A — this card renders UI only; it does not publish events or data consumed by other specs.

### Consumes
| Path / Identifier | Format | Schema Location | Producer |
|---|---|---|---|
| `SciFiBaseCard` | TypeScript Class | [Spec 03](../03_base_classes.md#blueprint-coverage) | base-card.ts |
| `SciFiBaseEditor` | TypeScript Class | [Spec 10](../10_card_editors.md#sci-fi-bridge-editor) | base-editor.ts |
| `sf-editor-accordion` | Lit Component | [Spec 04](../04_components.md#blueprint-coverage) | sf-editor-accordion.ts |

### Public Interface
| Type | Identifier | Description |
|---|---|---|
| Custom Element | `custom:sci-fi-water-management` | Registered Lovelace card element |
| Custom Element | `custom:sci-fi-water-management-editor` | Registered editor element |
| Config Property | `filter_label` | HA label string (default: `water`) |
| Config Property | `ignored_entities` | `string[]` of entity_id to exclude |

### External Invocations
- `history/history_during_period` (HA recorder WebSocket API)
- `logbook/get_events` (fallback)
- `hass.entities` and `hass.devices`, read at each update of `hass` or of the configuration: the card keeps the entries that carry its label, no other copy of the registries

### Tracked Concepts
| Concept | Status | Mentioned in |
|---|---|---|
| HA floor/area topology | In use | .agents/learnings.md |
| Recorder vs logbook fallback | Implemented | .agents/learnings/ha_recorder_fallback.md |

## Assumptions
| # | Assumption | Risk | Validation |
|---|------------|------|------------|
| 1 | Water entities are labeled with `water` by default | Low | Verified via `grep -r "water" src/cards/tactical-water-management/` |
| 2 | Floor configuration exists in HA | Medium | Validated via graceful empty-state rendering — `hass.floors` guard in render() |
| 3 | Area configuration is linked to floors | Low | Verified via HA docs — area.floor_id is standard HA registry field |
| 4 | HA recorder is enabled (not fully disabled) | Low | Validated via logbook API fallback — empty array returned if recorder off |
| 5 | Relevant entity domains are not excluded from recorder | Medium | Verified via logbook empty-state rendering — displays message if no data |

## Test Cases

> **⬜ dans la colonne ID : le cas n'est joué par aucun test.** Neuf des vingt-cinq lignes : `TC-WATER-U-001`, `002`, `004`, `005`, `007` et `IT-WATER-I-001` à `004`. Les seize autres sont jouées par `tests/cards/water/sci-fi-water-management.test.ts` (lot `water-orphan-ids`, bead `ha-sci-fi-78y.7` : ses ids nus `TC-W01`..`TC-W15` sont devenus `TC-WATER-U-003` et `009` à `021`). `TC-WATER-U-007` n'est plus jouée : son seul titre a perdu l'id quand les cas d'historique ont quitté cette suite pour `tests/cards/water_history/`, où un id de cette spec ne peut pas être cité (`tests/specs/ids-cas-uniques.test.ts`, O1). Les cas d'historique sont déclarés par [water_history.md](./water_history.md).
> Le marqueur est la seule source : `tests/specs/ids-cas-uniques.test.ts` dérive
> l'ensemble des cas non joués de ces marques et refuse l'écart dans les deux
> sens — un cas non marqué que rien ne cite, comme un cas marqué qu'un test porte.

| ID | Type | Description |
|---|---|---|
| TC-WATER-U-001 ⬜ | Unit | Card renders with no floors gracefully |
| TC-WATER-U-002 ⬜ | Unit | Floor selection updates displayed entities and clears logs |
| TC-WATER-U-003 | Unit | The toggle of a row asks HA to flip a switch: on a switch that is on it calls `callService('switch', 'turn_off', { entity_id })`, on one that is off `callService('switch', 'turn_on', { entity_id })`; the entity state itself is not read back |
| TC-WATER-U-004 ⬜ | Unit | Dynamic labels filter correctly |
| TC-WATER-U-005 ⬜ | Unit | Sensor values display correctly with units |
| TC-WATER-U-006 | Unit | `_expandedMap` tracks each accordion independently |
| TC-WATER-U-007 ⬜ | Unit | `_renderHistoryLogs` filters the history by provided entity IDs (no test of the card's suite calls it; the render filter is asserted under TC-WATER-HISTORY-U-003 and `-008` of [water_history.md](./water_history.md)) |
| TC-WATER-U-008 | Unit | Sync button fetches the history |
| TC-WATER-U-009 | Unit | `getCardSize()` returns 7 once `setConfig` has received the stub config |
| TC-WATER-U-010 | Unit | `stateLabel(true)` and `stateLabel(false)` each return a non-empty string, and the two differ |
| TC-WATER-U-011 | Unit | `toggleRequest` on a `sensor` entity (a domain with no turn_on/turn_off service of its own) asks for the service `homeassistant.turn_on` with `{ entity_id }` |
| TC-WATER-U-012 | Unit | The toggle of a row with `callService` rejecting `Error('toggle failed')` calls the toast `addMessage('toggle failed', true)` |
| TC-WATER-U-013 | Unit | The list of a `select` entity calls `callService('select', 'select_option', { entity_id, option })` with the option taken from the event target value |
| TC-WATER-U-014 | Unit | `selectRequest` on an `input_select` entity asks for the service `input_select.select_option` with `{ entity_id, option }` |
| TC-WATER-U-015 | Unit | The list of a `select` entity with `callService` rejecting `Error('select failed')` calls the toast `addMessage('select failed', true)` |
| TC-WATER-U-016 | Unit | When a `sf-toggle-switch` is rendered, a `sf-toggle-change` event dispatched on it calls `callService` (the test asserts nothing when no toggle is rendered) |
| TC-WATER-U-017 | Unit | An entity carrying a `device_id` renders at least one `sf-editor-accordion`; the test checks neither which group it is nor the device name |
| TC-WATER-U-018 | Unit | A `select` entity in state `unavailable` renders a `select.sf-select` element whose `disabled` is true |
| TC-WATER-U-019 | Unit | A `select` entity with three `options` attributes renders at least one `option` under `select.sf-select` |
| TC-WATER-U-020 | Unit | A `select` entity in state `unknown` renders a disabled placeholder `option[disabled]` under `select.sf-select` |
| TC-WATER-U-021 | Unit | An entity with no state object (`states` empty) still renders exactly one `.entity-row`; the test does not read which icon it carries |
| IT-WATER-I-001 ⬜ | Integration | Fetching floors from HA |
| IT-WATER-I-002 ⬜ | Integration | Fetching entities from selected floor |
| IT-WATER-I-003 ⬜ | Integration | Submitting state change to HA |
| IT-WATER-I-004 ⬜ | Integration | history/history_during_period returns state changes for floor entities |

## Error Handling
| Error | Response | Fallback | Logging |
|---|---|---|---|
| No Floors | Show empty state | N/A | Log warning |
| API Failure | Show connection error; the history log keeps its last rows dimmed under a `[ OFFLINE · HH:MM ]` badge ([water-offline](../water-offline/spec.md)) | Retry in 5s (once for the history log, then the sync button) | Log error |
| Invalid Entity | Hide entity | N/A | Log warning |
| History API unavailable | Fallback to logbook | Empty log if both fail | `console.warn` |
