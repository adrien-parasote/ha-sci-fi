> Document Type: Implementation
> Covers: F-CARD-09 from [tv_card_blueprint.md](../../strategic/tv_card_blueprint.md#q6--features-ordered-by-dependency)  
> Depends on: [Spec 03](../03_base_classes.md#blueprint-coverage), [Spec 04](../04_components.md#blueprint-coverage)  

# Spec 07 — Planet Orbit Exit (TV Card v1.1)

---

## Blueprint Coverage

| Feature ID | Description | Covered here | Covers |
|---|---|---|---|
| F-CARD-09 ↗ | `sci-fi-tv` Custom Card & `sci-fi-tv-editor` — exigence **détenue par** [05_cards.md § Blueprint Coverage](../05_cards.md#blueprint-coverage) ; cette spec la réalise, elle ne la déclare pas | ✅ Full implementation spec of card interface, editor, dynamic dial, and D-pad. | tests/cards/tv/sci-fi-tv.test.ts :: TC-TV-U-701, TC-TV-U-702, TC-TV-U-703, TC-TV-U-704, TC-TV-U-705, TC-TV-U-708, TC-TV-U-709, TC-TV-U-710, TC-TV-U-711, TC-TV-U-712, TC-TV-U-713, IT-TV-I-704 · tests/cards/tv/sci-fi-tv-editor.test.ts :: TC-TV-U-715 |

---

## Assumptions

| # | Assumption | Risk | Validation |
|---|---|---|---|
| 1 | TV entity volume is controlled via the `volume_set` service and `volume_level` attribute (0.0 to 1.0). | Low | Verified via HA docs — standard `media_player` service model — [docs](https://www.home-assistant.io/integrations/media_player/). |
| 2 | Sony Bravia remote command strings are **PascalCase** ("Up", "Down", "Left", "Right", "Confirm", "Back", "Home", "Menu") as accepted by `remote.send_command`. | Medium | Validated via Bravia integration README — PascalCase confirmed. Run `remote.send_command Up` and verify in HA logbook before first deployment. |
| 3 | Hex quick select inputs can trigger `media_player.select_source` service with configured string options. | Low | Verified via HA docs — standard `media_player.select_source` service — [docs](https://www.home-assistant.io/integrations/media_player/#action-media_playerselect_source). |
| 4 | The local workbench HTML file can successfully host and simulate this new card. | Low | Verified via `grep -r workbench dev/` — mock structure confirmed across all existing cards. |

---

## Constraints

| Tier | Examples |
|------|----------|
| **Always do** | Use strict TypeScript types for all config mappings. Maintain HSL color tokens for visual continuity. Use `setPointerCapture(pointerId)` on the SVG element for all pointer drag interactions. Selective rendering via `getRelevantEntities()`. Add `display: block` to `:host` (L059). Use English-only strings as `msg()` source keys (L060). Never add `@state()` on a field not mutated in the same PR (L018 / YAGNI). Use HA `<ha-selector>` for complex Action configuration editing. Maintain strict isolation between `tvState` and `appState` metadata. |
| **Ask first** | Modifying `SciFiBaseCard` interface or common styles in `src/styles/common.ts`. Adding external icon libraries (strictly reuse `sf-icon` caching). Adding new top-level configuration options not defined in `SciFiTVConfig`. |
| **Never do** | Rely on string-parsing for HA action definitions. Bind `pointermove` to `window` instead of the SVG element. Introduce third-party volume slider libraries or canvas gauges. Bypass standard HA `callService` bounds. Hardcode specific Bravia commands without custom action fallbacks. Use `!= null` — always use `!== null && !== undefined` (L024 / `eqeqeq: always`). Use `rem` as CSS fallback values — always use `px` (L058). Target 100% branch coverage on Lit template ternaries — branch target is 90% (L023). Use circular CSS custom property self-references `--x: var(--x, default)` (L057). |

---

## Source Files

| File | What it holds |
|---|---|
| `src/cards/tv/sci-fi-tv.ts` | The card: configuration, assembly, header, status bar, keys, mute button, and every service it calls |
| `src/cards/tv/tv-readings.ts` | What the card reads in Home Assistant (state, volume, what is playing) and the status texts |
| `src/cards/tv/volume-dial.ts` | The volume dial: its geometry, its drawing, and `VolumeDial`, the Lit controller that follows the finger and says when a volume leaves |
| `src/cards/tv/tv-sources.ts` | The usable sources, their names, the active one, and the panel that offers them |

---

## Design System & Visual Tokens

To ensure perfect HUD cyber-deck aesthetics without visual drift:

| Token Name | Value | Purpose |
|---|---|---|
| **--sf-bg** | `hsl(240, 30%, 8%)` | Deep space-deck background |
| **--sf-glow-cyan** | `hsl(190, 100%, 50%)` | Primary active glowing telemetries |
| **--sf-glow-navy** | `hsl(230, 40%, 15%)` | Card borders and button frames |
| **--sf-glow-red** | `hsl(0, 100%, 50%)` | Alert state (Warp core warning / TV off) |
| **--sf-telemetry-border**| `rgba(0, 210, 255, 0.2)` | Concentric radar grid lines |
| **--sf-glow-cyan-active**| `hsl(190, 100%, 70%)` | Hex source button active/pressed state |
| **--sf-bg-active**| `hsl(240, 30%, 15%)` | Hex source button pressed state background |

---

## YAML Config Contract

```typescript
// src/types/config.ts
export interface SciFiTVCustomActions {
  readonly up?: LovelaceAction;
  readonly down?: LovelaceAction;
  readonly left?: LovelaceAction;
  readonly right?: LovelaceAction;
  readonly confirm?: LovelaceAction;
  readonly back?: LovelaceAction;
  readonly home?: LovelaceAction;
  readonly menu?: LovelaceAction;
  readonly power?: LovelaceAction;      // header power button
  readonly volume_mute?: LovelaceAction;// mute button under the dial
  readonly enter?: LovelaceAction;      // read-only alias of `confirm` (ADR-005)
}
```

**`info` is not part of the contract** (fix lot `ui`, O5, bead `ha-sci-fi-ecr`).
No info button was ever rendered and no document promised one: the key could
only hold dead config. It is removed from `SciFiTVCustomActions`. A dashboard
that still carries `custom_actions.info` loads unchanged — the key is ignored
like any unknown key, never rejected — so no saved YAML breaks (ADR-005).

**`enter` is an alias, not a second binding.** The editor wrote `enter` for the
button this card renders as `confirm`, so saved dashboards carry both spellings.
The confirm button reads `confirm ?? enter`; new config is written as `confirm`.
ADR-005 forbids dropping `enter` from the accepted YAML.

**`volume_mute` without a custom action** calls
`media_player.volume_mute` on `volume_entity || entity`, with `is_volume_muted`
set to the negation of the entity's current value — the same service surface the
dial uses for `volume_set`. It is NOT a `remote.send_command` key: `D_PAD_KEYS`
holds the eight D-pad and supplementary commands and nothing else.

```typescript
export interface SciFiTVConfig extends LovelaceCardConfig {
  readonly type: 'custom:sci-fi-tv';
  readonly entity: string;                    // Required: media_player (e.g. media_player.bravia_4k_vh22)
  readonly volume_entity?: string;            // Optional: dedicated entity for volume control
  readonly app_entity?: string;               // Optional: dedicated entity for app casting metadata
  readonly remote_entity?: string;            // Optional: remote (e.g. remote.bravia_4k_vh22)
  readonly name?: string;                     // Optional: Custom spaceship bridge quadrant label
  readonly sources?: readonly (string | (ActionConfig & { name: string }))[]; // Optional: Array of string sources or Lovelace action objects
  readonly custom_actions?: Readonly<SciFiTVCustomActions>; // Optional: per-button Lovelace action overrides
}
```

**Hand-written `sources` and foreign metadata.** An entry that is a number counts as its text; `null`, an empty
text and a `sources` that is no list are ignored. An action object without a `name` shows `Source N`, its place in
the list, and is never the active source by its name. Metadata (`source`, `media_title`, `app_name`, `app_id`,
`media_content_id`) are read as text, a number included: no value of theirs may break the card.

**Custom action key lookup:** `this._config.custom_actions?.[btn as keyof SciFiTVCustomActions]`

**Example YAML:**
```yaml
type: custom:sci-fi-tv
entity: media_player.bravia_4k_vh22
volume_entity: media_player.bravia_soundbar
app_entity: media_player.television
remote_entity: remote.bravia_4k_vh22
custom_actions:
  home:
    action: call-service
    service: script.warp_speed_home
```

---

## Interaction & Math Specifications

### 1. The Orbital Volume Dial (SVG)
* Centered at coordinate `(100, 100)` inside a viewbox `0 0 200 200`.
* Radius `r = 75` (Circumference `C ≈ 471.24`).
* Dashed Arc starts at `-135°` (bottom-left) and ends at `135°` (bottom-right) to leave an opening at the bottom for labels. Active arc matches the `volume_level` (0.0 to 1.0).

* **Zero-volume rendering (TV `on`, `volume_level = 0.0`)**: Render a minimum visible arc of `3°` at the `-135°` start position (never zero-length). Arc color: `--sf-glow-cyan` at `40%` opacity. Display `"0%"` in the dial center label. This is visually distinct from the `off`/`unavailable` state (which uses red/grey).

* **Pointer Capture (PointerEvents) — full formula:**
  1. On `pointerdown` on the SVG track: call `svgElement.setPointerCapture(event.pointerId)`. This routes all subsequent pointer events to the SVG regardless of cursor position (essential for mobile touch drag on HA dashboard).
  2. Bind `pointermove` and `pointerup`/`pointercancel` on the **SVG element itself** (not `window`) — `setPointerCapture` guarantees delivery even when the finger/cursor leaves the element.
  3. Release capture in `pointerup`/`pointercancel` via `svgElement.releasePointerCapture(event.pointerId)`.
  4. A card taken off the page ends the drag (`VolumeDial.hostDisconnected()`): no volume leaves.

* **Coordinate conversion (DOM → SVG viewBox):**
  ```typescript
  // src/cards/tv/volume-dial.ts — VolumeDial._handleDrag()
  const bbox = svgElement.getBoundingClientRect();
  const svgX = ((event.clientX - bbox.left) / bbox.width) * 200;
  const svgY = ((event.clientY - bbox.top) / bbox.height) * 200;
  const cx = 100, cy = 100; // fixed SVG viewBox center
  ```

* **Radial guard** (bead `ha-sci-fi-9zpl`, fix lot `ui` O4): a pointer whose distance to `(cx, cy)` in SVG units is below `55` (inside the inner dashed grid circle, where the volume readout sits) or above `100` (outside the dial ring) is ignored — no `volume_set`, no local volume change. Only the ring drives the volume.

* **Angle normalization + clamp (full formula):**
  ```typescript
  // src/cards/tv/volume-dial.ts — volumeAt()
  const thetaDeg = Math.atan2(svgY - cy, svgX - cx) * (180 / Math.PI);
  // Shift origin: thetaDeg 135° (bottom-left, start of the arc) → 0; 45° (bottom-right, its end) → 270
  const shiftedDeg = (thetaDeg - 135 + 360) % 360;
  // Dead-zone clamp: pointer in bottom gap (270°, 360°) → snap to nearest edge
  const clampedDeg = shiftedDeg > 270 ? (shiftedDeg > 315 ? 0 : 270) : shiftedDeg;
  // Volume level rounded to 2 decimal places
  const volumeLevel = Math.round((clampedDeg / 270) * 100) / 100; // [0.00, 1.00]
  ```

* **Throttle**: `volume_set` service calls throttled to max **once per 80ms** during active drag to prevent flooding the TV WiFi integration. The volume shown when the pointer is released (or cancelled) is always the last one sent: if the throttle kept it back, it leaves at the release, unless the TV went `off`, `unavailable`, `unknown` or away meanwhile.

### 2. Tactical D-Pad
* **Layout**: Standard D-pad cross grid (Up, Left, Confirm, Right, Down) + supplementary buttons row (Back, Home, Menu).
* **Command strings (PascalCase — matches Sony Bravia HA integration):**

| Button | Default `remote.send_command` value | Internal key for `custom_actions` |
|---|---|---|
| Up | `"Up"` | `"up"` |
| Down | `"Down"` | `"down"` |
| Left | `"Left"` | `"left"` |
| Right | `"Right"` | `"right"` |
| Confirm/OK | `"Confirm"` | `"confirm"` |
| Back | `"Back"` | `"back"` |
| Home | `"Home"` | `"home"` |
| Menu | `"Menu"` | `"menu"` |

* **Service Triggers**:
  * Default mode (`remote_entity` defined, no matching key in `custom_actions`):
    * Calls `remote.send_command` with the PascalCase command string from the table above.
  * Custom Action mode: When `this._config.custom_actions?.[btn]` is defined, trigger the action on `@click`. Import `handleAction` from `custom-card-helpers` and pass a synthetic configuration object: `handleAction(this, this.hass, { tap_action: this._config.custom_actions[btn as keyof SciFiTVCustomActions] }, 'tap')`.

### 3. Central Planet Orbiting Satellite
* **Layout**: A small satellite (`r = 2.5`) orbiting along the diagonal ellipse (`rx = 32`, `ry = 6`) rotated by `-25°` centered around the planet body (`r = 18`) at `(100, 100)`.
* **State dependency**: Rendered always. When the TV power state is `off` or `unavailable`, it carries the `.is-off` class, styling it as a dim red standby beacon (`--sf-glow-red`, `opacity: 0.45`).
* **3D Depth Simulation**: To simulate the satellite passing behind the planet, a custom CSS animation (`planet-satellite-orbit-anim` running at `6s linear infinite`) translates it along the unrotated ellipse path:
  * $dx = 32 \cos(\theta)$, $dy = 6 \sin(\theta)$
  * Behind the planet ($\theta$ between $235.8^\circ$ and $304.2^\circ$, or approx $66\%$ to $84\%$ of the animation loop), the satellite is hidden using `visibility: hidden`.
  * Everywhere else (front half and outside the planet sphere's width), the satellite is visible with `visibility: visible`. This decouples depth occlusion from power-state dimming.

---

## Editor Architecture

The `custom:sci-fi-tv-editor` relies exclusively on the components established in Spec 10. It extends `SciFiBaseEditor` and uses localized labels (`this.getLabel()`) for all section headers, accordions, and input elements to support dynamic language switching (e.g. French).

**State loaded from hass:**
- `_mediaPlayers: HassEntity[]` — `Object.values(hass.states).filter(e => e.entity_id.startsWith('media_player.'))`
- `_remotes: HassEntity[]` — `Object.values(hass.states).filter(e => e.entity_id.startsWith('remote.'))`

**Main view sections:**
1. **Entity (Required)**
   - `<sf-editor-dropdown-entity>` for `entity`. Filtered list from `_mediaPlayers`.
2. **Settings (Accordion)**
   - `<sf-editor-input>` for `name` (text, spaceship quadrant label).
   - `<sf-editor-dropdown-entity>` for `volume_entity`. Filtered list from `_mediaPlayers`.
   - `<sf-editor-dropdown-entity>` for `app_entity`. Filtered list from `_mediaPlayers`.
   - `<sf-editor-dropdown-entity>` for `remote_entity`. Filtered list from `_remotes`.
3. **Shortcuts (Accordion)**
   - Uses a new `<sf-editor-source-list>` component. Supports defining arrays of `{ name: string, action: string, service?: string, ... }`.
   - Wraps HA's native action editor.
4. **Custom Actions (Accordion)**
   - Exposes 10 action selectors (`<sf-editor-action>`), one per button the card renders: the D-pad and supplementary buttons (`up`, `down`, `left`, `right`, `confirm`, `back`, `home`, `menu`), the header `power` button and the `volume_mute` button under the dial.
   - A selector is offered only for a button that exists. `info` is not a key of the contract (no button), so it gets no selector; the `confirm` selector shows `confirm ?? enter` so a dashboard saved with the old `enter` spelling still displays its binding.
5. **Action Editor Component (`<sf-editor-action>`)**
   - A wrapper around Home Assistant's native `<ha-selector .selector=${{ action: {} }}>` to ensure 100% compatibility with the Lovelace Action schema.
   - Includes a graceful fallback UI (JSON text area or disabled placeholder) for mock environments where `<ha-selector>` is absent.

**`_update` handler logic:**
Follows the standard `e.detail.id` / `e.detail.value` mapping directly onto the new config object before calling `this._dispatchChange(newConfig)`. For nested objects like `custom_actions`, handles deep merging safely.

---

## Cross-Spec Contracts

### Produces
| Path / Identifier | Format | Schema location | Consumers |
|---|---|---|---|
| `sci-fi-tv` element | Web Component | N/A | Home Assistant Lovelace UI |
| `sci-fi-tv-editor` element | Web Component | N/A | Home Assistant Lovelace UI |

### Consumes
| Path / Identifier | Format | Schema location | Producer |
|---|---|---|---|
| `SciFiBaseCard` | TypeScript Class | [Spec 03](../03_base_classes.md#blueprint-coverage) | base-card.ts |
| `SciFiBaseEditor` | TypeScript Class | [Spec 03](../03_base_classes.md#blueprint-coverage) | base-editor.ts |
| `<sf-icon>` | Lit Component | [Spec 04](../04_components.md#blueprint-coverage) | sf-icon.ts |

### Public Interface
| Type | Identifier | Documented at |
|---|---|---|
| Lit Component | `custom:sci-fi-tv` | This spec |
| Event | `config-changed` | `SciFiBaseEditor` |

### External Invocations
| Type | Invoked | Defined in |
|---|---|---|
| HA Service | `remote.send_command` | Home Assistant Core |
| HA Service | `media_player.volume_set` | Home Assistant Core |
| HA Service | `media_player.select_source` | Home Assistant Core |
| Component | `<ha-selector>` | Home Assistant Frontend |

### Tracked Concepts
| Concept | Status in this spec | Mentioned in |
|---|---|---|
| Hybrid Smart Entity Handling | Implemented for app detection | .agents/learnings/ha_hybrid_tv_entities.md |

---

## Anti-Patterns

| # | Anti-Pattern | Violation | Correct Behavior |
|---|---|---|---|
| 1 | **window event binding for pointer drag** | Binding `pointermove`/`pointerup` on `window` is a fragile workaround. On mobile (touch), `pointercancel` fires when the finger drifts off the SVG and the drag stops mid-gesture. | Use `svgElement.setPointerCapture(event.pointerId)` on `pointerdown`. Bind `pointermove`, `pointerup`, `pointercancel` on the **SVG element** itself. Release capture in `pointerup`/`pointercancel`. Clean up in `disconnectedCallback()`. |
| 2 | **Dynamic script injection for slider libraries** | Importing a third-party gauge or dial library via dynamic `import()` at runtime. | Direct mathematical trigonometry (`Math.atan2`) with DOM→SVG coordinate conversion in pure TypeScript. Keeps bundle `<30KB`. |
| 3 | **Uncontrolled volume service flooding** | Calling `volume_set` on every `pointermove` event without rate-limiting. | Implement time throttling of `80ms` — at most one `volume_set` call per 80ms window during active drag, plus the released value if the throttle kept it back. |
| 4 | **Ignoring disconnected/turn-off states** | Sending commands or rendering an active dial when TV state is `off` or `unavailable`. | Draw the dial in dim grey/red with "OFFLINE" label. Disable all interactive elements (D-pad, hex sources). |
| 5 | **Inline CSS duplicated styles** | Copy-pasting color tokens or layout rules into this card's `styles.ts`. | Extend `SciFiBaseCard` and import shared styles from `common.ts`. |
| 6 | **Uppercase D-pad command strings** | Using `"UP"`, `"DOWN"` etc. — incorrect casing for Bravia integration. | Use PascalCase: `"Up"`, `"Down"`, `"Left"`, `"Right"`, `"Confirm"`, `"Back"`, `"Home"`, `"Menu"` (see Interaction §2 command table). |
| 7 | **Open `Record<string, LovelaceAction>` for custom_actions** | Accepting any string key allows runtime errors when an invalid button name is passed. | Type-narrow to `SciFiTVCustomActions` with 8 explicit optional keys. Use `custom_actions?.[btn as keyof SciFiTVCustomActions]` — TypeScript enforces valid keys at compile time. |

---

## Test Case Specifications

> **⬜ dans la colonne ID : le cas n'est joué par aucun test.** Deux des quarante-neuf lignes : `IT-TV-I-701` (exige le bundle construit) et `IT-TV-I-702` (exige le workbench) ; ni l'une ni l'autre ne tourne sous vitest.
> Le marqueur est la seule source : `tests/specs/ids-cas-uniques.test.ts` dérive
> l'ensemble des cas non joués de ces marques et refuse l'écart dans les deux
> sens — un cas non marqué que rien ne cite, comme un cas marqué qu'un test porte.

| Test ID | Type | Description | Input | Expected Output |
|---|---|---|---|---|
| **TC-TV-U-701** | Unit | Throws error when mandatory `entity` is missing | Config with no `entity` parameter | Throws config validation error |
| **TC-TV-U-702** | Unit | D-pad default remote command uses PascalCase | Click D-pad Up | Calls `remote.send_command` with `"Up"` (not `"UP"`) |
| **TC-TV-U-703** | Unit | Custom actions override default remote commands | D-pad Home click with `custom_actions.home` defined | Triggers custom `tap_action` script — `remote.send_command` not called |
| **TC-TV-U-704** | Unit | Hex grid renders all configured source names | Sources: `['HDMI 1', 'Netflix']` | Renders two quick source hexagons |
| **TC-TV-U-705** | Unit | `getRelevantEntities` returns TV and remote entities | Valid card config | Array of both entity IDs |
| **TC-TV-U-706** | Unit | Angle clamp: pointer in dead-zone snaps to nearest edge | `pointermove` at bottom center (270° shifted) | `volumeLevel = 1.0` (clamped, not NaN / >1.0) |
| **TC-TV-U-707** | Unit | Coordinate conversion: DOM px correctly maps to SVG viewBox | `pointermove` at DOM center of rendered SVG | Computed `svgX ≈ 100`, `svgY ≈ 100` regardless of render size |
| **TC-TV-U-708** | Unit | Orbiting planet satellite is rendered when TV is on | TV state is `'on'` | Planet orbiting satellite element exists in shadowRoot |
| **TC-TV-U-709** | Unit | Orbiting planet satellite is rendered in standby mode when TV is off | TV state is `'off'` | Planet orbiting satellite element exists in shadowRoot and carries `.is-off` (§3) |
| **TC-TV-U-710** | Unit | Renders active application name when media title and source are missing | TV state has `app_name: 'Netflix'` | Right status segment and dial title display `"Netflix"` |
| **TC-TV-U-711** | Unit | Renders active application ID when other metadata is missing | TV state has `app_id: 'com.netflix.ninja'` | Right status segment and dial title display `"com.netflix.ninja"` |
| **TC-TV-U-712** | Unit | Uses app_entity metadata when provided | Config has `app_entity` | Prioritizes `app_entity` metadata over main TV entity for active status |
| **TC-TV-U-713** | Unit | Active source highlighting guarantees single active source | Config has multiple sources overlapping metadata | Only one source gets highlighted, prioritizing `appName` over `mediaTitle` |
| **TC-TV-U-714** | Unit | Editor UI exposes visual actions for custom_actions | Editor initialized with config | Renders 8 `<sf-editor-action>` components |
| **TC-TV-U-715** | Unit | Editor UI handles fallback for ha-selector | Editor rendered in mock environment | Disables action configuration gracefully without crashing |
| **TC-TV-U-716** | Unit | Editor source list update dispatches the new sources | `input-update` on `sf-editor-source-list` with `['HDMI 1', 'Netflix']` | One `config-changed` event whose config has `sources` equal to `['HDMI 1', 'Netflix']` |
| **TC-TV-U-717** | Unit | Editor source list update with an empty list clears sources | Config has `sources: ['HDMI 1']`; `input-update` with `[]` | One `config-changed` event whose config has `sources` undefined |
| **TC-TV-U-718** | Unit | Editor action update sets a custom action | `input-update` on `sf-editor-action[element-id="home"]` with a `navigate` action to `/test` | One `config-changed` event with `custom_actions.home` equal to `{ action: 'navigate', navigation_path: '/test' }` |
| **TC-TV-U-719** | Unit | Editor volume entity change dispatches the new entity | `input-update` on `sf-editor-dropdown-entity[element-id="volume_entity"]` with `media_player.sony_vol` | One `config-changed` event with `volume_entity` equal to `media_player.sony_vol` |
| **TC-TV-U-720** | Unit | Card shows the offline banner when the TV is unavailable | TV entity state `unavailable` | `.offline-banner` exists in shadowRoot |
| **TC-TV-U-721** | Unit | Card shows the offline banner when the TV entity is missing | Configured entity absent from `hass.states` | `.offline-banner` exists in shadowRoot |
| **TC-TV-U-722** | Unit | Power button turns the TV off when it is on | TV state `on`; click `.header-power` | `callService` called with `media_player`, `turn_off`, `{ entity_id }` |
| **TC-TV-U-723** | Unit | Power button turns the TV on when it is off | TV state `off`; click `.header-power` | `callService` called with `media_player`, `turn_on`, `{ entity_id }` |
| **TC-TV-U-724** | Unit | Playing status when the TV is unavailable | TV state `unavailable` | `DISCONNECTED` |
| **TC-TV-U-725** | Unit | Transmission status when the TV is unavailable | TV state `unavailable` | `OFFLINE` |
| **TC-TV-U-726** | Unit | Power button title when the TV is on | `powerButtonTitle(true)` | `Turn Off` |
| **TC-TV-U-727** | Unit | Source hexagon click does nothing when the TV is off | TV state `off`, sources `['Netflix']`; click `.source-hexa` | `callService` not called |
| **TC-TV-U-728** | Unit | Selecting a string source calls `media_player.select_source` | TV on, sources `['HDMI 1']`; click `.source-hexa` | `callService` called with `media_player`, `select_source`, `{ entity_id, source: 'HDMI 1' }` |
| **TC-TV-U-729** | Unit | Selecting a string source targets `volume_entity` when configured | `volume_entity: media_player.sony_vol`, sources `['Netflix']`; click `.source-hexa` | `select_source` called with `entity_id: 'media_player.sony_vol'` and `source: 'Netflix'` |
| **TC-TV-U-730** | Unit | Selecting an object source with `call-service` calls that service | Source `{ action: 'call-service', service: 'media_player.play_media', data }` | `callService` called with `media_player`, `play_media`, and the source `data` |
| **TC-TV-U-731** | Unit | Selecting an object source with `perform-action` calls that service | Source `{ action: 'perform-action', perform_action: 'script.start_netflix', service_data: { room: 'living' } }` | `callService` called with `script`, `start_netflix`, `{ room: 'living' }` |
| **TC-TV-U-732** | Unit | Selecting an object source with `navigate` fires `hass-action` | Source `{ action: 'navigate', navigation_path: '/lovelace/0' }` | `hass-action` event dispatched once |
| **TC-TV-U-733** | Unit | A card taken off the page ends the drag | Dragging; card removed, then put back; pointer moves and leaves | Volume of Home Assistant shown; no further call |
| **TC-TV-U-734** | Unit | Pointer down is ignored when the TV is off | TV state `off`; `pointerdown` on the dial | Pointer not captured; no call |
| **TC-TV-U-735** | Unit | Pointer move with a foreign pointer id is ignored | Dragging with pointer 1 at 50%; `pointermove` from pointer 99 | Dial still shows `50%` |
| **TC-TV-U-736** | Unit | Pointer up with the active pointer id ends the drag | Dragging with pointer 5; `pointerup`, then `pointermove` from pointer 5 | Volume of Home Assistant shown, and kept |
| **TC-TV-U-737** | Unit | `getRelevantEntities` includes `volume_entity` when set | Config with `entity` and `volume_entity` | Result includes both entity ids |
| **TC-TV-U-738** | Unit | Volume display is read from `volume_entity` when present | Main entity volume 0.1, `volume_entity` volume 0.75 | `.dial-value` text is `75%` |
| **TC-TV-U-739** | Unit | Editor action update to `none` removes the custom action | Config has `custom_actions.home`; `input-update` with `{ action: 'none' }` | One `config-changed` event whose config has `custom_actions` undefined |
| **TC-TV-U-740** | Unit | Playing status when the TV is off | TV state `off` | `STANDBY` |
| **TC-TV-U-741** | Unit | Playing status when nothing is known of what plays | TV state `on`, no metadata | `IDLE` |
| **TC-TV-U-742** | Unit | Playing status falls back to the source label | TV state `on`, `source: 'HDMI 2'`, no title nor application | `HDMI 2` |
| **TC-TV-U-743** | Unit | Transmission status when the TV is on | TV state `on` | `ACTIVE` |
| **TC-TV-U-744** | Unit | Transmission status when the TV is off | TV state `off` | `STANDBY` |
| **TC-TV-U-745** | Unit | Power button title when the TV is off | `powerButtonTitle(false)` | `Turn On` |
| **IT-TV-I-701** ⬜ | Integration | Custom elements register correctly in HA registry (non jouable sous vitest : exige le bundle construit) | Load built bundle | Elements `sci-fi-tv` and `sci-fi-tv-editor` exist |
| **IT-TV-I-702** ⬜ | Integration | Workbench — Netflix active mock state renders dial at 35% (non jouable sous vitest : exige le workbench) | Workbench mock state `netflix_active` | Volume dial arc covers 35% of full arc; source label "Netflix" highlighted |
| **IT-TV-I-703** | Integration | Dragging orbital dial calls correct service volume | Pointer dragging to 60% position | Calls `media_player.volume_set` with `volume_level: 0.6` |
| **IT-TV-I-704** | Integration | Volume throttle: 10 rapid `pointermove` events → ≤2 `callService` calls | Fire 10 events over 50ms | `callService` called ≤2 times (80ms throttle window) |

---

## External API Contract

| Service | Official Docs | Format | Status |
|---|---|---|---|
| `remote.send_command` | [HA remote integration](https://www.home-assistant.io/integrations/remote/) | `entity_id: string, command: string` | [unverified — assumed 2026-05-29] PascalCase commands for Bravia. Verify via HA logbook before first HA deployment. |
| `media_player.volume_set` | [HA media_player](https://www.home-assistant.io/integrations/media_player/#action-media_playervolume_set) | `entity_id: string, volume_level: float [0.0–1.0]` | [verified] Standard HA service. |
| `media_player.select_source` | [HA media_player](https://www.home-assistant.io/integrations/media_player/#action-media_playerselect_source) | `entity_id: string, source: string` | [verified] Standard HA service. |

---

## Workbench Mock States

Derive entity IDs verbatim from `yaml backup/` — never invent IDs (L027).

| State Name | `media_player.bravia_4k_vh22` state | Key attributes | `remote.bravia_4k_vh22` state |
|---|---|---|---|
| **tv_off** | `off` | `volume_level: 0.0`, `source: null`, `media_title: null` | `off` |
| **netflix_active** | `on` | `volume_level: 0.35`, `source: 'Netflix'`, `media_title: 'Stranger Things'` | `on` |
| **youtube_active** | `on` | `volume_level: 0.5`, `source: 'YouTube'`, `media_title: 'Tech Review'` | `on` |
| **tv_unavailable** | `unavailable` | — | `unavailable` |

---

## Error Handling

| Error/Failure | Detection | Response | Fallback |
|---|---|---|---|
| Missing `entity` | `setConfig()` guard | Throw validation error | `SciFiBaseCard` handles crash → displays Red Error card |
| Entity `unavailable` | State matches `unavailable` or `unknown` | Draw yellow radar telemetry caution, disable all buttons | Visual alert label "TACTICAL BRIDGE DISCONNECTED" |
| TV Power is `off` | State matches `off` | Dim HUD to `rgba(255, 255, 255, 0.1)`, glow power red; volume arc: 3° minimum at 20% opacity | Standby screen showing offline status |
| `remote.send_command` fails | HA service call `catch` block | `sf-toast` notification — message: "Remote command failed" | Toast UI error overlay; no retry |
