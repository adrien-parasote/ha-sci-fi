# Spec 16 — Tactical Water Management History Log

> Document Type: Implementation
> Covers: Feature-Water-History-01 (Unified activity and execution log shown in every accordion of the water card: the Automations accordion and each device accordion, each filtered to its own entities, as [water.md](./water.md) F-WATER-05 requires)
> Depends on: [Spec 05](../05_cards.md#sci-fi-water-management), [Spec 03](../03_base_classes.md#L1)
>
> **Arbitrage 2026-11-02 (bead `ha-sci-fi-enr`, décision utilisateur) : [water.md](./water.md) fait foi, le code la suit, et cette spec est alignée sur eux.** Fenêtre 7 jours, endpoint primaire `history/history_during_period` avec repli `logbook/get_events`, récupération au chargement du plancher : voir § 1. Les écarts du code que cette spec ne cache plus sont listés § Known Gaps, un bead chacun ; D12 (affichage hors ligne), un temps retiré, est résolu par le lot `water-offline`.

---

## Blueprint Coverage

| Feature ID | Description | Spec file | Covers |
|---|---|---|---|
| F-WATER-HIST-01 | Monospace activity timeline console shown in every accordion (Automations and each device), filtered to that accordion's entities | ✅ This spec § Technical Specifications & Data Contracts | tests/cards/water_history/sci-fi-water-management-history.test.ts :: TC-WATER-HISTORY-U-003, TC-WATER-HISTORY-U-004, TC-WATER-HISTORY-U-005, TC-WATER-HISTORY-U-008 |
| F-WATER-HIST-02 | Interactive filter buttons (All, Alerts) for log categories | ✅ This spec § Technical Specifications & Data Contracts | tests/cards/water_history/sci-fi-water-management-history.test.ts :: TC-WATER-HISTORY-U-006 (le filtre de `visibleLogs`, que le rendu lit ; les boutons sont cliqués dans `tests/characterization/water-card.test.ts` et `water-house.test.ts`, qui ne citent pas les ids de cette spec) |
| F-WATER-HIST-03 | WebSocket fetch over a 7-day window: `history/history_during_period` first, `logbook/get_events` as fallback, for the floor's relevant entities (the strategy itself is F-WATER-06 of [water.md](./water.md)) | ✅ This spec § 1. API Integration & Query Scope | tests/cards/water_history/sci-fi-water-management-history.test.ts :: IT-WATER-HISTORY-I-004, IT-WATER-HISTORY-I-005, IT-WATER-HISTORY-I-009 |
| F-WATER-HIST-04 | Nothing is fetched or shown until `hass` is there | ✅ This spec § Without hass | ⬜ aucun cas de cette spec — la spec [water-offline](../water-offline/spec.md) le tient, FR-7 |

---

## Assumptions

| ID | Assumption | Risk | Source Type | Validation |
|---|---|---|---|---|
| 1 | The recorder WebSocket API `history/history_during_period` is the primary source; **logbook/get_events** is the fallback when it rejects | Low | SHOW | Verified HA Core API specs; `WaterHistory` in `src/cards/water/water-history.ts` |
| 2 | Water entities on the current floor can be retrieved using the same logic as the main card | Low | SHOW | `waterEntitiesOfFloor` in `src/cards/water/water-selection.ts`, the one function the card and its log both read |
| 3 | `sf-editor-accordion` supports custom DOM elements injected into its slot | Low | SHOW | Checked `sf-editor-accordion.ts` implementation |

---

## Constraints

| Tier | Examples |
|------|----------|
| **Always do** | Run Vitest tests before completing, validate HA API responses, ensure all styles use HSL custom properties. |
| **Ask first** | Adding external third-party logging dependencies, changing default label-filtering behaviors. |
| **Never do** | Query the HA history or logbook APIs globally (without entity_id filters), block the UI thread during API fetch, bypass localization. |

---

## Cross-Spec Contracts

### Produces
N/A — This spec defines a visual component that consumes HA API data and exposes no external artifacts.

### Consumes

| Path / Identifier | Format | Schema location | Producer |
|---|---|---|---|
| `./water.md` | Markdown | [water.md](./water.md#L1) | Base Water Card Spec |

### Public Interface
This component carries the following reactive state:
- `hass`, inherited from `SciFiBaseCard`: The Home Assistant instance.
- `@state() entityIds`: The list of valid water entity IDs for the active floor.
- `@state() history`: what `WaterHistory` (`water-history.ts`) last published for that floor: the `logs`, `loading`, `offline` and `cachedAt`, replaced whole at each change.
- It exposes no card-level open-state property: each accordion keeps its own open state in `_expandedMap` ([water.md](./water.md) AP "Global expanded state"). The legacy one was removed by fix lot `water` (D21, `ha-sci-fi-xrc`).

### External Invocations

| Type | Invoked | Defined in |
|---|---|---|
| WS API | `history/history_during_period` (primary), **logbook/get_events** (fallback) | Home Assistant Recorder / Logbook API WebSocket |

### Tracked Concepts

| Concept | Status in this spec | Mentioned in |
|---|---|---|
| Water Management Card | Enhanced with history panel | [water.md](./water.md#L1) |

---

## Technical Specifications & Data Contracts

### 1. API Integration & Query Scope
- **WebSocket Endpoint**: `history/history_during_period` first; when it rejects, **logbook/get_events** with the same window and entity list (`console.warn`). Only entities of the domains `switch`, `valve`, `automation`, `binary_sensor`, `input_boolean`, `sensor` are queried (the same six as water.md F-WATER-06, amended by fix lot `water`, D24); `significant_changes_only: true` on the recorder call.
- **Query Filters**:
  - `start_time`: now minus **7 days** (ISO 8601), `end_time` omitted (up to now) — `water-history.ts:61`, [water.md](./water.md) § Features 6.
  - `entity_ids`: Strict list of water-labeled entities present on the currently selected floor.
  - **Client-Side Filtering**:
  - All logs for the 7-day window are fetched in a **single query per floor load**: when `_activeFloorId` or `entityIds` changes, and on the sync button (`_syncLogs`). Opening or closing an accordion never fetches ([water.md](./water.md) AP "Fetch on accordion open").
  - **Concurrency Control**: The component MUST track the active fetch operation (e.g., using a monotonically increasing `_fetchId`). When a WebSocket response resolves, it MUST check if its original `_fetchId` matches the current `_fetchId`, discarding the response if it has been superseded by a newer request. Every call increments `_fetchId` on entry, before the early returns (no `hass`, no `entityIds`): a floor without entities supersedes a request already in flight (D23, fixed).
  - The "All / Alerts" filters are evaluated **strictly on the client side** using local arrays for instantaneous tab switching without network overhead.
  - **Alert Definition**: A log event is considered an Alert if its new state is `unavailable`, `unknown`, or `problem`, OR if the entity is a `binary_sensor` or `sensor` with `device_class: moisture` (leak sensor) transitioning to `on`. The `sensor` clause mirrors the code and can only fire for a non-numeric moisture `sensor`: a real moisture `sensor` reports a number, never `on`, so in practice the leak alert comes from `binary_sensor`. The `device_class` MUST be retrieved safely via `this.hass?.states[event.entity_id]?.attributes?.device_class`. The rows of both sources carry the `device_class` read when they were fetched; the filter uses it once the entity is gone from `hass.states`.
  - **Empty State Guard**: If the resolved list of `entity_ids` for the active floor is empty, DO NOT call any history API (neither `history/history_during_period` nor `logbook/get_events`). Immediately set `history.logs` to an empty array and render the empty state.
- **Log Retention Limit**:
  - Store the FULL 7-day API response in the state of the card (`history.logs`). The limit of **50 log entries** (newest first) MUST be applied to the rendered array *after* the All/Alert filter is evaluated, ensuring alerts from the full 7-day window are visible even if buried under 50+ normal events. **Memory is not bounded by the 50**: the whole response stays in `history.logs`. `visibleLogs` (`water-log.ts`) filters it at each render, for the open accordions only: a closed one renders no log.
- **Sorting Contract**:
  - Log entries MUST be sorted in **reverse-chronological order** (newest events at the top); `WaterHistory` sorts them once, before it publishes them in `history.logs`; `visibleLogs` keeps that order and is the one place the filter and the 50 limit live.

---

## Error Handling Matrix

| Failure | Mitigation | Trigger | Log |
|---|---|---|---|
| **HA API timeout / offline** | Per [water.md](./water.md) § Error Handling "History API unavailable": recorder failure falls back to logbook; if both fail the card keeps the rows of its last success on this floor, dimmed `#ffaa00`, under a `[ OFFLINE · HH:MM ]` badge (`[ OFFLINE ]` with no success yet, `History unavailable` with an empty cache), and makes one retry in 5s; then the sync button. No timeout on `callWS` ([water-offline](../water-offline/spec.md), Known Gaps D12 resolved). | `callWS` rejects | `console.warn` |
| **No history found** | Show beautiful empty state: `"Aucun événement enregistré."` | Response list is empty | none (nothing is logged) |
| **API returns malformed events** | A row without an entity, a `state` or a `when` is dropped, on the recorder path as on the logbook path (D22, fixed). | Row without `state` or `when` | `console.warn` with the count of dropped rows |
| **Active floor changes** | Automatically trigger a new log fetch; the cache of the previous floor or entity set is dropped (`WaterHistory.reset()`, called in `willUpdate`, empties the rows and clears the offline state and the pending retry), while a fetch on the same floor keeps the old logs until it settles. | `_activeFloorId` or `entityIds` changes | none |

---

## Anti-Patterns

| # | Anti-Pattern | Violation | Correct Behavior |
|---|---|---|---|
| 1 | Polling the history API inside render() | Running HA API calls on every render loop, blocking UI performance | Fetch once per floor load and on the sync button, as [water.md](./water.md) AP "Fetch on accordion open" requires: never on accordion open, never from render(). |
| 2 | Direct innerHTML injection of log details | Using raw HTML or `unsafeHTML` to render event attributes | Always escape and render using standard Lit-html template expressions to avoid XSS |
| 3 | Fetching global system logbook | Querying the HA history or logbook API without filtering by entity_ids | Limit the WebSocket history and logbook queries strictly to the current floor's water entities |
| 4 | Hardcoded French UI labels | Directly writing text like 'Tout' or 'Logs' in the Lit template | Wrap all user-visible text with `@lit/localize` `msg()` |
| 5 | Inline CSS styling | Using style attributes or ad-hoc classes inside the main component | Place all custom CSS rules inside the `waterStyles` constant in `styles.ts` |

---

## Test Case Specifications

> **⬜ dans la colonne ID : le cas n'est joué par aucun test.** Cinq des dix-sept lignes (`TC-WATER-HISTORY-U-001`, `002` et `IT-WATER-HISTORY-I-001` à `003`) : aucun test ne les porte. Les clics de `TC-WATER-HISTORY-U-001` et de `IT-WATER-HISTORY-I-003` sont pourtant joués, sans leur id, par `tests/characterization/water-card.test.ts` et `water-house.test.ts`. Les douze autres sont jouées par `tests/cards/water_history/sci-fi-water-management-history.test.ts` (lot `water-orphan-ids`, bead `ha-sci-fi-78y.7` : ses ids nus `TC-1201`..`TC-1205` et `IT-1201`..`IT-1205` y sont devenus des ids de cette spec, et ses cas d'historique ont quitté la suite de la carte, `tests/cards/water/sci-fi-water-management.test.ts`, parce que `tests/specs/ids-cas-uniques.test.ts` exige qu'un id de cette spec soit cité depuis `tests/cards/water_history/`).
> Le marqueur est la seule source : `tests/specs/ids-cas-uniques.test.ts` dérive
> l'ensemble des cas non joués de ces marques et refuse l'écart dans les deux
> sens — un cas non marqué que rien ne cite, comme un cas marqué qu'un test porte.

### Unit Tests

| ID | Type | Scenario | Setup / Given | Expected Result |
|---|---|---|---|---|
| TC-WATER-HISTORY-U-001 ⬜ | Unit | Toggling the "Alerts" filter | Click 'Alerts' button with 3 success and 2 warning logs | Only the 2 warning logs are rendered; others hidden |
| TC-WATER-HISTORY-U-002 ⬜ | Unit | Floor change triggers one fetch | `_activeFloorId` (or `entityIds`) changes | the history is fetched exactly once; the sync button then triggers exactly one more |
| TC-WATER-HISTORY-U-003 | Unit | Empty history rendering | `history.logs` holds no entry matching the `filterEntityIds` passed to `_renderHistoryLogs` | Renders text `"Aucun événement enregistré."`. The test MUST pass `filterEntityIds` explicitly: called with no argument the filter set is empty, so the empty state renders whatever `history.logs` holds and the case proves nothing. `_renderHistoryLogs` reads `visibleLogs`, the one filter over `history.logs` |
| TC-WATER-HISTORY-U-004 | Unit | Loading state rendering | `history.loading` is `true`, with `filterEntityIds` passed and `history.logs` non-empty for that filter | Renders the `.log-scanner` loading placeholder and NOT the `.log-timeline` the same `history.logs` would otherwise produce, so a passing assertion must show it wins over present data. The test reads the two elements; it does not read the pulsing animation |
| TC-WATER-HISTORY-U-005 | Unit | Timestamp formatting | `formatTimestamp` is given an ISO string built from a LOCAL-time `Date` (1 June 2026 08:26:35; then 25 December 2026 23:05:00), so the expected text is the same whatever `TZ` the run uses; then the unparseable string `not-a-date` | Returns `01/06 08:26`, then `25/12 23:05`; `not-a-date` returns the fallback `00/00 00:00` and never throws. The brackets of `[DD/MM HH:MM]` are added by the template that wraps this return value, and this test does not read them. The date is part of the format because the card fetches a **7-day** window (`water-history.ts:61`); were that window cut to a single day this MUST return to `HH:MM` (see bead `ha-sci-fi-o5p`). The test MUST assert literals, never re-derive the implementation's own `getDate`/`getMonth`/`padStart` chain — a re-derivation stays green for any format the code picks |
| TC-WATER-HISTORY-U-006 | Unit | Client-side All / Alerts filter on the history | `history.logs` holds a `switch` log `on`, a moisture `sensor` log `on` and a `switch` log `unavailable`; `visibleLogs` is called with the three entity ids under the filter `all`, then `alerts` | 3 entries under `all`; under `alerts` 2, in the order of `history.logs`. `visibleLogs` is what `_renderHistoryLogs` renders; the buttons are clicked in `tests/characterization/water-card.test.ts` and `water-house.test.ts`, which cite no id of this spec |
| TC-WATER-HISTORY-U-007 | Unit | No card-level open state drives the fetch | `hass.callWS` is a counter on a mounted card with `entityIds` set, reset after that floor load; a stray `expanded` property is `false`, then `true` with the update run | The counter stays 0 when `expanded` turns `true`: no accordion-open fetch ([water.md](./water.md) AP "Fetch on accordion open"). The row once pinned the legacy trigger; fix lot `water` removed it (D21, `ha-sci-fi-xrc`) |
| TC-WATER-HISTORY-U-008 | Unit | Timeline rendered when entries match | `history.logs` holds one automation log, `history.loading` is `false`, `filterEntityIds` passed to `_renderHistoryLogs` names that automation | The render holds a `.log-timeline` element and does not contain `"Aucun événement enregistré."` — the counterpart that gives TC-WATER-HISTORY-U-003 its meaning |

### Integration Tests

| ID | Type | Scenario | Setup / Given | Expected Result |
|---|---|---|---|---|
| IT-WATER-HISTORY-I-001 ⬜ | Integration | WebSocket API Call | Fetch the history of an entity list; then again with the recorder call rejecting | `hass.callWS` is first invoked with type `history/history_during_period` and the 7-day `start_time`; on rejection it is invoked with type **logbook/get_events** and the same entity IDs |
| IT-WATER-HISTORY-I-002 ⬜ | Integration | Floor Switch Refresh | `entityIds` array is updated by parent | Logs are cleared and a new history fetch (recorder first, logbook on rejection) is queued for the new floor |
| IT-WATER-HISTORY-I-003 ⬜ | Integration | Filter switching | Filter `alerts` active, then `all` | Only alert logs are rendered under `alerts`, all logs under `all`; there is no third (Warning) filter |
| IT-WATER-HISTORY-I-004 | Integration | Recorder rejects, logbook fallback | `hass.callWS` rejects `history/history_during_period` and resolves any other call with `[]`; `WaterHistory.fetch()` runs with `entityIds` `['switch.valve_1']` | The captured fallback payload has type `logbook/get_events` and `entity_ids` `['switch.valve_1']`. The `start_time` is not asserted here: `tests/characterization/water-history.test.ts` asserts that of the recorder call |
| IT-WATER-HISTORY-I-005 | Integration | Recorder first | `hass.callWS` resolves `{}` to every call; `WaterHistory.fetch()` runs with `entityIds` `['switch.valve_1']` | The payload captured is of type `history/history_during_period` with `entity_ids` `['switch.valve_1']` (the last call captured, the primary one resolving). The `start_time` is not asserted |
| IT-WATER-HISTORY-I-006 | Integration | `entityIds` change refetches | Mounted card; `hass.callWS` is a counter reset after mount; `entityIds` replaced and the update run | The counter is exactly 1 |
| IT-WATER-HISTORY-I-007 | Integration | `_activeFloorId` change refetches | Same set-up, with one water entity on each of two floors; `_activeFloorId` changes from `floor_1` to `floor_2` and the update runs | The counter is exactly 1 |
| IT-WATER-HISTORY-I-008 | Integration | A fetch keeps the old logs while it runs | `history.logs` holds one entry; `WaterHistory.fetch()` is called and not yet awaited | Straight after the synchronous call `history.logs` still holds that entry |
| IT-WATER-HISTORY-I-009 | Integration | `entityIds` follows the floor | `hass` has floor `basement`, area `utility`, and two labelled `water` entities of it: `automation.gestion_chauffe_eau` (no device) and `switch.pump` (device `pump_device`); `_activeFloorId` is `basement` and `willUpdate` runs | `entityIds` equals `['automation.gestion_chauffe_eau', 'switch.pump']`: every water entity of the floor, device-owned ones included, not only the standalone one (the test title says "only standalone"; its assertion says otherwise) |

---

## Known Gaps (where the code departs from water.md or from this spec)

Arbitrage `ha-sci-fi-enr`: [water.md](./water.md) is the reference and the code is meant to follow it. Where the code departs, the spec states the reference behaviour and the gap is a bead, not a rewritten requirement. D12, once withdrawn, came back as a product decision and is resolved by lot `water-offline`. Fix lot `water` closed every other gap (resolved lines below).

| Gap | Code today | Bead |
|---|---|---|
| D12 offline cache and `[ OFFLINE ]` | resolved by lot `water-offline` (bead `ha-sci-fi-8fn3`, the product decision `ha-sci-fi-1k7` tracked): both-fail keeps the cache and sets `history.offline` (in `WaterHistory`, `water-history.ts`) (`:146`), one retry at 5 s; spec [water-offline](../water-offline/spec.md) | `ha-sci-fi-8fn3` |

Resolved by fix lot `water` (`ha-sci-fi-d6nc`, one regression test each in `tests/cards/water/fix-water.test.ts`): D01 the spin targets `sf-icon` (`ha-sci-fi-9vv`), D07 an unlisted floor falls back to the first listed (`ha-sci-fi-rd4`), D15 `_historyLogs` removed, `visibleLogs` is the one log contract (`ha-sci-fi-ijw`), D20 no inline `style=` left (`ha-sci-fi-ln3`), D21 `expanded` removed (`ha-sci-fi-xrc`), D22 malformed rows dropped with a `console.warn` (`ha-sci-fi-5aw`), D23 `_fetchId` incremented on entry (`ha-sci-fi-p5a`), D24 water.md F-WATER-06 amended to six domains (`ha-sci-fi-7kb`).

Resolved by alignment, not by a bead: D16 (the "Warning" filter of IT-003 never existed, removed above), window and endpoint (`ha-sci-fi-o5p`), D14 (TC-WATER-HISTORY-U-005, played since lot `water-orphan-ids`, bead `ha-sci-fi-78y.7`, pins what `formatTimestamp` returns, `DD/MM HH:MM` (`water-log.ts:65`, the `return` at `:73`) with the `00/00 00:00` fallback; the brackets come from the template that wraps it (`:130`) and `tests/characterization/water-card.test.ts` pins them: a row whose time is not one is drawn `[00/00 00:00]` in `.log-time`).

## Without hass

While `this.hass` is undefined the card calls nothing, shows no row and no loading state; the first `hass` brings the entities, and with them the first fetch. The workbench gives its mock `hass` like a dashboard does.

---

## Deep Links

| Reference | Location |
|---|---|
| Base Water Card Spec | [water.md](./water.md#L1) |
| Lovelace Card Spec | [05_cards.md#sci-fi-water-management](../05_cards.md#sci-fi-water-management) |
| Common Styles Spec | [03_base_classes.md#L1](../03_base_classes.md#L1) |
