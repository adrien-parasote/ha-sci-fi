# Spec 04 — Shared Components

> Document Type: Implementation
> Covers: Step 4 from [MASTER.md](../MASTER.md#spec-gate-pre-checklist)
> Depends on: [Spec 01](./01_infrastructure.md#L1), [Spec 02](./02_domain_selectors.md#L1), [Spec 03](./03_base_classes.md#L1)

---

## Blueprint Coverage

| Feature ID | Description | Covered here | Covers |
|---|---|---|---|
| F-COMP-01 | `sf-icon` — cache encapsulé | ✅ `sf-icon.ts` + `icon-cache.ts` | tests/components/icon-cache.test.ts :: TC-401, TC-403, IT-401 |
| F-COMP-02 | `sf-radiator` — one card-private Lit element | ✅ `src/cards/climates/sf-radiator.ts` — a single `@customElement`, deliberately kept whole (see [§ `sf-radiator` — one element on purpose](#sf-radiator--one-element-on-purpose)). Relocated out of `src/components/` by ADR-017 (single consumer). | tests/cards/climates/sf-radiator.test.ts :: TC-404, IT-402 |
| F-COMP-03 | Shared components migrated TypeScript | ✅ `sf-toggle-switch` (`src/components/sf-toggle-switch/`) et `sf-editor-accordion` (`src/components/editor-inputs/`). ⬜ Aucun composant `sf-tabs` n'existe : le mot n'apparaît dans `src/` que comme classes CSS (`sci-fi-vacuum-editor.ts`, `styles/editor-common.ts`). | tests/components/sf-toggle-switch/sf-toggle-switch.test.ts :: TC-405 |
| F-COMP-04 | Iconset custom fallback | ✅ `sf-icon.ts` fallback | tests/components/sf-icon/sf-icon.test.ts :: TC-402 · tests/components/sf-icon/sci-icon.test.ts :: TC-406 |
| F-COMP-05 | `sci-icon` public element | ✅ `sci-icon.ts` — global `<sci-icon>` usable in any HA card | tests/components/sf-icon/sci-icon.test.ts :: TC-406 |
| F-COMP-06 | HA icon-picker integration | ✅ `sf-iconset.ts` — `window.customIcons.sci.getIconList()` + `getIcon()` | tests/components/sf-icon/sf-iconset.test.ts :: TC-407, TC-408 |

---

## File Tree

> **ADR-017 — membership rule.** `src/components/` holds components with **two
> or more consumers**. A component used by a single card lives in that card's
> directory (`src/cards/<card>/`), not here. This is what makes the
> `components ↛ cards` boundary in `.sentrux/rules.toml` meaningful.

```
src/
└── components/
    ├── sf-icon/
    │   ├── sf-icon.ts              Icon rendering element (internal, used by sci-fi cards)
    │   ├── sci-icon.ts             Public-facing <sci-icon> element (usable in any HA card)
    │   ├── sf-iconset.ts           Registers sci: namespace via window.customIconsets (ha-icon)
    │   │                           + window.customIcons.sci with getIconList()/getIcon() (ha-icon-picker)
    │   ├── icon-cache.ts           idb-keyval icon cache (in-memory + IndexedDB)
    │   └── data/
    │       ├── sf-icons.ts         Custom static SVG path strings
    │       └── sf-weather-icons.ts Animated weather SVG TemplateResults
    ├── sf-toggle-switch/
    │   └── sf-toggle-switch.ts     Custom switch component
    ├── buttons/
    │   ├── sf-button.ts            Base action button
    │   ├── sf-button-card.ts       Card-styled button
    │   └── sf-button-card-select.ts Card-styled select button
    ├── editor-inputs/              Editor field components (see Spec 10)
    │   ├── sf-editor-accordion.ts      sf-editor-action.ts
    │   ├── sf-editor-chips.ts          sf-editor-color-picker.ts
    │   ├── sf-editor-dropdown.ts       sf-editor-dropdown-entity.ts
    │   ├── sf-editor-dropdown-icon.ts  sf-editor-input.ts
    │   ├── sf-editor-multi-entity.ts   sf-editor-slider.ts
    │   └── sf-editor-source-list.ts
    ├── nav-hexa.ts                 Hexagon of the floor navigation, a template (lights + water)
    ├── sf-circle-progress-bar.ts   Circular progress indicator
    ├── sf-dropdown.ts              Generic dropdown
    ├── sf-hexa-row.ts              Hexagonal tile row
    ├── sf-hexa-tile.ts             Hexagonal tile
    ├── sf-stack-bar.ts             Stacked bar display
    ├── sf-toast.ts                 Global toast element
    └── sf-wheel.ts                 Radial dial (stove + vehicles — stays shared)
```

Relocated by ADR-017 (single-consumer components):

| File | Was | Now | Sole consumer |
|---|---|---|---|
| `sf-landspeeder.ts` | `src/components/` | `src/cards/vehicles/` | vehicles card |
| `vehicle_const.ts` | `src/components/` | `src/cards/vehicles/` | vehicles card |
| `sf-radiator.ts` | `src/components/` | `src/cards/climates/` | climates card |
| `sf-stove-image.ts` | `src/components/` | `src/cards/stove/` | stove card |

### `sf-radiator` — one element on purpose

Earlier revisions of this spec announced `sf-radiator` as four sub-components
living in an `sf-radiator/` directory. That directory was never created and
those four elements were never written: the line described an intention, not a
structure that was later lost. The shipped and specified form is **one Lit
element in one file** — `src/cards/climates/sf-radiator.ts`, with its inline SVG
asset already carved off into `radiator-svg.ts` by ADR-017 step 7.

Why it stays whole:

- **Nothing in the file is complaining.** 427 lines, of which ~128 are the
  `static styles` CSS block. The eleven members are small — the longest,
  `__select`, is 48 lines against a `max_fn_lines` ceiling of 100, and
  `check_rules` reports no `max_fn_lines` or `max_cc` violation here. Splitting
  would be a reaction to a line count, not to a measured complexity signal.
- **It would undo ADR-017.** Four extra custom elements mean four shadow roots,
  four tag registrations and four import edges — for widgets whose only consumer
  is the radiator itself. Co-locating single-consumer artefacts with their card
  is precisely the coupling ADR-017 removed; re-splitting a card-private
  component into more card-private components contradicts that decision.
- **The genuinely reusable widget is already out.** The temperature selector is
  `sf-wheel` in `src/components/`, shared with stove and vehicles. What remains
  in `sf-radiator` is climate-specific glue: preset/HVAC option building, label
  mapping and the three `change-*` events. None of it has a second consumer.

Sub-components are the right answer when a widget earns a second consumer, or
when a method stops fitting in a screen. Neither is true here; the split is not
deferred work, it is a rejected option.

---

## Assumptions

| ID | Assumption | Risk | Validation |
|---|---|---|---|
| 1 | `idb-keyval` is supported in browser local databases | Low | → Run IndexDB inspection inside active browser developer tools |
| 2 | `window.customIcons['sf']` is registered before render | Medium | → Run console log verification check for customIcons during load |
| 3 | Shadow DOM prevents CSS leaks into shared components — **except `sf-icon` and `sci-icon`**, which render in the light DOM on purpose (`createRenderRoot` returns `this`, defined once in `SfIcon`); their only outside styling surface is the host tag and `--icon-width/-height/-color` ([icon-contract FR-4](./icon-contract/spec.md)) | Medium | → TC-ICC-U-04 pins the set of light-DOM components to `sf-icon.ts` |

---

## Cross-Spec Contracts
 ### Produces
| Artefact | Consumer | Description |
|---|---|---|
| `sf-icon` | Spec 05 | Rendering MDI or custom package icons |
| `sf-toggle-switch` | Spec 05 | Shared styled switch component |
| `sf-wheel` | Spec 05 | Radial dial — stove + vehicles + climates. Goes round at both ends unless `no-wrap` is set |

 ### Consumes
| Artefact | Provider | Description |
|---|---|---|
| `types/ha.ts` | Spec 02 | EXT HA type definitions |
| `sciFiCommonStyles` | Spec 03 | Styling theme tokens |

 ### Public Interface
| Element | Consumed by | Description |
|---|---|---|
| `<sf-icon>` | Lovelace Cards (internal) | Resolves and displays SVGs from package or MDI |
| `<sci-icon>` | Any HA component or card | Public-facing icon element — a subclass of `<sf-icon>` that only changes the tag name, the svg class (`sci-icon`) and the console warning prefix (`[sci-icon]`); stable public tag name. Supports `sci:`, `sf:`, `mdi:` prefixes and `--icon-width`, `--icon-height`, `--icon-color` CSS custom properties |
| `<sf-toggle-switch>` | Card Editors | Toggles switch boolean configurations |

> `<sf-radiator>` and `<sf-landspeeder>` were listed here as shared public
> interfaces. They have exactly one consumer each and are card-private as of
> ADR-017 — see Spec 05 § Climates / Vehicles.

### Shared buttons and keyboard access

`sf-button`, `sf-button-card` and `sf-button-card-select` each draw one native `<button type="button">`
in their shadow root (`delegatesFocus`), reset by `src/styles/bare-button.ts`. Focus, Enter, Space and
`disabled` are the browser's.

| Property | On | Effect |
|---|---|---|
| `label` | the three buttons | Name for a screen reader, and tooltip. Not drawn. **Required on every `sf-button`**, which draws only an icon. On the card buttons it is optional: without it the drawn title and text name the button, with it the name is `label: text` |
| `current` | the three buttons | `aria-current="true"` — the button of the element shown, among a set |
| `disabled` | the three buttons | Native `disabled`: out of the Tab order, no event |

- **A held key acts once.** `preventHeldEnter` (`sf-button.ts`) ignores the repeats of a held Enter;
  the hexagons drawn as native buttons (`sf-hexa-row`, `nav-hexa.ts`, the TV card, the weather tile) use it too.
- **`sf-button-card-select`** opens a `role="menu"` list; the button carries `aria-haspopup="menu"` and
  `aria-expanded`. Opening moves the focus to the first item. Arrow Up/Down go round, Home/End go to the ends,
  Enter/Space choose, Escape closes and gives the focus back to the button, Tab closes and moves on. Pressing
  the button of an open list closes it without choosing. The list also closes when its choices change or when
  the button is disabled.
- **`sf-hexa-row`** draws one `<button>` per `HexaCell`. `HexaCell.name` is required: it is the name and the
  tooltip of the cell. The selected cell carries `aria-current`.
- **`sf-wheel`** names its arrows `label: Increase` and `label: Decrease`; without `label`, `text` is used.
  `label` is for a wheel that draws no `text`.
- **No decorated property name starts with `__`**: the production build renames those, and the property then
  stops triggering a render. `tests/infrastructure.test.ts` refuses one.

### HA Icon Picker API

`sf-iconset.ts` registers two objects on `window`:

| Object | Key | Purpose |
|---|---|---|
| `window.customIconsets['sci']` | `sci` | Used by `<ha-icon icon="sci:name">` — returns `{ path, viewBox }` for direct resolution |
| `window.customIcons['sci']` | `sci` | Used by `<ha-icon-picker>` search — exposes `getIcon(name)` and `getIconList()` |

**`getIconList()` contract:** `() => Promise<{name: string, keywords?: string[]}[]>`
- Returns the 28 static `sci:` icon names (the keys of `data/sf-icons.ts`, exported as `STATIC_ICON_NAMES`). The 46 animated weather icons are NOT listed: HA draws a `path`, an animation is a template; they stay renderable through `<sf-icon>`/`<sci-icon>` ([icon-contract FR-1, FR-2](./icon-contract/spec.md))
- Non-enumerable on the map (does not pollute icon path lookups in `sf-icon.ts`)

**`getIcon(name)` contract:** `(name: string) => Promise<{ path: string; viewBox: string }>`
- Used by HA to preview an icon before selection. Resolves the 28 static icons only; any other name (weather, unknown) returns `{ path: '', viewBox: '0 0 24 24' }` on the picker and `''` plus a logged error on `customIconsets.sci`

---

## Anti-Patterns

| # | Anti-Pattern | Violation | Correct Behavior |
|---|---|---|---|
| 1 | Heavy SVG requests | Fetch MDI icon from external CDN on every render | Query `icon-cache.ts` module-level Map first; in live HA environment (if `<ha-icon>` custom element is registered), directly bypass the deprecated `'mdi'` WebSocket registry call and render `<ha-icon .icon="${this.icon}"></ha-icon>` natively — **never unpkg/jsdelivr CDN** (breaks offline HA) |
| 2 | Hardcoded CDN URL | `fetch('https://unpkg.com/@mdi/svg/...')` | Use HA native registry or local HACS file path 'hacsfiles/ha-sci-fi/icons/' — see CRITICAL-01 |
| 3 | Component styles leak | Global stylesheet inclusion | Define elements within scoped Lit Shadow DOM — declared exception: `sf-icon` / `sci-icon` render in the light DOM (see Assumption 3, TC-ICC-U-04) |
| 4 | Manual event dispatching | Mutating card config values | Dispatch standard custom element events with `composed: true` |
| 5 | Fetch flood in incognito | IndexedDB blocks in private window — fetching on every render with no rate limit | Use in-memory `Map` as volatile fallback cache; concurrent fetches are bounded by construction (all MDI lookups of one connection share ONE `frontend/get_icons` request, so ≤ 1 in flight ≤ 5). Caveats: the bound is per `connection` object, concerns only the path where no `ha-icon` is registered, and a failed request deletes its cached promise so the next render retries — TC-ICC-U-06, see MEDIUM-03 |
| 6 | `window.customIcons` overwrite | `window.customIcons.sf = sfIconset` (direct assignment) | Merge defensively: `window.customIcons.sf = { ...window.customIcons.sf, ...sfIconset }` |
| 7 | Attribute binding for dynamic icons | `icon="${expression}"` (HTML attribute) for a dynamic value | Use `.icon="${expression}"` (property binding) — Lit attribute binding does NOT reflect updates after first render. Dynamic values (ternary expressions, variables) MUST use property binding `.icon=` to trigger `willUpdate()` on change |
| 8 | **Missing `:host { display: block }`** | Omitting `display: block` on `:host` in any LitElement component | All `sf-*` custom elements have `display: inline` by default (HTML spec). `margin: auto` and flex/grid centering silently fail. Add `:host { display: block; }` as the FIRST rule in every component's `styles.ts`. (L059) |

---

## Test Case Specifications

| Test ID | Type | Description | Input | Expected Output |
|---|---|---|---|---|
| TC-401 | Unit | sf-icon checks customIcons first | Custom icon request | Renders custom path from window |
| TC-402 | Unit | sf-icon checks native MDI next | MDI icon request | Renders native path from database |
| TC-403 | Unit | icon-cache saves icons successfully | Fetch and cache request | Stores SVG in idb-keyval cache |
| TC-404 | Unit | sf-radiator compiles correctly | Active climate configuration | Renders the radiator SVG, one `sf-wheel` and the two `sf-button-card-select` — **moved to Spec 05 § Climates** (component relocated by ADR-017); test lives in `tests/cards/climates/sf-radiator.test.ts` |
| TC-405 | Unit | sf-toggle-switch dispatch events | Click active element | Dispatches custom change event |
| TC-406 | Unit | sci-icon mirrors sf-icon API | sci: / sf: / mdi: icon | Renders correctly for each prefix |
| TC-407 | Unit | getIconList() returns all static sci: icons | Call getIconList() | Returns exactly the 28 names of `STATIC_ICON_NAMES`, none of the 46 weather names (TC-ICC-U-02) |
| TC-408 | Unit | getIcon() returns path+viewBox | Call getIcon('stove') | Returns `{ path: string (non-empty), viewBox: '0 0 24 24' }`; a weather name returns the unknown-icon result (TC-ICC-U-01) |
| IT-401 | Integration | Icon cache hit avoids server queries | Load cached icon again | Loads from DB without fetch requests |
| IT-402 | Integration | Radiator buttons update HA states | Click radiator buttons | Dispatches climate service call event |
| IT-403 | Integration | Components render on state update | Modify entity state | Component updates view immediately |

---

## Error Handling

| Error | Detection | Response | Fallback |
|---|---|---|---|
| Icon not in HA registry | `<ha-icon>` fail or `resolveIcon` returns `ICON_NOT_FOUND` | Log warning, render nothing | Render `mdi:help-circle` placeholder icon |
| IndexedDB blocked (incognito) | `idb-keyval` `get()`/`set()` throws `DOMException` | Catch, log warning: `[sf-icon] IndexedDB unavailable, using in-memory fallback` | Use module-level `Map` as volatile fallback cache |
| Icon fetch fails entirely | Network error or 404 | Catch, warn | `nothing` rendered — no crash |
| Weather name asked of the `ha-icon` picker-form route (`window.customIcons.sci.getIcon`) | Name is not a static icon | Returns `{ path: '', viewBox: '0 0 24 24' }`, no log; `customIconsets.sci` returns `''` and logs `[sf-iconset] Icon "sci:<name>" not available` | `<sf-icon>` still renders the animation (icon-contract FR-1, FR-1.1, TC-ICC-U-01) |
| Event dispatch error | Event bubbling fails | Let browser log stack trace | Prevent default, execute safe error boundary catch |
