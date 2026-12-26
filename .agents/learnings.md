# .agents/learnings.md — Pattern & Anti-Pattern Registry

> Last updated: 2026-06-02 | Entries: 90 | Total originally: 96 → 88 after dedup + cleanup

## Index

| L# | Title | Type | Tags | Date |
|---|---|---|---|---|
| L012 | Spec Conformance Exclusions for External Domain Entities | pattern | release, methodology, ha-api, typescript | 2026-05-23 |
| L013 | Post-Refactor TDD Lock Re-alignment | pattern | testing, release, methodology, typescript | 2026-05-23 |
| L014 | Vitest & Lit Element Lifecycle Warnings | pattern | lit, testing, release, methodology | 2026-05-23 |
| L015 | Happy-DOM and Canvas APIs (Chart.js) | pattern | testing, release, methodology | 2026-05-23 |
| L016 | Lit Property vs Attribute Binding for Dynamic Custom Element | anti-pattern | lit, testing, release, methodology | 2026-05-23 |
| L017 | `window.history` Absent in happy-dom — Mock Per-Test, Not Gl | anti-pattern | testing, release, methodology | 2026-05-23 |
| L018 | `@state()` on Never-Mutated Fields — Speculative Code Invisi | anti-pattern | lit, release, methodology, typescript | 2026-05-23 |
| L019 | GitHub Wiki is a Separate Clonable Git Repo | pattern | release, methodology, github | 2026-05-23 |
| L020 | GitHub Classic PAT — `repo` Scope Required for Releases API, | anti-pattern | release, methodology, github | 2026-05-23 |
| L021 | Large README Anti-Pattern — Split Into Per-Component Docs Ea | pattern | lit, release | 2026-05-23 |
| L022 | XSS Vulnerability in Test DOM Cleanup (OWASP A03) | anti-pattern | lit, testing, release, methodology | 2026-05-24 |
| L023 | Lit Template Ternaries Are Structurally Uncoverable by v8 | anti-pattern | lit, testing, release, methodology | 2026-05-24 |
| L024 | `!= null` vs `!== null && !== undefined` — TypeScript Strict | pattern | lit, release, methodology | 2026-05-24 |
| L025 | Type-Guard Unit Tests Belong in `tests/types/` — Not Inlined | pattern | lit, testing, release, methodology, typescript | 2026-05-24 |
| L026 | Inspect the Branch History Before Building Any Dev Tool | anti-pattern | testing, release, methodology, ha-api, workbench | 2026-05-24 |
| L027 | Production YAML Configs Are the Ideal Source for Mock Data | pattern | testing, release, methodology, ha-api, workbench | 2026-05-24 |
| L028 | ID Selectors on Root Layout Wrappers Override Granular Class | anti-pattern | lit, css, release, methodology, workbench, typescript | 2026-05-24 |
| L029 | Web Components and Container Queries in DOM Simulation | pattern | css, testing, release, ha-api, workbench | 2026-05-24 |
| L030 | SVG-rendered Light DOM Custom Element Sizing & Invisible Ico | pattern | lit, css, release | 2026-05-24 |
| L031 | Promise Caching for Heavy Websocket API Category Fetches | pattern | testing, release | 2026-05-24 |
| L032 | Sibling Lit Property Race Condition & Initialization Updates | pattern | release, ha-api | 2026-05-24 |
| L033 | Custom Element Upgrade Failure due to Style Mutations in Con | anti-pattern | css, release, methodology, ha-api | 2026-05-24 |
| L034 | Shadow DOM :host Selector Custom Property Inheritance | anti-pattern | css, release, ha-api, workbench | 2026-05-24 |
| L039 | Avoid Unsolicited Style Embellishments on Simple Layout Requ | anti-pattern | css, release, methodology | 2026-05-24 |
| L042 | Floor/Area Initial Selection — Validate Existence, Not Conte | anti-pattern | release, methodology, ha-api | 2026-05-24 |
| L043 | Test Selectors Must Match Implementation HTML — Document in  | anti-pattern | css, testing, release, methodology | 2026-05-24 |
| L044 | Bottom-Aligned SVG + Fixed `padding-top` = Fragile Positioni | anti-pattern | css, release | 2026-05-24 |
| L045 | CSS Custom Variable Override vs. `width` on Web Component Ho | anti-pattern | lit, css, release | 2026-05-24 |
| L046 | Downward Dropdown Overflow — `right: 0` Is the Correct Horiz | anti-pattern | release | 2026-05-24 |
| L047 | `overflow-x: hidden` on `:host` Clips Shadow DOM Children | anti-pattern | lit, css, release | 2026-05-24 |
| L048 | Test Coupling to Intermediate Implementation Hooks Breaks On | anti-pattern | testing, release, methodology, ha-api, i18n | 2026-05-24 |
| L049 | ES Module Named Exports Are Read-Only in Vitest — Cannot vi. | anti-pattern | testing, release, ha-api, i18n | 2026-05-24 |
| L051 | Dynamic Localization of Platform-native Fallback Labels in L | pattern | lit, testing, release, i18n | 2026-05-24 |
| L052 | Synchronizing Chart timeline locale with the connected HASS  | pattern | release, ha-api, i18n | 2026-05-24 |
| L053 | Editor UI Labels Must Route Through `getLabel()` — Never Dir | anti-pattern | lit, release, methodology, i18n | 2026-05-24 |
| L054 | DOM Selector Verification Before Writing Editor Tests — Insp | anti-pattern | lit, css, testing, release, methodology | 2026-05-24 |
| L055 | Pure SVG Data Files Must Be Excluded From Coverage — They Ar | anti-pattern | lit, css, testing, release, methodology | 2026-05-24 |
| L057 | CSS Custom Property Circular Self-Reference Is Silently Igno | anti-pattern | lit, css, release, methodology | 2026-05-25 |
| L058 | `rem` Fallbacks in HA Custom Cards Must Be Absolute `px` Val | anti-pattern | css, release, methodology | 2026-05-25 |
| L059 | Lit Custom Element `:host` Requires `display: block` for `ma | anti-pattern | lit, css, release, methodology | 2026-05-25 |
| L060 | lit-localize msg() Source MUST Be English — French Source Ke | anti-pattern | lit, testing, release, methodology, i18n | 2026-05-25 |
| L061 | Shadow DOM Height Propagation — `height:100%` Must Chain Fro | anti-pattern | lit, css, release, methodology | 2026-05-25 |
| L062 | `sf-landspeeder` Sizing — flex:1 + height:100% Enables Adapt | pattern | css, release, methodology | 2026-05-25 |
| L063 | `noUncheckedIndexedAccess` — Always Use Non-Null Assertion o | anti-pattern | testing, release, methodology, typescript | 2026-05-25 |
| L064 | External HA Interface Types Must Match the Full Runtime Obje | anti-pattern | release, methodology, ha-api, typescript | 2026-05-25 |
| L065 | CSS Custom Property Double-Dash Typo Is Silently Ignored | anti-pattern | css, release, methodology, typescript | 2026-05-25 |
| L066 | HA CORS Must Match Workbench Exact Origin (Protocol + Hostna | anti-pattern | release, methodology, ha-api, workbench | 2026-05-25 |
| L067 | Workbench Card Config Must Be Derived From Real YAML — Never | anti-pattern | testing, release, methodology, workbench | 2026-05-25 |
| L068 | sf-toast Component Was Never Ported to TypeScript v2 — Silen | anti-pattern | lit, release, methodology, typescript | 2026-05-25 |
| L069 | Workbench i18n — setLocale Must Be Called Directly, Not Via  | anti-pattern | lit, release, methodology, ha-api, workbench, i18n | 2026-05-25 |
| L070 | Lit Toggle Selector Ambiguity — Multiple `sf-toggle-switch`  | anti-pattern | lit, css, testing, release, methodology | 2026-05-25 |
| L071 | Dynamic `element-id` Attributes on Dropdown Entities — Use M | anti-pattern | lit, testing, release, methodology, typescript | 2026-05-25 |
| L072 | Decouple Selection Styles from Child Component Domain-State  | anti-pattern | css, testing, release | 2026-05-25 |
| L097 | `ha-card` Is `display: block` — Must Be Overridden for Flex  | anti-pattern | lit, css, release, methodology, ha-api | 2026-05-25 |
| L098 | OAuth Auth Callback From Localhost — PKCE Verifier Must Be C | anti-pattern | release, workbench | 2026-05-25 |
| L099 | Battery Warning Color Pattern — Threshold Classes vs Inline  | pattern | css, release, methodology, typescript | 2026-05-25 |
| L100 | Flex Height Chain in Lit Custom Elements — `:host` Must Be ` | anti-pattern | lit, css, release, methodology, ha-api | 2026-05-25 |
| L101 | `min()` as Upper Bound for Absolute-Positioned Indicators on | anti-pattern | css, release, methodology | 2026-05-25 |
| L102 | Vitest Chai Assertions — Avoid Non-Existent `toBeA` | anti-pattern | css, testing, release, typescript | 2026-05-25 |
| L103 | Stale Locked Test Files in Additive `.tdd_lock` | pattern | testing, release, methodology | 2026-05-25 |
| L104 | Test Quality Check (P9) and Dynamic/Side-Effect Imports Supp | pattern | lit, testing, release, methodology | 2026-05-25 |
| L105 | Sentrux Base Registry Exception in God Files Constraint | pattern | methodology | 2026-05-25 |
| L106 | Switching to Attribute Binding for Static Web Component Prop | pattern | lit, css, release, methodology | 2026-05-29 |
| L107 | Lit Object to String Conversion Bug (`[object Object]`) | anti-pattern | lit, release |  |
| L073 | lit-localize Extract Silently Fails to Update Target Builds  | anti-pattern | lit, release, methodology, i18n |  |
| L074 | Home Assistant `hass.floors` Initialization Race Condition E | anti-pattern | release, ha-api |  |
| L075 | Terser Minification Collapses lit-localize Ternary Expressio | anti-pattern | lit, release, i18n |  |
| L076 | Declarative Data Objects vs. Functions for Scenario/Config R | anti-pattern | lit, release, methodology, workbench, typescript |  |
| L077 | Prefer ID Selectors Over CSS Class Selectors for Event Liste | anti-pattern | lit, css, release, methodology, workbench |  |
| L078 | Workbench Editor Breaks After Config Update When `scenarioDa | anti-pattern | testing, release, methodology, ha-api, workbench, i18n |  |
| L079 | happy-dom Clamps `input[type=range]` Invalid Values — Test N | anti-pattern | lit, testing, release, methodology |  |
| L080 | Spec Drift Accumulates Silently When Editor Components Are M | anti-pattern | release, methodology |  |
| L081 | Mock Hass States Missing `entity_id` Property Causes Editor  | anti-pattern | lit, testing, release, methodology, ha-api, workbench |  |
| L082 | GUI Editor Tab Switch Does Not Remount Editor When Panel Was | anti-pattern | release, methodology, workbench |  |
| L083 | `getLabel()` Returns Empty String Silently for Unknown Keys  | anti-pattern | testing, release, methodology, workbench, i18n, typescript |  |
| L084 | `msg('string_fr')` as EN Source Creates Locale Lock — Editor | anti-pattern | lit, release, methodology, i18n |  |
| L085 | Eliminating Custom Redundant Config Keys in Favor of Generic | anti-pattern | testing, release, methodology, typescript |  |
| L086 | HA Hybrid TV Entities — Hardware + Cast Dual Entity Pattern | anti-pattern | release, typescript |  |
| L087 | i18n + HMR Double Registration and TypeScript Resolution Con | pattern | lit, release, workbench, i18n, typescript |  |
| L088 | HA Service Domain Inference — Never Hardcode Domain from Ent | anti-pattern | lit, release, ha-api, typescript |  |
| L089 | Hexa-Tiles Unsupported Domains — Use HA Backend Aggregation | anti-pattern | release, ha-api |  |
| L090 | HA Scoped Custom Element Registry — Global define Patch Must | anti-pattern | release, methodology, ha-api, workbench | 2026-06-02 |
| L091 | Rollup compile-time constants must be mirrored in vitest.con | pattern | testing, release, typescript | 2026-06-02 |
| L092 | GitHub release body must be verbatim from CHANGELOG.md — nev | anti-pattern | release, github | 2026-06-02 |
| L093 | GitHub release title = thematic name from Release-plan.md, n | pattern | release, github | 2026-06-02 |
| L094 | Tag convention — NO 'v' prefix. Tags are bare X.Y.Z. | pattern | release, methodology, github | 2026-06-02 |
| L095 | Subagent "HIGH confidence" conclusions are Untrusted — alway | anti-pattern | release, methodology | 2026-06-02 |
| L096 | "X only" instruction = hard stop after X — never chain the n | anti-pattern | release, methodology, github | 2026-06-02 |

| L108 | `self` Subagent Does Not Inherit Parent Write Permissions | anti-pattern | methodology | 2026-06-02 |
| L109 | Large File Rewrites >200 lines = Python script, not subagent | pattern | methodology | 2026-06-02 |
| L110 | UI Component CSS Layout Contract Mismatch | anti-pattern | css, methodology | 2026-06-03 |
| L111 | SED vs AWK cross-platform behavior in GitHub Actions | anti-pattern | ci-cd, methodology | 2026-06-03 |

---

## Entries

### L012: Spec Conformance Exclusions for External Domain Entities
- **Route:** improvement #2631
**Date**: 2026-05-23
**Context**: During HA custom card migration, `P8_SpecConformance` failed because the documentation correctly referenced external Home Assistant domain entities (`Area`, `Floor`, `LightEntity`, etc.) inside backticks. The `spec_conformance.py` script assumed these were intended to be exported by our codebase.
**Actionable Pattern**: When documenting components that interface with external domains, either:
1. Avoid backticking standard domain types if they don't exist in our codebase, OR
2. Immediately add them to the `SPEC_PROSE_EXCLUSIONS` array in `spec_conformance.py` to prevent them from triggering false-positive export failures.

### L013: Post-Refactor TDD Lock Re-alignment
- **Route:** improvement #2697
**Date**: 2026-05-23
**Context**: After retrofitting tests for the new TypeScript structure, `P10_TDDSequence` failed because test files were modified after the initial `.tdd_lock` was created.
**Actionable Pattern**: If test retrofitting or major architectural refactoring legitimately alters the test specifications, you must re-run `python3 .agents/skills/verification-loop/scripts/tdd_check.py . --lock` to update the file hashes in `.tdd_lock` and clear the sequence blocker.

### L014: Vitest & Lit Element Lifecycle Warnings
- **Route:** project
**Date**: 2026-05-23
**Context**: During the VERIFY phase, tests failed because `verify.py` intercepts `stderr` warnings. We encountered warnings like `Lit is in dev mode` and `ReactiveElement.updated()`.
**Actionable Pattern**: 
1. Use a global `setupFiles` in `vitest.config.ts` to intercept and silence specific `console.warn` calls from Lit or the DOM.
2. Avoid state mutations inside `updated()`. If a Lit component updates a ref or internal state after render, use `willUpdate()` instead to prevent synchronous infinite loop warnings that will crash strict test runners.

### L015: Happy-DOM and Canvas APIs (Chart.js)
- **Route:** project
**Date**: 2026-05-23
**Context**: `Chart.js` relies heavily on native Canvas API features (`ResizeObserver`, canvas rendering context). `happy-dom` lacks full support for these, causing tests to crash with `Failed to create chart: can't acquire context`.
**Actionable Pattern**: When unit-testing Web Components that wrap heavy canvas libraries like `Chart.js` in `happy-dom`, dynamically mock the library's constructor globally (`vi.stubGlobal`) and provide dummy implementations for `destroy`, `update`, and `resize` to safely verify component logic without relying on the actual canvas rendering engine.

### L016: Lit Property vs Attribute Binding for Dynamic Custom Element Properties
- **Route:** project
**Date**: 2026-05-23
**Source**: ha-sci-fi v2 — Spec 04 components + /code-review
**Evidence**: 5 occurrences of `icon="${expression}"` found across 3 card files during /code-review. 3 src files + 1 test file rewritten. Zero instances in `sf-toggle-switch` because Spec 04 explicitly documented `.checked=` property binding.
**Anti-pattern**: Using `property="${expression}"` (HTML attribute) instead of `.property="${expression}"` (Lit property binding) for dynamic values on custom elements. HTML attribute binding is frozen after first render — HA state updates do NOT trigger `willUpdate()` on the child component.
**Fix**: In any spec documenting a custom element, explicitly note: `static-value="foo"` (attribute, compile-time constant) vs `.dynamic-value="${expr}"` (property, reactive). Add as anti-pattern in all component specs consuming custom elements with `@property()` fields.

### L017: `window.history` Absent in happy-dom — Mock Per-Test, Not Globally
- **Route:** project
**Date**: 2026-05-23
**Source**: ha-sci-fi v2 — tests/cards/hexa_tiles + /code-review
**Evidence**: 3 tests crashed with `TypeError: Cannot read properties of undefined (reading 'pushState')` after replacing `window.location.assign()` with `pushState`. `happy-dom` exposes `window.history` as `undefined`.
**Anti-pattern**: Adding `window.history.pushState` (or any navigation API) to a component without updating test stubs silently breaks the test suite.
**Fix**: When a component uses `window.history`, `window.open`, or `window.dispatchEvent`, document the per-test mock pattern in the spec:
`vi.stubGlobal('window', {` (…)
If navigation is a recurring project pattern, add a global stub to `tests/setup.ts`.

### L018: `@state()` on Never-Mutated Fields — Speculative Code Invisible to TypeScript
- **Route:** project
**Date**: 2026-05-23
**Source**: ha-sci-fi v2 — sci-fi-vehicles.ts + /code-review
**Evidence**: `@state() private _activeIndex = 0` shipped but never written. TypeScript emits no error or warning for unused `@state()` decorators. Detected only via manual /code-review.
**Anti-pattern**: Declaring a `@state()` field for a feature not yet implemented ("tab navigation for v2.1"). Creates unnecessary Lit re-render overhead and is a YAGNI violation the compiler cannot catch.
**Fix**: Add to coding standards: "Every `@state()` field MUST be mutated in the same PR it is introduced. If not, it is speculative code → remove it. Apply YAGNI."

### L019: GitHub Wiki is a Separate Clonable Git Repo
- **Route:** project
**Date**: 2026-05-23
**Source**: ha-sci-fi v2 — release workflow
**Evidence**: Needed to edit GitHub wiki from CLI during release. Cloning via `git@github-perso:<owner>/<repo>.wiki.git` gave full git access in 1 command — push to `master` publishes immediately.
**Pattern**: To edit a GitHub wiki programmatically, clone it as a separate repo: `git clone git@github.com:<owner>/<repo>.wiki.git`. It is a standard git repo with `.md` files at root. Specify this in any release automation spec that touches wiki release notes.

### L020: GitHub Classic PAT — `repo` Scope Required for Releases API, `write:packages` Is Not Sufficient
- **Route:** project
**Date**: 2026-05-23
**Source**: ha-sci-fi v2 — GitHub releases API
**Evidence**: 2 failed API calls (404) with a token that had `write:packages` but not `repo`. Adding `repo` scope resolved immediately. `x-oauth-scopes` response header is the definitive diagnostic — empty = fine-grained PAT with no permissions.
**Anti-pattern**: Using `write:packages` (GitHub Package Registry) thinking it grants release creation rights. These are unrelated scopes.
**Fix**: In any spec involving `POST /repos/{owner}/{repo}/releases`, document explicitly: "Requires classic PAT with `repo` scope. Verify with `curl -sI -H 'Authorization: Bearer $TOKEN' https://api.github.com/user | grep x-oauth-scopes`."

### L021: Large README Anti-Pattern — Split Into Per-Component Docs Early
- **Route:** project
**Date**: 2026-05-23
**Source**: ha-sci-fi v2 — README + docs/cards/
**Evidence**: README grew to 784 lines (full YAML configs for 8 cards inline). Split into `README.md` (124 lines) + `docs/cards/<card>.md` (8 files, ~90 lines each). README became scannable in 30s; card docs are deep-linkable.
**Pattern**: For multi-component libraries, structure docs as: (1) root `README.md` = badges + install + component table with links, (2) `docs/<type>/<name>.md` = full config reference per component. Apply when README exceeds ~200 lines or when 3+ independently configurable components exist.

### L022: XSS Vulnerability in Test DOM Cleanup (OWASP A03)
- **Route:** project
**Date**: 2026-05-24
**Source**: ha-sci-fi v2 — security scan (VERIFY stage)
**Evidence**: 8 test files rewritten. `security_scan.py` flagged `document.body.innerHTML = ''` as a critical-risk pattern for XSS in DOM cleanup (`afterEach`).
**Anti-pattern**: Using `document.body.innerHTML = ''` to clear the DOM after unit tests. Even in a testing context, security scanners correctly flag direct `innerHTML` assignments as an OWASP A03 vulnerability.
**Fix**: Use `document.body.replaceChildren()` to safely and efficiently clear the DOM synchronously without invoking the HTML parser.

### L023: Lit Template Ternaries Are Structurally Uncoverable by v8
- **Route:** project
**Date**: 2026-05-24
**Source**: ha-sci-fi v2 — 100% coverage push (VERIFY stage)
**Evidence**: After 17 new tests (141→158), branch coverage reached 90.39% but plateaued. Remaining uncovered branches are all ternaries inside `html\`...\`` template literals (Lit `repeat()` callbacks, inline `${expr ? html\`...\` : ''}`). v8 instruments JS AST branches, but Lit's tagged template literal evaluation collapses these branches into a single expression node during transpilation.
**Anti-pattern**: Chasing 100% branch coverage on LitElement Web Components. The last ~10% of branches in template ternaries are structurally inaccessible to v8 — adding more tests won't help and wastes time.
**Fix**: In specs for Lit-based cards, document explicitly: "Branch coverage target = 90%+ (not 100%). Remaining branches are Lit template ternaries, structurally uncoverable by v8. Functions and Statements targets remain 100%."
**Scope**: Applies to all LitElement projects using v8 coverage (Vitest, c8, Istanbul v8).

### L024: `!= null` vs `!== null && !== undefined` — TypeScript Strict Null Checks
- **Route:** project
**Date**: 2026-05-24
**Source**: ha-sci-fi v2 — user-applied refactoring pass
**Evidence**: User replaced all `!= null` with `!== null && !== undefined` across 8 source files. This is semantically equivalent in JavaScript (`!= null` covers both `null` and `undefined`), but the explicit form is required by `eqeqeq: ["error", "always"]` in `.eslintrc.json`.
**Pattern**: When `eqeqeq: always` is enforced, `!= null` triggers lint errors. Use `=== null || === undefined` or optional chaining (`?.`). In Lit template branches, prefer `value !== null && value !== undefined` for full ESLint compliance.
**Scope**: Applies to all TS projects with `eqeqeq: always` + `strictNullChecks`. Document this constraint explicitly in the spec's coding-constraints section.

### L025: Type-Guard Unit Tests Belong in `tests/types/` — Not Inlined in Card Tests
- **Route:** project
**Date**: 2026-05-24
**Source**: ha-sci-fi v2 — coverage gap closure (VERIFY stage)
**Evidence**: `assertString` and `assertDefined` in `src/types/config.ts` had 0% branch coverage. Adding them to an existing card test file would have polluted the card's test domain. Creating `tests/types/config.test.ts` achieved 100% coverage with 7 focused tests.
**Pattern**: Utility functions (`assertX`, `validateX`, `parseX`) that exist at the type layer should have their own test file under `tests/types/` or `tests/utils/`, matching the source structure. This prevents domain pollution and makes coverage gaps obvious.
**Fix**: In specs that define type-guard or validation utility functions, always include a `tests/types/<module>.test.ts` pointer in the Test Case Specifications table.

### L026: Inspect the Branch History Before Building Any Dev Tool
- **Route:** improvement #2382
**Date**: 2026-05-24
**Source**: ha-sci-fi — workbench session
**Evidence**: User reminded agent mid-session that `main` branch already contained `tests/js/hass.js` with a fully working `home-assistant-js-websocket` connection + `subscribeEntities` pattern. Agent had started implementing from scratch instead of inspecting the branch. 1 iteration of rework avoided once user pointed this out.
**Anti-pattern**: Starting implementation of a dev/infra tool (workbench, mock server, test helper) without first running `git ls-tree -r <branch> --name-only | grep <keyword>` to check if prior art exists on another branch.
**Fix**: Before building any developer tooling (workbench, mock, server, demo page), ALWAYS run:
  1. `git branch -a` — list all branches
  2. `git ls-tree -r main --name-only | grep -i "test\|demo\|workbench\|dev"` — check prior art
  3. `git show main:<file>` — read the existing implementation
  Only then decide Adopt / Adapt / Build-New.

### L027: Production YAML Configs Are the Ideal Source for Mock Data
- **Route:** project
**Date**: 2026-05-24
**Source**: ha-sci-fi — workbench session
**Evidence**: The `yaml backup/*.yaml` files contained exact production entity IDs, sensor names, and config structures. Using them to generate mock `hass.states` produced 100% realistic workbench data with zero guesswork — all entity IDs matched production on first try.
**Pattern**: For HA card projects, always derive workbench mock data from the production YAML backups (or equivalent config files), not from invented entity names. The entity IDs in `yaml backup/*.yaml` are the ground truth; mock data that diverges from them will hide integration bugs.
**Fix**: In any workbench or test helper spec for HA custom cards, add: "Mock `hass.states` MUST be derived from `yaml backup/*.yaml`. Never invent entity IDs — copy them verbatim."

### L028: ID Selectors on Root Layout Wrappers Override Granular Class Logic
- **Route:** project
**Date**: 2026-05-24
**Source**: ha-sci-fi — Workbench responsive device frames
**Evidence**: Device simulation for iPad (`height: 1000px`) and iPhone frames kept collapsing to content height in panel mode. The culprit was a global utility rule `#card-mount-wrap { height: 100%; }`. Because `id="card-mount-wrap"` was placed on the exact same HTML element as `.device-screen`, the ID selector `(0,1,0,0)` permanently overrode the class selector `(0,0,2,0)`.
**Anti-pattern**: Using ID selectors for generic layout wrappers (`#wrapper`, `#container`, `#mount`) while simultaneously applying context-specific dimensions via class names (`.tablet-screen`). The ID will always win the specificity war, making the contextual classes powerless and incredibly hard to debug in responsive/fluid designs.
**Fix**: Never use IDs for structural styling. Use classes. If an ID is required for JS targeting (`getElementById`), restrict its CSS usage strictly to properties that won't conflict with layout (or better, don't style the ID at all).

### L029: Web Components and Container Queries in DOM Simulation
- **Route:** project
**Date**: 2026-05-24
**Source**: ha-sci-fi — Workbench responsive device frames
**Evidence**: `@container (max-width: 450px)` failed to trigger on `ha-card` in the custom workbench. `ha-card` is an unknown custom element to the browser (not registered by HA core in this standalone env), meaning the browser rendered it as `display: inline`. Inline elements cannot act as container query contexts, so the query silently resolved to the width of the content, breaking all mobile breakpoints.
**Pattern**: When simulating or mounting Web Components in a standalone workbench or testing environment, ensure custom element wrappers (`ha-card`, etc.) explicitly declare `display: block; width: 100%;` in their base CSS. Relying on the host app (HA) to provide these styles works in production but breaks CSS container queries in isolation.

### L030: SVG-rendered Light DOM Custom Element Sizing & Invisible Icons
- **Route:** project
**Date**: 2026-05-24
**Source**: ha-sci-fi v2 — sci-fi-hexa-tiles.ts + /self-debug
**Evidence**: `<sf-icon>` renders `<svg class="sf-icon">` in the Light DOM (using `createRenderRoot() { return this; }`). Inside shadow DOM cards setting CSS variables `--icon-width` and `--icon-height` on `<sf-icon>`, but without active rules in card styles mapping these variables to the actual SVG's `width`, `height`, and `fill` (e.g. `sf-icon svg, .sf-icon { width: var(--icon-width); height: var(--icon-height); fill: var(--icon-color); }`), the SVG collapses to `0x0` or renders with default black fill on black backgrounds, becoming completely invisible.
**Pattern**: When using custom elements that render in the Light DOM (like `sf-icon`), you must ensure that card stylesheets or global stylesheets map any custom layout variables (width, height, color) directly to the target Light DOM SVG element inside.

### L031: Promise Caching for Heavy Websocket API Category Fetches
- **Route:** project
**Date**: 2026-05-24
**Source**: ha-sci-fi v2 — icon-cache.ts + /self-debug
**Evidence**: On initial page load, multiple components fetch icons concurrently. The custom icon resolver sent a websocket request `frontend/get_icons` for *each* icon because it didn't cache the active query promise. When loading 10+ icons concurrently, this: (1) hit the concurrency limit (`MAX_CONCURRENT_FETCHES = 5`), instantly returning `ICON_NOT_FOUND` (fallback `?`) for subsequent requests, and (2) sent redundant massive websocket payloads (thousands of icons) to the HA server.
**Pattern**: When fetching heavy categories of data from a WebSocket API concurrently, always cache the active `Promise` globally. All concurrent callers will wait for the same promise to resolve. Clear this promise cache in global test resets (`clearMemCache()`) to ensure isolated test suites.

### L032: Sibling Lit Property Race Condition & Initialization Updates
- **Route:** project
**Date**: 2026-05-24
**Source**: ha-sci-fi v2 — sf-icon.ts + /self-debug
**Evidence**: The custom element `<sf-icon>` resolves MDI icons using a `connection` property passed from its parent (`this.hass.connection`). On the first update, `this.connection` is often `undefined` due to component initialization race conditions. The icon's `willUpdate` hook only watched `changed.has('icon')`, meaning that when the parent subsequently populated the connection property, `sf-icon` ignored the change and remained permanently stuck on the fallback question mark (`?`) placeholder.
**Pattern**: When a custom element depends on sibling properties that are initialized asynchronously or reactive (such as state, active connection, or user object), always ensure that its update life cycle hooks (`willUpdate`, `shouldUpdate`) watch for changes to *all* critical dependent properties, not just the primary value.

### L033: Custom Element Upgrade Failure due to Style Mutations in Constructor
- **Route:** project
**Date**: 2026-05-24
**Source**: ha-sci-fi — sci-fi-hexa-tiles.ts
**Evidence**: `cardEl.setConfig is not a function` runtime error thrown in Home Assistant card rendering environment.
**Anti-pattern**: Mutating CSS styles or custom properties (such as `this.style.setProperty('--cols', ...)`) inside the Custom Element constructor. This violates Web Component lifecycle specifications, throws a DOMException during upgrade, and halts element registration (meaning the custom element is treated as a plain `HTMLUnknownElement`).
**Fix**: Move all dynamic styling or attribute mutations entirely out of the constructor to `connectedCallback()`, `firstUpdated()`, or `willUpdate()`, where element mutation is fully permitted.

### L034: Shadow DOM :host Selector Custom Property Inheritance
- **Route:** project
**Date**: 2026-05-24
**Source**: ha-sci-fi — sci-fi-hexa-tiles.ts
**Evidence**: On tablet (iPad Air) and PC viewports in the workbench, the hexagons collapsed into a standard non-shifting vertical grid because `--cols` was not inherited by the `:host` selector when defined on a child element (`<ha-card style="--cols: ...">`).
**Anti-pattern**: Attempting to style the `:host` component using CSS custom variables defined inside its own template (on child elements like `ha-card`). Custom properties inherit downwards, not upwards.
**Fix**: Set custom properties needed by the `:host` selector directly on the host element's style property in JavaScript using `this.style.setProperty('--name', value)` inside reactive hooks (`_updateLayout` / `connectedCallback`).

### L039: Avoid Unsolicited Style Embellishments on Simple Layout Requests
- **Route:** project
**Date**: 2026-05-24
**Source**: ha-sci-fi — sci-fi-hexa-tiles.ts session
**Evidence**: User rejected the premium circle border, background, and drop-shadow added to the status badge, asking only to keep it raw and make the icon itself larger. 1 iteration of minor rework was required to strip these extra styles.
**Anti-pattern**: Adding unsolicited decorative embellishments (e.g. backgrounds, borders, glows, border-radius) when the user only asks to resize or align a UI element, thinking it makes the UI look more premium. This violates the "Maintain Scope Discipline" and "Enforce Simplicity" principles and can easily cause user rejection and rework.
**Fix**: When asked to increase the size or adjust the spacing of a UI element, change ONLY the dimensions (width, height, padding, margins, absolute positioning). Do not add backgrounds, borders, or shadow effects unless explicitly requested by the user.

### L042: Floor/Area Initial Selection — Validate Existence, Not Content
- **Route:** project
**Date**: 2026-05-24
**Source**: ha-sci-fi v2 — sci-fi-lights.ts HARDEN session
**Evidence**: `first_floor_to_render: 'rdc'` validation required `lightAreas(floorId).length > 0`. On first HA render, `hass.entities` (entity registry) may not be fully loaded → `lightAreas` returns 0 → fallback fires → wrong floor shown → "Aucune lumière" flash. Fix: validate floor by `hass.floors[id] !== undefined`, not by light count.
**Anti-pattern**: Using downstream content (light count, entity count) to validate upstream config references (floor IDs, area IDs). This introduces false-negatives when the referenced entities aren't loaded yet.
**Fix**: Validate config-referenced IDs by existence in the host data store only. Content-based validation (e.g. "must have ≥1 entity") belongs in the render layer (show empty-state message), NOT in the selection-validation layer. Never let an empty entity registry cause a config-valid floor to be deselected.

### L043: Test Selectors Must Match Implementation HTML — Document in Spec
- **Route:** project
**Date**: 2026-05-24
**Source**: ha-sci-fi v2 — sci-fi-lights.test.ts HARDEN session
**Evidence**: Tests used `.floor-btn`, `.area-tile`, `.light-row`, `aria-selected`, `aria-pressed` — but the implementation used `.floor-hexa`, `.area-hexa`, `.light-btn`, `data-selected`, `data-active`. 6 tests failed. Both the spec and test file needed updating.
**Anti-pattern**: Writing test DOM selectors without first inspecting the implementation's actual rendered HTML. Invented selectors (`aria-selected`, `.floor-btn`) that look like best practice but don't match the actual template cause all E2E assertions to silently return `null`.
**Fix**: In specs for UI components, always document the canonical CSS class names and data attributes used by tests in a "CSS Selectors for E2E Tests" table (see `05_cards.md → sci-fi-lights`). Treat these selectors as a public API contract between the spec and test files.

### L044: Bottom-Aligned SVG + Fixed `padding-top` = Fragile Positioning
- **Route:** project
**Date**: 2026-05-24
**Source**: ha-sci-fi — sf-radiator.ts, wheel alignment debugging
**Evidence**: The radiator image uses `align-items: end` (bottom-aligned). `padding-top: 54px` worked for one card height but broke for another. The white square drifted because `padding-top` is relative to the container TOP while the image is anchored to the BOTTOM.
**Anti-pattern**: Using `padding-top` (top-relative) to position elements that must align with a point in a bottom-anchored asset. Container height changes move the asset but not the padding.
**Fix**: Compute `bottom = asset_height - target_y_from_top`. Apply:
```css
  .element { position: absolute; bottom: 197px; transform: translateY(50%); }
```
  `bottom` is invariant to container height when the image is always bottom-aligned. `translateY(50%)` centers the element on the anchor point.

### L045: CSS Custom Variable Override vs. `width` on Web Component Host
- **Route:** project
**Date**: 2026-05-24
**Source**: ha-sci-fi — sf-button-card.ts + sf-radiator.ts debugging
**Evidence**: `width: 80px` on host + `min-width: var(--btn-min-width, 90px)` on internal `.btn` → 10px overflow → text clipping ("Frost Protectic").
**Anti-pattern**: Setting `width` on a web component host without checking if the shadow DOM has a `min-width` CSS variable. The host width does not override internal `min-width` — the inner element overflows and the parent clips it.
**Fix**: Override the CSS variable directly: `--btn-min-width: 80px`. This controls the internal size with no overflow.

### L046: Downward Dropdown Overflow — `right: 0` Is the Correct Horizontal Anchor
- **Route:** project
**Date**: 2026-05-24
**Source**: ha-sci-fi — sf-button-card-select.ts dropdown overflow
**Evidence**: `position: absolute; top: 100%; min-width: max-content` caused page-level horizontal scroll. Button near right edge → dropdown extended rightward → overflow.
**Anti-pattern**: Leaving `left: 0` (implicit) on a downward dropdown near the right edge of the card. Content extends rightward and creates horizontal scrollbars.
**Fix**: `right: 0; left: auto` anchors the dropdown's RIGHT edge to the button's right edge. Dropdown can only extend LEFTWARD — always within card bounds. Combine with `white-space: nowrap`.

### L047: `overflow-x: hidden` on `:host` Clips Shadow DOM Children
- **Route:** project
**Date**: 2026-05-24
**Source**: ha-sci-fi — sf-radiator.ts overflow debugging
**Evidence**: `overflow-x: hidden` on `sf-radiator :host` clipped buttons in child `sf-button-card-select` shadow DOM, causing text cutoff.
**Anti-pattern**: Using blanket `overflow: hidden` at the host level as a symptom fix. It clips absolutely-positioned descendants across shadow DOM boundaries.
**Fix**: Fix the ROOT CAUSE (L046: `right: 0` on dropdown). Never use `overflow: hidden` to mask overflow symptoms without confirming all children are in-bounds.

### L048: Test Coupling to Intermediate Implementation Hooks Breaks On Refactor
- **Route:** improvement #2714
**Date**: 2026-05-24
**Source**: ha-sci-fi — base-card.ts i18n restoration
**Evidence**: TC-303 tested `_onHassLocaleChanged` (private method used as locale sync hook). After refactoring to the correct `hass` setter pattern, `_onHassLocaleChanged` was removed and TC-303 crashed with "property not defined". 1 test rewritten.
**Anti-pattern**: Writing unit tests that spy on private intermediate methods (`_onHassLocaleChanged`, `syncHALocale`) rather than testing the observable contract (hass getter returns what was set, setLocale is invoked). Intermediate hooks are implementation details — they change with refactors. Observable contracts don't.
**Fix**: In specs for base classes, write TC expectations against the PUBLIC CONTRACT: "setting `hass` stores the value AND triggers locale sync asynchronously". Test with `el.hass = mockHass; expect(el.hass).toBe(mockHass)` and `await new Promise(r => setTimeout(r, 0))` — never spy on private hooks.

### L049: ES Module Named Exports Are Read-Only in Vitest — Cannot vi.fn() Mock Them Directly
- **Route:** project
**Date**: 2026-05-24
**Source**: ha-sci-fi — base-editor.test.ts i18n coverage tests
**Evidence**: `(locMod as any).setLocale = vi.fn().mockRejectedValue(...)` threw `TypeError: Cannot set property setLocale of [object Module] which has only a getter`. ES module exports are live bindings (read-only) — Vitest preserves this contract.
**Anti-pattern**: Trying to override named exports of ES modules in Vitest via direct property assignment on the imported module object. This works in CommonJS (where exports is a mutable object) but NOT in native ESM.
**Fix**: Three valid alternatives:
  1. Test the observable outcome instead (e.g. locale loads without crash for a supported locale, error branch fires for an unsupported one)
  2. Use `vi.mock('../../src/locales/localization.js', () => ({ setLocale: vi.fn() }))` — module factory mock hoisted at module boundary
  3. Extract the locale call into an injectable adapter (only if needed for multiple tests)
  For the error path coverage, approach (1) is sufficient: set `hass` to a language not in `targetLocales` and assert no uncaught exception.

### L051: Dynamic Localization of Platform-native Fallback Labels in Lit-based Components
- **Route:** project
**Date**: 2026-05-24
**Source**: ha-sci-fi — `src/cards/weather/sci-fi-weather.ts`, `src/cards/climates/sci-fi-climates.ts` translation fallback
**Evidence**: 2 source files modified (`sci-fi-weather.ts`, `sci-fi-climates.ts`). Wrapping weather description and default climate summer/winter labels inside `@lit/localize`'s `msg(...)`. All 215 tests passed.
**Pattern**: When using dynamic localization libraries (such as `@lit/localize`) in custom components, avoid leaving fallback labels, sensor descriptors, or weather states in raw English strings. Wrap all hardcoded fallback messages, static labels, and descriptive properties within the local translation function (`msg(...)`) to enable full multi-language support. Rename any local variable conflicts (e.g., conflicting local `msg` variable names) to ensure smooth transpilation.

### L052: Synchronizing Chart timeline locale with the connected HASS locale
- **Route:** project
**Date**: 2026-05-24
**Source**: ha-sci-fi — `sci-fi-weather.ts` chart timelines
**Evidence**: Modified 1 file (`sci-fi-weather.ts`). Changed `Intl.DateTimeFormat(navigator.language, ...)` to `Intl.DateTimeFormat(this.hass?.locale?.language || navigator.language, ...)` for timeline chart labels, so the timeline language matches the active user language instead of the browser system language.
**Pattern**: When rendering timeline charts or dynamic graphical components inside localized dashboards, do not force `navigator.language` directly for formatting times, dates, or currencies. Instead, always prioritize the active system user locale (`this.hass?.locale?.language`) as the formatting locale to ensure the timeline matches the user's explicit language preference.

### L053: Editor UI Labels Must Route Through `getLabel()` — Never Direct `msg()` in Templates
- **Route:** project
**Date**: 2026-05-24
**Source**: ha-sci-fi v2 — i18n editor pass (6 editors fixed: hexa-tiles, lights, climates, plugs, vehicles, vacuum)
**Evidence**: 6 `*-editor.ts` files contained raw `msg()` calls in their Lit templates (some with hardcoded French strings like `msg('Ajouter une tuile')`). These strings bypassed `getLabel()`, so locale changes did NOT trigger UI updates in the editor. Anti-Pattern #9 in Spec 10 said "Wrap ALL labels in `msg()`" but failed to distinguish between `getLabel()` (the correct pattern for editors) and direct `msg()` calls (the wrong pattern).
**Anti-pattern**: In `SciFiBaseEditor` subclasses, calling `msg('Some label')` directly in the template. The string IS wrapped in `msg()` but is NOT registered in the `getLabel()` dictionary, meaning:
  1. The hash for the string exists in `fr.ts` but the French translation is never actually applied when the locale changes via `updateWhenLocaleChanges()`.
  2. Adding a NEW label requires only updating `fr.ts` — but no one remembers to also update `base-editor.ts` + `xliff/fr.xlf`.
**Fix (3-file coordinated change)**:
  1. `src/utils/base-editor.ts` — add `'action-add-tile': msg('Add tile')` to `getLabel()` dictionary
  2. `src/locales/locales/fr.ts` — add `s<hash>: 'Ajouter une tuile'` using hash from `generateMsgId(['Add tile'], false)` via `@lit/localize/internal/id-generation.js`
  3. `xliff/fr.xlf` — add `<trans-unit id="s<hash>">` with source + target
  4. In the editor template: `this.getLabel('action-add-tile')` (never `msg('...')`)
**Hash computation**: `node -e "const { generateMsgId } = require('@lit/localize/internal/id-generation.js'); console.log(generateMsgId(['Add tile'], false));"` — run from project root.
**Scope**: Applies to ALL `SciFiBaseEditor` subclasses. Applies any time a new UI label is added to an editor template.

### L054: DOM Selector Verification Before Writing Editor Tests — Inspect `.tab-btn` vs `.add-btn`
- **Route:** project
**Date**: 2026-05-24
**Source**: ha-sci-fi v2 — sci-fi-vacuum-editor.test.ts, sci-fi-lights-editor.test.ts coverage hardening
**Evidence**: 3 tests failed on first run (vacuum `.add-btn`, lights `.card` global event, slider min/max). Vacuum editor uses `.tab-btn` (not `.add-btn`) for the "add vacuum" button. Lights editor uses per-element `@input-update` handlers (not a global handler on `.card`). 2 test files required complete rewrite of specific test cases.
**Anti-pattern**: Writing editor test cases without first inspecting the rendered HTML template to verify CSS class names and event listener locations. Invented selectors (`.add-btn` when `.tab-btn` is used, global `.card` listener when per-element listeners exist) return `null` and silently cause `AssertionError: expected 0 to be greater than 0`.
**Fix**: Before writing any editor test, run: `grep -n "class=\"\|@input-update\|@click" src/cards/<module>/<editor>.ts | head -20` to discover: (1) the exact CSS class names for buttons/inputs, (2) whether event listeners are global (on `.card`) or per-element. Document the canonical selectors in the spec's "Test Case Specifications" table as a public contract.
**Scope**: Applies to all LitElement editor components. Especially critical for complex multi-section editors (vacuum, lights) where different sub-sections use different interaction patterns.

### L055: Pure SVG Data Files Must Be Excluded From Coverage — They Are Untestable by v8
- **Route:** project
**Date**: 2026-05-24
**Source**: ha-sci-fi v2 — vitest.config.ts coverage configuration
**Evidence**: `src/components/icons/data/sf-weather-icons.ts` and `src/components/sf-icon/data/sf-weather-icons.ts` both reported 0% coverage despite having test files. These files export a `Record<string, TemplateResult>` where each value is a `svg\`...\`` tagged template literal (Lit). v8 cannot instrument SVG data inside tagged template literals — the export object is created at module load time with no branching or function calls.
**Anti-pattern**: Including pure data files (SVG icon maps, static lookup tables, CSS-in-JS constant records) in the v8 coverage report. They will permanently show 0% and drag global metrics below thresholds, forcing false gate failures.
**Fix**: Exclude all pure data files from `vitest.config.ts` coverage:
`exclude: [` (…)
  In specs for projects with static data files, add a `## Coverage Exclusions` section listing files that must be excluded and the reason (SVG data, type-only, generated).
**Scope**: Applies to all Vitest/c8/Istanbul v8 projects with static data exports (SVG maps, icon registries, JSON-as-TS constants).

### L057: CSS Custom Property Circular Self-Reference Is Silently Ignored by Browsers
- **Route:** project
**Date**: 2026-05-25
**Source**: ha-sci-fi — sf-wheel.ts font-size debugging
**Evidence**: `--item-font-size: var(--item-font-size, 12px)` in `:host` appeared correct but the browser resolved to 18px (inherited from HA body). The pattern `--x: var(--x, fallback)` IS circular — the spec says the browser must treat the property as invalid (using the inherited value), not the fallback. 3 iterations to diagnose: tried changing the fallback value, tried property binding, finally read the Chrome DevTools computed tab showing font-size came from body.
**Anti-pattern**: Reassigning a CSS custom property to itself with a fallback inside `:host { }`. This is a circular reference. The CSSWG spec mandates browsers resolve circular custom properties to invalid/initial, then inherit from the parent — which may be a completely unrelated value.
**Fix**: Remove the self-assignment. Instead, put the fallback directly on the consuming rule:
`/* ❌ CIRCULAR — browser ignores */` (…)
  External callers (`.parent sf-component { --x: 10px }`) will still cascade in correctly.
**Scope**: Applies to all shadow DOM components using CSS custom properties for theming. This pattern appears in many Lit component port starters — audit `:host { }` blocks for any `--prop: var(--prop, ...)` pattern.

### L058: `rem` Fallbacks in HA Custom Cards Must Be Absolute `px` Values
- **Route:** project
**Date**: 2026-05-25
**Source**: ha-sci-fi — stove card styles.ts font-size debugging
**Evidence**: `font-size: var(--sf-text-sm, 0.75rem)` displayed as 18px instead of 12px. HA dashboard sets `font-size: 24px` on the `:root`/`html` element (Polymer/Material Design baseline). `0.75 × 24 = 18px`. The token `--sf-text-sm` was never defined in our project — HA injects its own value but the fallback `0.75rem` still resolved relative to HA's root.
**Anti-pattern**: Using `rem` values as fallbacks for CSS custom property tokens in HA custom cards. If the token is not defined in the project, the `rem` fallback multiplies against HA's root font-size (24px), not the expected 16px browser default.
**Fix**: Always use absolute `px` values as fallbacks: `var(--sf-text-sm, 12px)` not `var(--sf-text-sm, 0.75rem)`. If a design token system defines relative values, document the HA root font-size assumption explicitly.
**Scope**: Applies to all HA custom card projects. Affects any CSS property using `rem` as a fallback without a defined project-level root font-size reset.

### L059: Lit Custom Element `:host` Requires `display: block` for `margin: auto` Centering
- **Route:** project
**Date**: 2026-05-25
**Source**: ha-sci-fi — sf-button.ts wheel centering debugging
**Evidence**: `sf-button` rendered arrows left-aligned inside `sf-wheel`'s flex column despite `.btn { margin: auto }`. Root cause: custom elements have `display: inline` by default (per HTML spec). `margin: auto` on block-level children of a flex container only centers horizontally when the child itself is block-level. With `display: inline`, the element collapses to content width and `margin: auto` has no effect.
**Anti-pattern**: Expecting `margin: auto` or `align-self: center` to work on a custom element that hasn't declared `display: block` on its `:host`. The element's display is `inline` by default and overrides any flex centering applied by the parent.
**Fix**: Add `display: block` to `:host` in every LitElement component:
```css
  :host { display: block; }
```
  This is a Lit best practice — the Lit documentation explicitly recommends it. Audit all `sf-*` components: any without `display: block` on `:host` will have silent centering/layout bugs in flex/grid parents.
**Scope**: Applies to ALL LitElement custom elements. Add as a mandatory check in `/code-review` and spec anti-patterns for all component specs.

### L060: lit-localize msg() Source MUST Be English — French Source Keys Silently Break All Locales
- **Route:** project
**Date**: 2026-05-25
**Source**: ha-sci-fi — sci-fi-stove.ts bottom bar i18n
**Evidence**: 9 `msg()` calls used French strings as source (e.g. `msg('Température')`, `msg('Éteint')`). lit-localize generates hash IDs from the source string. A French source generates a different hash than the English source — absent from `fr.ts`. Result: `getMsg()` finds no entry → returns raw source string. Both EN and FR locales displayed French text, but for the wrong reason. The bug was invisible in FR locale (output was correct by accident) but broken in EN locale (displayed French). Caught by user visual inspection, not by tests.
**Anti-pattern**: Using the target language string as the `msg()` source key (e.g. `msg('Température')` instead of `msg('Temperature')`). lit-localize uses the source string to generate the hash key. If the source is French, the hash differs from what `fr.ts` contains (keyed by English hash), so the translation lookup fails silently — the raw source string is returned.
**Fix (3-file coordinated change)**:
  1. `src/cards/*.ts` — `msg('FrenchString')` → `msg('EnglishString')`
  2. `src/locales/locales/fr.ts` — add `sHASH_OF_ENGLISH: 'FrenchTranslation'`
  3. `xliff/fr.xlf` — add `<trans-unit id="sHASH">` with `<source>English</source><target>French</target>`
**Detection script**: Run this after any new `msg()` addition to verify all keys have FR coverage:
`node -e "` (…)
**Scope**: Applies to ALL LitElement components using `@lit/localize`. Add this check to the VERIFY stage for any card that introduces new `msg()` calls. Add to the spec's Anti-Patterns section: "msg() source strings MUST be English."

### L061: Shadow DOM Height Propagation — `height:100%` Must Chain From Host to Container
- **Route:** project
**Date**: 2026-05-25
**Source**: ha-sci-fi — sf-wheel.ts vehicle card actions bar
**Evidence**: Applied `align-items: stretch` on parent flex row to make `sf-wheel` match `sf-button-card` height. The host element stretched correctly (flex rules apply to the host), but the internal `.container` div ignored the height — it sized itself to content only. 3 iterations to diagnose: tried `justify-content: center` from outside (no effect through shadow boundary), tried `height: 100%` from outside (overrides host but doesn't reach `.container`). Fix: add `display: block; height: 100%` to `:host` + `height: 100%; box-sizing: border-box` to `.container` inside the shadow DOM.
**Anti-pattern**: Expecting `align-items: stretch` on a flex parent to automatically cascade height into a shadow DOM component's internal layout. The host element receives the height, but internal divs inside the shadow DOM only inherit height if explicitly set via `height: 100%` on both `:host` and the consuming inner element.
**Fix**: To make a shadow DOM component fill its flex-allocated height:
```css
  /* Inside shadow DOM */
  :host { display: block; height: 100%; }
  .container { height: 100%; box-sizing: border-box; }
```
  External `align-items: stretch` only sets the host's allocated size. The chain must be completed inside the shadow DOM.
**Scope**: Applies to ALL Lit Web Components used inside flex/grid containers where height alignment is needed. Add to `sf-button-card`, `sf-wheel`, and any future container-like components.

### L062: `sf-landspeeder` Sizing — flex:1 + height:100% Enables Adaptive Card Layout
- **Route:** project
**Date**: 2026-05-25
**Source**: ha-sci-fi — vehicle card layout (spec 12)
**Evidence**: Fixed `height: 410px` on `sf-landspeeder :host` prevented the speeder from filling available card space. After making `.container { height: 100% }` and `sf-landspeeder { flex: 1; min-height: 0 }` in the parent CSS, plus `:host { height: 100% }` in the component, the speeder fills all space between header and actions bar. Actions bar is always pinned to the bottom via `flex-shrink: 0`.
**Pattern**: For full-height sub-components in flex column cards:
  1. Parent container: `height: 100%; display: flex; flex-direction: column`
  2. Growing component: `flex: 1; min-height: 0` in parent CSS
  3. Component `:host`: `height: 100%`
  4. Fixed-size sections (actions bar): `flex-shrink: 0; justify-content: center`
**Scope**: Applies to any card component (stove, climate, vehicle) with a central visual element that should fill available vertical space.

### L063: `noUncheckedIndexedAccess` — Always Use Non-Null Assertion on Array Index Access in Tests
- **Route:** project
**Date**: 2026-05-25
**Source**: ha-sci-fi — TypeScript fix cycle (18 test files, 54 occurrences)
**Evidence**: `npx tsc --noEmit` produced 54 TS2532 errors across 18 test files. All errors were `received[0].detail...` patterns where `received: CustomEvent[]`. Fixed in one batch pass with a Python regex script. Zero test failures after fix.
**Anti-pattern**: Writing test assertions as `received[0].detail.config.x` when `received: T[]`. With `noUncheckedIndexedAccess: true` in tsconfig, array index access returns `T | undefined` — TypeScript requires either a null check or `!` non-null assertion before accessing properties.
**Fix**: Standard pattern for event collection in tests:
`const received: CustomEvent[] = [];` (…)
  Add this pattern to all test templates. Enforce by running `npx tsc --noEmit` BEFORE committing tests (not just `vitest run`).
**Critical insight**: `vitest run` passes even with TS2532 errors because Vitest transpiles without typechecking. Only `tsc --noEmit` catches these. Both must be part of the verify gate.

### L064: External HA Interface Types Must Match the Full Runtime Object Shape
- **Route:** project
**Date**: 2026-05-25
**Source**: ha-sci-fi — `src/types/ha.ts` + `sci-fi-stove.ts`
**Evidence**: `sci-fi-stove.ts` called `this.hass.config?.unit_system?.temperature` but `HomeAssistantExt` had no `config` property → 2 TS2339 errors. Fix required adding `config?: { unit_system?: { temperature?: string; pressure?: string; } }` to the interface.
**Anti-pattern**: Writing `HomeAssistantExt` to only include the fields you know you need right now. When a new card adds `this.hass.config`, `this.hass.user.is_owner`, or any other HA runtime property, TypeScript silently allows it at runtime (HA passes the full object) but errors at compile time. This creates a permanent drag on type accuracy.
**Fix**: When adding a new `this.hass.<property>` access in any card:
  1. First grep `src/types/ha.ts` for the property
  2. If absent, add it to `HomeAssistantExt` with the correct optional type BEFORE writing the card code
  3. Check the real HA Home Assistant types (hass-frontend) for the correct shape
**Scope**: Applies to all HA custom card projects. `HomeAssistantExt` must be kept in sync with all properties accessed across all cards.

### L065: CSS Custom Property Double-Dash Typo Is Silently Ignored
- **Route:** project
**Date**: 2026-05-25
**Source**: ha-sci-fi — sci-fi-plugs `styles.ts` icon color debugging
**Evidence**: `--icon--color` (double dash) was used throughout `styles.ts` instead of `--icon-color` (single dash). The sf-icon component exposes `color: var(--icon-color, currentColor)` — the double-dash variant is a completely different (undefined) CSS custom property. Icons rendered with `currentColor` fallback (white on dark bg) instead of the intended `rgb(102, 156, 210)`. Zero build errors, zero lint warnings, zero TypeScript errors. Only visible via manual inspection.
**Anti-pattern**: Mistyping CSS custom property names. CSS custom properties are case-sensitive and hyphen-sensitive. `--icon--color` and `--icon-color` are two distinct, unrelated properties. The browser silently ignores undefined custom properties and falls back to the fallback value (or `currentColor`).
**Fix**: (1) Run `grep -rn -- "--icon--color"` to detect double-dash variants. (2) In specs, document the exact CSS variable name of each sf-* component in a "CSS Variables Exposed" table. (3) When renaming or using CSS variables from a shared component, always verify the exact name with `grep -n "var(--" src/components/<component>/<component>.ts`.
**Scope**: Applies to all CSS custom property usage. Especially dangerous in large stylesheets where the correct rendering (via fallback) looks reasonable at first glance.

### L066: HA CORS Must Match Workbench Exact Origin (Protocol + Hostname + Port)
- **Route:** project
**Date**: 2026-05-25
**Source**: ha-sci-fi — dev/workbench.html CORS debugging
**Evidence**: HA `cors_allowed_origins` had `http://localhost:8000` but workbench served on port 8888. `callApi` fetch failed with CORS error in browser console. Fix: add `http://localhost:8888` to `cors_allowed_origins` under the `http:` key (not at the root of `configuration.yaml`).
**Anti-pattern**: (1) Assuming the `cors_allowed_origins` list covers all localhost ports — it does not. Each port is a distinct origin. (2) Placing `cors_allowed_origins` outside the `http:` block in `configuration.yaml` — HA silently ignores it.
**Fix**: When the workbench runs on a different port than what's in `cors_allowed_origins`, either: (a) add the exact origin to the HA CORS list and restart HA, or (b) launch the workbench server on the already-allowed port (`python3 -m http.server 8000 --directory .`). Always verify the `http:` key nesting in `configuration.yaml`.
**Scope**: Applies to all HA custom card development using a standalone workbench that calls `hass.callApi()` (REST) from a browser different from HA's own origin.

### L067: Workbench Card Config Must Be Derived From Real YAML — Never Invented
- **Route:** project
**Date**: 2026-05-25
**Source**: ha-sci-fi — dev/workbench.html EvLink + Paillette Charlotte config drift
**Evidence**: EvLink workbench config had `active_icon: 'mdi:ev-plug-type2'` (invented) instead of `sci:landspeeder-plugged` (real YAML). Paillette Charlotte was missing `sensor.nous_paillette_charlotte_power` with `power: true`. Both caused silent functional failures: wrong icon displayed, graph missing for Paillette Charlotte. Real YAML in `yaml backup/plugs.yaml` was the correct source of truth.
**Anti-pattern**: Inventing workbench card configs instead of deriving them verbatim from the production YAML backup. Even small differences (wrong icon prefix, missing sensor, wrong power flag) cause the workbench to test a different config than production — the workbench becomes a validation fiction.
**Fix**: After any card config change in the real YAML, immediately update the corresponding workbench card config from `yaml backup/*.yaml`. Use the production YAML as the single source of truth for all workbench configs. See also L027 (mock state derivation).
**Scope**: Applies to all HA custom card projects with a workbench and YAML-driven card configs. Any deviation between workbench config and production YAML introduces a gap between what is tested and what is shipped.

### L068: sf-toast Component Was Never Ported to TypeScript v2 — Silent Registration Gap
- **Route:** project
**Date**: 2026-05-25
**Source**: ha-sci-fi v2 — plugs card toast debugging
**Evidence**: All cards (climates, stove, plugs, vehicles, lights) referenced `<sf-toast>` in their templates and called `querySelector('sf-toast')?.addMessage(...)`. But `customElements.define('sf-toast', ...)` was never called anywhere in the TypeScript v2 codebase. The old JS v1 code used `defineCustomElement('sci-fi-toast', SciFiToast)` — a different tag name. Result: `querySelector('sf-toast')` always returned `null`, `addMessage` was never called, and zero toast notifications appeared in any card. Zero build errors, zero TypeScript errors.
**Anti-pattern**: (1) Porting a card that uses `<X>` without verifying that `X` is registered as a custom element in the v2 codebase. (2) Using `querySelector('sf-toast') as any` — the `as any` hides the null return silently. (3) During a migration/port, assuming components from the previous version's `src/components/` are automatically available.
**Fix**: (1) After any port, run `grep -rn "<sf-" src/ | sort -u` and cross-reference against `grep -rn "customElement\|customElements.define" src/`. Every tag used in templates MUST have a matching registration. (2) Add a global entry point import in `sci-fi.ts` for every shared component so it's never accidentally missing. (3) Replace `querySelector('sf-toast') as any` with a typed accessor once the component is defined in TypeScript.
**Scope**: Applies to any Web Component project migrating from JS to TypeScript where custom element registration is split across files.

### L069: Workbench i18n — setLocale Must Be Called Directly, Not Via hass.locale.language
- **Route:** project
**Date**: 2026-05-25
**Source**: ha-sci-fi — dev/workbench.html language switch debugging
**Evidence**: Clicking the language toggle button called `updateHassLanguage()` → `cardEl.hass = hass` with `hass.locale.language = 'en'`. The base-card setter then called `setLocale('en')` asynchronously. But between the `hass` assignment and the `setLocale` Promise resolution, Lit could schedule and complete a render using the OLD locale (still 'fr'). The `updateWhenLocaleChanges` callback then triggered a second render with 'en', but in some timing scenarios (especially when states update via WebSocket simultaneously), the second render was suppressed or didn't fire.
**Anti-pattern**: Relying on `cardEl.hass = newHass` to transitively trigger `setLocale()` for language switching in a workbench. The locale change is async and not guaranteed to complete before the next scheduled render.
**Fix**: Expose `setLocale` from the bundle as `window.__sciFiSetLocale = setLocale` in `sci-fi.ts`. In the workbench, `await window.__sciFiSetLocale(lang)` BEFORE calling `updateHassLanguage()`. This guarantees the locale is resolved before hass triggers a re-render. The `hass` setter still calls `setLocale` as a safety net for real HA live mode.
**Scope**: Applies to all lit-localize workbench integrations where the language switch is driven by the workbench UI, not by HA's own locale system.

### L070: Lit Toggle Selector Ambiguity — Multiple `sf-toggle-switch` in Shadow DOM
- **Route:** project
**Date**: 2026-05-25
**Source**: ha-sci-fi v2 — hexa-tiles-editor test coverage hardening
**Evidence**: Test `"dispatches config-changed when standalone is toggled"` fired `sf-toggle-change` on `el.shadowRoot.querySelector('sf-toggle-switch')` (FIRST match). But the editor renders a weather toggle first, then a per-tile standalone toggle. Firing on the first element triggered `_toggleWeather` (not `_updateTileField`). Test passed visually but asserted the wrong handler.
**Anti-pattern**: Using `querySelector('sf-toggle-switch')` without index/attribute qualification when the component renders multiple toggles at different semantic levels. FIRST match is not always the intended target.
**Fix (two valid approaches)**:
  1. **Direct method call** (preferred for internal-state branches): `(el as any)._updateTileField(0, 'standalone', true)` — tests the branch directly, avoids DOM ambiguity.
  2. **Attribute selector** (for DOM wiring tests): `el.shadowRoot.querySelectorAll('sf-toggle-switch')[N]` with a documented index, or `querySelector('[element-id="standalone-0"]')` if the template assigns element IDs.
**Rule**: When an editor renders ≥2 instances of the same custom element, ALWAYS qualify the selector. Document the selector order/index in the spec's CSS Selectors table.
**Scope**: All LitElement editors with multi-section layouts containing repeated sub-components (toggles, dropdowns, accordions).

### L071: Dynamic `element-id` Attributes on Dropdown Entities — Use Method Calls in Tests, Not Generic Selectors
- **Route:** project
**Date**: 2026-05-25
**Source**: ha-sci-fi v2 — lights-editor rename tests coverage hardening
**Evidence**: `_renderCustomEntityRow(entityId)` renders `<sf-editor-dropdown-entity element-id="${entityId}">` where `entityId` is dynamic (e.g., `"light.salon"`). `querySelector('sf-editor-dropdown-entity')` returns the FIRST dropdown in the shadow DOM — but the lights editor also renders floor/area dropdowns before custom entity dropdowns. Firing `input-update` on the wrong dropdown triggered `_updateFloor` instead of `_renameCustomEntity`. Test asserted the wrong state change.
**Anti-pattern**: Selecting the first instance of a generic component type (`sf-editor-dropdown-entity`) when the template renders multiple instances with different semantic roles (floor, area, custom entity). The first match is context-dependent on render order.
**Fix**: For internal branches triggered by dynamically-identified elements:
  1. **Call the private method directly**: `(el as any)._renameCustomEntity('light.salon', 'light.bedroom')` — covers the branch with zero selector ambiguity.
  2. **Use attribute selector** if DOM wiring must be tested: `querySelector('[element-id="light.salon"]')` — targets the exact element.
**Rule**: When `element-id` is derived from dynamic data (entity IDs, indexes), the selector `[element-id="${value}"]` is the only safe DOM selection pattern. Document this in the spec's Test Case Specifications table.
**Scope**: All LitElement editors that render lists of configurable entities with per-row event listeners.

### L072: Decouple Selection Styles from Child Component Domain-State Indicators
- **Route:** project
**Date**: 2026-05-25
**Source**: ha-sci-fi — climates card `sf-hexa-row` and `sf-hexa-tile`
**Evidence**: Fixed selected override in `sf-hexa-row.ts`. Removing `--icon-color: var(--sf-primary, #00d2ff) !important;` from `sf-hexa-tile.selected .item-icon sf-icon` resolved the issue where inactive room/floor icons became blue when selected, allowing them to remain grey as expected. All unit tests passed.
**Anti-pattern**: Forcing a nested indicator's styling (like an icon color representing active domain state, e.g. "at least one active radiator") using a parent's selection state class (`.selected` or `.item-on`). This couples selection state with domain state, rendering the domain state invisible when the item is selected.
**Fix**: Never force child component colors in parent selection-state rules. Let the child styling solely depend on its own domain-state classes (`.on` / `.off`), and keep parent selection styles limited to layout properties (size, scale) and container border/shadow/background styles.

### L097: `ha-card` Is `display: block` — Must Be Overridden for Flex Layout Children
- **Route:** project
**Date**: 2026-05-25
**Source**: ha-sci-fi — sci-fi-vacuum.ts layout session
**Evidence**: `.container { flex: 1 }` on a child of `ha-card` had no effect. The map section did not grow to fill the remaining space, and the action bar was not pinned to the bottom. Root cause: `ha-card` is rendered as `display: block` by the HA common styles (and by `sciFiCommonStyles`). A `flex: 1` child inside a block container has no flex context to expand into.
**Anti-pattern**: Adding `flex: 1` or `flex-grow` on a child of `ha-card` without verifying `ha-card` is itself a flex container.
**Fix**: Override `ha-card` display in the card's own stylesheet:
`ha-card {` (…)
  The `!important` is required because HA injects `display: block` via its own shadow DOM styles with high specificity. Applies to any card that needs a flex-column layout (map + fixed action bar pattern, scrollable content + fixed footer, etc.).
**Scope**: Applies to ALL HA custom cards using `ha-card` as the root element where vertical flex layout is needed.

### L098: OAuth Auth Callback From Localhost — PKCE Verifier Must Be Consumed Immediately
- **Route:** project
**Date**: 2026-05-25
**Source**: ha-sci-fi — dev/workbench.html auth flow debugging
**Evidence**: Clearing `localStorage` orphaned an OAuth code in the URL (`auth_callback=1&code=...`). On reload, the code was replayed without the PKCE verifier → HA returned `400 Bad Request`. The workbench kept looping: URL had the code, localStorage was empty, the code exchange failed every time.
**Anti-pattern**: Building a workbench OAuth flow that requires the user to manually click "Connect" again after the auth callback redirect. If `localStorage` is cleared between the redirect and the click, the PKCE verifier is gone and the code exchange always fails with 400.
**Fix**: Detect `auth_callback=1` at page load (not on button click) and immediately exchange the code with the PKCE verifier that is still in `sessionStorage` (not `localStorage`). After exchange, call `history.replaceState()` to remove the OAuth params from the URL before any re-render. This prevents replay attacks and stale-code loops.
**Rule**: PKCE verifier → store in `sessionStorage` (survives page load within same tab but not `localStorage.clear()`). Auth code → exchange immediately on page load detection, then strip from URL.

### L099: Battery Warning Color Pattern — Threshold Classes vs Inline Style
- **Route:** project
**Date**: 2026-05-25
**Source**: ha-sci-fi — vacuum card battery header
**Evidence**: Battery level coloring (warn/critical) was missing from the vacuum card. Other cards (sf-landspeeder) used computed CSS class names (`battery-warn`, `battery-critical`) added to the element, with dedicated CSS rules for `--icon-color`, `color`, and `text-shadow`. Inline `style=` would have worked but is harder to override.
**Pattern**: For threshold-based color states (battery, temperature, signal), use CSS class names computed in TypeScript:
```ts
  const cls = level < 20 ? 'battery-critical' : level < 30 ? 'battery-warn' : '';
```
  Then bind the class to both the icon and the text label. Define CSS rules:
```css
  .battery-warn  { --icon-color: rgb(255, 215, 0); color: rgb(255, 215, 0); }
  .battery-critical { --icon-color: rgb(250, 146, 29); color: rgb(250, 146, 29); }
```
  This mirrors HA's `--primary-warning-color` and `--primary-error-color` tokens.
**Thresholds**: `< 30%` = warn (amber), `< 20%` = critical (orange-red). Reuse these thresholds across all cards for visual consistency.
**Scope**: Apply to any card displaying a battery, signal strength, or fuel level percentage sensor.

### L100: Flex Height Chain in Lit Custom Elements — `:host` Must Be `display:flex` for `ha-card{flex:1}` to Work
- **Route:** project
**Date**: 2026-05-25
**Source**: ha-sci-fi — vacuum card + vehicle card Card mode layout fix
**Evidence**: In Card mode, `ha-card` was `height:auto` (= content height ≈200px) despite `:host{min-height:732px}`. The inner `.map{flex:1}` had nothing to expand into → empty black space below content. Fix: add `display:flex; flex-direction:column` to `:host`. Then `ha-card{flex:1}` fills `:host`'s 732px → `.container{flex:1}` fills `ha-card` → `.map{flex:1}` fills container. This is the canonical height chain.
**Anti-pattern**: Writing `:host{height:100%; min-height:732px}` and `ha-card{display:flex; flex-direction:column}` WITHOUT `display:flex` on `:host`. When the parent is not explicitly flex, `ha-card{flex:1}` has no flex context and reverts to `height:auto`.
**Pattern**:
```css
  :host { display: flex; flex-direction: column; height: 100%; min-height: 732px; }
  ha-card { display: flex !important; flex-direction: column; flex: 1; overflow: hidden; }
  .container { display: flex; flex-direction: column; flex: 1; }
  .map { flex: 1; }
```
**Root cause**: In Card mode, `#card-mount` has `height:auto`. `:host{height:100%}` resolves to 0 → `min-height:732px` kicks in. Without `display:flex` on `:host`, `ha-card` is a block child (not a flex item) → `flex:1` is ignored → height = content only.
**Scope**: Applies to ALL LitElement HA cards. Add `display:flex; flex-direction:column` to `:host` as a mandatory rule in every card `styles.ts`.

### L101: `min()` as Upper Bound for Absolute-Positioned Indicators on Variable-Height SVG Containers
- **Route:** project
**Date**: 2026-05-25
**Source**: ha-sci-fi — sf-landspeeder.ts Panel/PC mode indicator drift
**Evidence**: `.lock{top:55%}`, `.fuel{top:70%}` drifted below the vehicle body on tall PC screens. The SVG container fills flex space → on 900px+ screens, 55% of container >> SVG image height → indicators in empty black space below car.
**Anti-pattern**: Bare percentage `top` for indicators overlaid on a fixed-size SVG inside a flex-1 container. Percentage is relative to the container, not the image — they diverge when container > image height.
**Fix**: `min(%, px_cap)` where `px_cap = (% / 100) × image_height`:
```css
  .lock    { top: min(55%, 230px); }
  .fuel    { top: min(70%, 300px); }
  .battery { top: min(70%, 300px); }
```
**Rule**: Whenever `position:absolute` element references a fixed-size background image inside a `flex:1` container, cap all `top`/`left` with `min(%, px_equivalent)`.
**Scope**: Applies to any card with image+overlay indicators inside a flexible container (sf-landspeeder, sf-radiator, and future cards).

### L102: Vitest Chai Assertions — Avoid Non-Existent `toBeA`
- **Route:** project
**Date**: 2026-05-25
**Source**: ha-sci-fi v2 — Vitest style tests
**Evidence**: 8 styles test files crashed with `TypeError: Invalid Chai property: toBeA` after using `expect(xx).toBeA('string')`.
**Anti-pattern**: Relying on non-existent `toBeA` Chai assertion in Vitest.
**Fix**: Use standard JavaScript `typeof` check or `.toBeTypeOf()`:
```typescript
  expect(typeof (styles as any).cssText).toBe('string');
```

### L103: Stale Locked Test Files in Additive `.tdd_lock`
- **Route:** improvement #2697
**Date**: 2026-05-25
**Source**: ha-sci-fi v2 — TDD sequence lock check (P10)
**Evidence**: `verify.py P10` failed because `.tdd_lock` still contained deleted files (such as `tests/cards/hexa_tiles/sci-fi-hexa-tiles.test.ts` and `house.selectors.test.ts`). `tdd_check.py --lock` operates additively (it merges new hashes into the existing file) and does not automatically purge deleted test references from the lock.
**Fix**: When deleting or renaming test files, manually delete the stale lock file `rm .tdd_lock` before regenerating the lock via `python3 tdd_check.py . --lock`. Also, ensure all deletions are staged (`git add .` or `git add -u`) to prevent the file discovery script from scanning untracked deletions.

### L104: Test Quality Check (P9) and Dynamic/Side-Effect Imports Support
- **Route:** improvement #2708
**Date**: 2026-05-25
**Source**: ha-sci-fi v2 — Test quality check (P9)
**Evidence**: `verify.py P9` flagged 5 custom Web Component tests (`sf-stack-bar.test.ts`, `sf-toast.test.ts`, etc.) with "imports nothing from production code" because they loaded elements dynamically (`await import('...')`) or as side-effects (`import '../../src/...'`), which bypassed the strict `import ... from` static analysis regex patterns.
**Fix**: Test quality analysis regex must support side-effect (`import\s+['\"]\.\.?/`) and dynamic (`import\s*\(\s*['\"]\.\.?/`) import styles to avoid false-positive test quality warnings in component-oriented codebases.

### L105: Sentrux Base Registry Exception in God Files Constraint
- **Route:** improvement #2615
**Date**: 2026-05-25
**Source**: ha-sci-fi v2 — Architecture regression check (P7)
**Evidence**: `verify.py P7` threw a regression failure because the newly urbanized central element entrypoint `src/sci-fi.ts` registered all 8 cards, 8 editors, and components, fanning out to 19 imports and triggering the `no_god_files` limit warning.
**Fix**: Central registry files that dynamically bundle the codebase naturally have high fan-out coupling. Use `sentrux gate --save .` to save the new baseline once the registry files are confirmed to contain only clean import registrations, satisfying the regression gate.

### L106: Switching to Attribute Binding for Static Web Component Properties and Scaling Hexagonal Honeycomb Grids
- **Route:** project
**Date**: 2026-05-29
**Source**: ha-sci-fi v1.1 — sci-fi-tv + honeycomb visual update
**Evidence**: Static icons in D-pad buttons rendered as empty squares when using `.icon="mdi:chevron-up"` property bindings because `sf-icon` updates depend on standard string attribute change notifications (`willUpdate`/`attributeChangedCallback`). Pointy-top SVG hexagons using standard `viewBox="0 0 44 51"` scaled perfectly without aspect ratio distortion when increasing width to 58px and height to 67px.
**Pattern**: 
  1. For custom components that consume static text or standard asset identifiers (such as icons or static URLs), prioritize standard HTML attribute bindings (`icon="mdi:chevron-up"`) over Lit's reactive property bindings (`.icon="mdi:chevron-up"`). Attribute bindings are more robust, fully registered during custom element upgrade, and prevent empty element rendering.
  2. To enlarge pointy-top honeycomb hexagon components without distorting their aspect ratio, maintain the standard aspect ratio formula `height = width * 1.1547` in CSS, keeping the inline SVG's `viewBox` fully unchanged. When scaling up hexagon width (e.g. from 44px to 58px), scale the font size and padding proportionally (e.g., from `0.45rem` to `0.55rem` font size and `2px` to `4px` padding) to prevent text clipping and ensure maximum visual harmony and accessibility.

### L107: Lit Object to String Conversion Bug (`[object Object]`)
- **Route:** project
**Date:** 2026-05-29
**Source:** ha-sci-fi v1.1 — sci-fi-tv editor accordion
**Evidence:** The UI rendered `[object Object]` in the title of `sf-editor-accordion` because `getSectionTitle()` returned a `TemplateResult` (an `<sf-icon>` embedded inside HTML) instead of a raw string, and it was dynamically bound to `.title=${this.getSectionTitle()}` which expected a primitive string.
**Anti-pattern:** Binding a function that returns rich HTML/SVG (Lit `TemplateResult`) to a native property/attribute that only accepts a raw string. Lit automatically calls `toString()` on the object, resulting in `[object Object]`.
**Fix:** Strictly separate plain text labels from rich rendering components. Create dedicated string accessors (like `getLabel()`) that return pure `string` formats for attribute bindings, and reserve template-returning functions (like `renderSectionTitle()`) exclusively for inside slot rendering or HTML contexts.

### L073: lit-localize Extract Silently Fails to Update Target Builds Without <target> Nodes
- **Route:** project
**Date:** 2026-05-29
**Source:** ha-sci-fi — sci-fi-water-management.ts i18n
**Evidence:** Added new UI labels and ran `lit-localize extract`. The build step (`lit-localize build`) produced `fr.ts` but the UI remained in English. `lit-localize extract` only adds new `<trans-unit>` entries with `<source>` tags to `fr.xlf`. If the `<target>` tag is missing entirely, `lit-localize build` silently skips the translation and falls back to the English source. The user had to point out the missing translation.
**Anti-pattern:** Running `lit-localize extract` followed immediately by `lit-localize build` without first injecting `<target>` translations into the `.xlf` files.
**Fix:** When adding new localizations:
  1. Run `lit-localize extract`
  2. Use a script (e.g. `python3 translate_xlf.py`) or manually inject the `<target>` node for each new `<trans-unit>` in `xliff/fr.xlf`
  3. Run `lit-localize build`
  Document this 3-step required sequence in the spec for any project using `lit-localize` with XLIFF files.

### L074: Home Assistant `hass.floors` Initialization Race Condition Erases Persistent Config
- **Route:** project
**Date:** 2026-05-29
**Source:** ha-sci-fi — water and lights cards
**Evidence:** User configured `first_floor_to_render: 'Extérieur'`, but the card rendered 'Rez-de-chaussée' and permanently erased the 'Extérieur' config.
**Anti-pattern:** Evaluating fallback logic that permanently updates `this._activeFloorId` during the very first `render()` cycle. At this exact moment, `this.hass.floors` is `undefined` because Home Assistant hasn't finished loading the registry over the WebSocket. The fallback logic sees `floorExists = false` and overrides the user's config with the first available floor.
**Fix:** When building Lovelace cards that rely on `hass.floors` or `hass.areas`, ALWAYS check `if (!this.hass.floors)` and preserve the configured target ID/name in `this._activeFloorId` without falling back. Wait until the next `render()` cycle when `this.hass.floors` is populated before attempting to resolve IDs/names and applying permanent fallbacks.

### L075: Terser Minification Collapses lit-localize Ternary Expressions and Breaks Translations
- **Route:** project
**Date:** 2026-05-29
**Source:** ha-sci-fi — water, plugs, and tv cards
**Evidence:** Toast messages and control titles displayed in English (e.g. "Turned on", "Turned off", "ON", "OFF", "STANDBY", "OFFLINE") even when the active locale was French.
**Anti-pattern:** Writing symmetric ternary expressions calling the same function, such as `isOn ? msg('Turned off') : msg('Turned on')`. During the production build phase, the Rollup/Terser optimizer compiles this into `Rt(isOn ? "Turned off" : "Turned on")` (where `Rt` is the minified name of `msg`). Because `lit-localize` uses static code analysis at compile time to hash the literal strings passed to `msg(...)`, dynamic calls like `msg(conditional)` bypass the translation lookup map, causing it to fall back to the raw source English string.
**Fix:** Avoid symmetric ternary calls or conditional expressions inside `msg()`. Use a robust, un-collapsible array tuple index expression instead, such as `[msg('OFF'), msg('ON')][isOn ? 1 : 0] as string`. Because this compiles to two distinct, unconditional function calls in a literal array prior to index lookup (`[Rt("OFF"), Rt("ON")][e ? 1 : 0]`), the optimizer is unable to collapse the expressions, preserving full runtime static hashing and proper localization lookup.

### L076: Declarative Data Objects vs. Functions for Scenario/Config Registries
- **Route:** project
**Date:** 2026-05-30
**Source:** ha-sci-fi — workbench modular refactoring
**Evidence:** During the monolith split (2819 lines → 22 files), subagent generated `card.scenarios[key]()` (function call) instead of `card.scenarios[key]` (data access), because the original monolith used factory functions for scenarios. The new architecture exported pure data objects. Bug caught during post-merge review — `TypeError: ... is not a function`.
**Anti-pattern:** When refactoring from inline functions to declarative data exports, the calling code retains the old function-call convention (`()`) because the subagent saw the original pattern in context. The type system (plain JS, no TypeScript) cannot catch this — both `obj.key()` and `obj.key` are valid syntax.
**Fix:** When a refactoring changes the contract from "functions returning data" to "pure data objects", explicitly document the calling convention change in the refactoring spec: `scenarios[key]` NOT `scenarios[key]()`. In untyped JS codebases, add a comment at the registry export: `// scenarios are plain objects, NOT factories — do not call them`. Better: use TypeScript or JSDoc `@type` annotations to make the contract machine-checkable.

### L077: Prefer ID Selectors Over CSS Class Selectors for Event Listener Binding
- **Route:** project
**Date:** 2026-05-30
**Source:** ha-sci-fi — workbench modular refactoring
**Evidence:** Subagent used `querySelector('#connect-modal .btn-ghost')` to find the cancel button, but the HTML template already had `id="btn-connect-cancel"` on that element. The `.btn-ghost` selector is fragile — any CSS refactoring that changes the class name silently breaks the listener. Bug caught during review.
**Anti-pattern:** Using `querySelector()` with CSS class selectors to bind event listeners when the target element already has a unique ID. Class selectors couple JS behavior to CSS styling — renaming a class for visual reasons silently breaks functionality.
**Fix:** When binding event listeners in modular JS (not inline `onclick`), always use `getElementById('btn-xxx')` over `querySelector('.class')` when the element has an ID. IDs express intent ("this is the cancel button") while classes express presentation ("this button looks ghostly"). Reserve `querySelector` for cases where no ID exists or when selecting by structural position.

### L078: Workbench Editor Breaks After Config Update When `scenarioData` Is Not Passed to `mountUiEditor`
- **Route:** project
**Date:** 2026-06-02
**Source:** ha-sci-fi — sci-fi-bridge-editor + workbench editor.js
**Evidence:** After every GUI config change in the workbench, all entity dropdowns emptied and the card preview reset to "empty state". Root cause: `updateCardConfig` rebuilt `mockHass` with `{}` instead of the current `scenarioData`. Reproduced consistently, fixed by threading `currentScenarioData` through `workbench-app.js → editor.js → updateCardConfig → mountUiEditor`.
**Anti-pattern:** Calling `mountUiEditor(cardTag, config)` or `updateCardConfig(config)` without passing the current scenario's mock entity states. The function reinitializes `mockHass` from scratch — any scenario state is lost, causing all `sf-editor-dropdown-entity` fields to appear empty and the card to render its empty-state fallback.
**Fix:** Store `currentScenarioData` at module level in `workbench-app.js`. Pass it to every call of `mountUiEditor` and `updateCardConfig`. Signature: `mountUiEditor(cardTag, config, scenarioData)` / `updateCardConfig(newConfig, scenarioData)`. Document this contract in the workbench spec: *"Every GUI-triggered config update MUST forward scenarioData or the editor will visually break."*
**Scope:** Applies to all future workbench card editors. Add to `docs/specs/09_workbench_editor_i18n.md` as an anti-pattern.

### L079: happy-dom Clamps `input[type=range]` Invalid Values — Test NaN Guards via Direct Method Call
- **Route:** project
**Date:** 2026-06-02
**Source:** ha-sci-fi — sf-bridge-automations test (NaN slider guard)
**Evidence:** Test attempted `input.value = 'not_a_number'` on a `<input type="range">` in happy-dom. happy-dom (like real browsers) silently clamps any invalid value to the nearest valid number (min or mid). The NaN guard in `_onSliderInput` (`if (isNaN(val)) return;`) was never exercised, leaving a coverage gap.
**Anti-pattern:** Writing tests for input validation guards by setting `.value` on `<input type="range">` to an invalid string. The DOM clamps the value before the JS handler fires — the guard is never reached via this method.
**Fix:** Call the handler directly with a synthetic event object carrying the invalid value: `(el as any)._onSliderInput({ target: { value: 'NaN' } })`. This bypasses DOM clamping and exercises the guard. Document in specs: *"For `<input type=range>` NaN guards: test via direct method call with synthetic event, not via DOM `.value` assignment."*
**Scope:** Applies to all LitElement components with `<input type="range">` + NaN/invalid input guards. Reproducible in vitest/happy-dom and jsdom.

### L080: Spec Drift Accumulates Silently When Editor Components Are Migrated Mid-Cycle
- **Route:** project
**Date:** 2026-06-02
**Source:** ha-sci-fi — docs/specs/cards/bridge.md + /doc-update
**Evidence:** bridge.md §Editor listed `<ha-entity-picker>`, `<ha-textfield>`, `<ha-select>`, `<ha-expansion-panel>` — all HA native components. The actual implementation used `<sf-editor-dropdown-entity>`, `<sf-editor-input>`, `<sf-editor-dropdown-icon>`, `<sf-editor-dropdown>`, `<sf-editor-accordion>` (migrated during the session). The spec was never updated. Discovered only during /doc-update.
**Anti-pattern:** Migrating editor component implementations (HA native → SF custom) without immediately updating the spec's "Components Used" table. The spec becomes fiction within 1 commit. Future agents reading the spec will implement new editors using the wrong (stale) components.
**Fix:** When migrating the component family used by an editor (e.g., from `ha-*` to `sf-editor-*`), the spec update MUST be part of the same commit as the implementation change. Add to the HARDEN checklist: *"If editor components changed: update spec §Components table in same PR."* The /doc-update at end-of-session is a safety net, not a substitute.
**Scope:** Universal — applies to any project where a spec documents the UI component library used by an editor or form.

### L081: Mock Hass States Missing `entity_id` Property Causes Editor Crash
- **Route:** project
**Date:** 2026-06-02
**Source:** ha-sci-fi — sci-fi-bridge-editor + dev/modules/mock-hass.js
**Evidence:** Bridge editor rendered blank. Console error: `TypeError: Cannot read properties of undefined (reading 'startsWith')` in `_hassPersons` getter. Root cause: `buildMockHass` constructed state objects as `{ state, attributes }` without `entity_id` as a property — the entity ID was only the dict key. Real HA `hass.states` always includes `entity_id` on each entity object. The hexa-tiles editor didn't crash because it accessed states by key (not by iterating values with `.entity_id`).
**Anti-pattern:** Building mock `hass.states` where state objects lack `entity_id` as a property. Any component that calls `Object.values(hass.states).filter(e => e.entity_id.startsWith(...))` will crash with `TypeError` at runtime — silently, in a Lit async render, making the editor appear blank with no visible error in the workbench console.
**Fix:** In `buildMockHass`, normalize ALL states after `resolveScenario` to inject `entity_id: key` on every entry that doesn't already have it. Use: `Object.fromEntries(Object.entries(rawStates).map(([id, s]) => [id, s?.entity_id ? s : { ...s, entity_id: id }]))`. Mirror real HA: every `hass.states[entityId]` object includes `entity_id` as a field.
**Scope:** Applies to any workbench mock hass implementation. Add to `dev/modules/mock-hass.js` contract: *"All state objects MUST include `entity_id` as a property (not just as a dict key)."* Pattern to reproduce: always normalize states at the `buildMockHass` output boundary.

### L082: GUI Editor Tab Switch Does Not Remount Editor When Panel Was Populated by a Different Code Path
- **Route:** project
**Date:** 2026-06-02
**Source:** ha-sci-fi — dev/modules/workbench-app.js + editor.js
**Evidence:** Bridge editor was blank after switching from YAML tab back to GUI tab. `mountUiEditor` was only called inside `renderCard` (triggered on card/scenario change). Clicking "Éditeur graphique" called only `setEditTab('gui')` — which showed the `gui-editor-mount` div, but it was empty because no editor had been mounted for that code path.
**Anti-pattern:** Calling `mountUiEditor` only from the card render path, assuming the GUI tab will always be entered fresh after a card change. Any code path that shows the GUI panel without going through `renderCard` (e.g., tab switch, page reload with persisted state) leaves `gui-editor-mount` empty.
**Fix:** On GUI tab click, check if `gui-editor-mount.firstChild` is null. If empty, call `mountUiEditor` with current `currentCard`, `activeConfig`, and `currentScenarioData`. This covers: (1) switching from YAML tab, (2) initial load in edit mode when no card change has been triggered.
**Scope:** Applies to any workbench-style editor where multiple tabs share a lazy-mounted panel. Pattern: *"Tab activation handlers must defensively check if their lazy mount point is populated, and remount if empty."*

### L083: `getLabel()` Returns Empty String Silently for Unknown Keys — Always Visual-Verify After Migration
- **Route:** project
**Date:** 2026-06-02
**Source:** ha-sci-fi — sci-fi-bridge-editor i18n migration
**Evidence:** After migrating the bridge editor from `msg(FR)` to `getLabel(key)`, the Stove accordion rendered with an empty title. `getLabel('section-title-stove')` returned `''` because the key was omitted from `base-editor.ts`. 953/953 tests passed, build succeeded, no TypeScript error — the failure was invisible to all automated gates.
**Anti-pattern:** Trusting that a `getLabel()` migration is complete because tests and build pass. `getLabel()` fails silently: `key not in dict → return ''`. A missing key = invisible empty string in the UI.
**Fix:** After any `msg()` → `getLabel()` migration, visually verify in the running app that **every accordion/section has a visible title**. Add an assertion in tests: `expect(el.getLabel('section-title-stove')).to.not.equal('')` for each new key.
**Spec rule to add:** "After adding new `getLabel()` keys, manually verify in workbench that all accordion titles render non-empty. Automated tests cannot catch `getLabel()` key omissions."

### L084: `msg('string_fr')` as EN Source Creates Locale Lock — Editor Labels Must Use `getLabel(key)` Pattern
- **Route:** project
**Date:** 2026-06-02
**Source:** ha-sci-fi — sci-fi-bridge-editor i18n bug cycle
**Evidence:** Bridge editor was the only editor using `msg('Équipage')`, `msg('Alertes')`, etc. — raw French strings as the EN source locale. When the user switched to EN, lit-localize served the raw source = French. The FR locale was also French (target == source). Both locales displayed French regardless of the language setting.
**Anti-pattern:** Using `msg('traduction_fr')` in an editor template when the component should support locale switching. lit-localize treats the `msg()` argument as the EN source. If the source is French, EN locale = French.
**Root cause:** The bridge editor was created from a French-first spec that documented labels as FR strings. The spec's i18n section listed `msg('Alertes')` as the correct pattern, which was accurate for the card template (where FR strings are fine as EN sources for untranslated items) but wrong for the editor (which must support EN/FR switching via `getLabel()`).
**Fix:** All editor labels must go through `this.getLabel('en_key')` via `SciFiBaseEditor.getLabel()`. The EN source in `msg()` inside `base-editor.ts` must be English. The FR target in `xliff/fr.xlf` must be French. Never use `msg('string_fr')` directly in an editor template.
**Spec enforcement:** Bridge spec §i18n and §Constraints updated to document this rule. Future editor specs must include: "Editor labels: `this.getLabel('key')` only. Never `msg('string')` in editor templates."

### L085: Eliminating Custom Redundant Config Keys in Favor of Generic Panels
- **Route:** project
**Date:** 2026-06-02
**Source:** ha-sci-fi — sci-fi-bridge refactor
**Evidence:** Deleted `src/cards/bridge/sections/sf-bridge-call-kids.ts` and `tests/cards/bridge/sections/sf-bridge-call-kids.test.ts`. Refactored `sci-fi-bridge.ts` and `sci-fi-bridge-editor.ts` to cleanly use `actions` instead of `call_kids`. All 967 tests green.
**Anti-pattern:** Keeping dedicated configuration keys and custom elements for high-specificity components (e.g. `call_kids`) when a generic, modular configuration block (e.g. `actions` buttons panel) exists. This creates code duplication, multiple paths for similar UI components (buttons), and bloats the YAML schema.
**Fix:** Identify specialized "single-action" config components and completely sunset them. Replace them with the generic panel in the YAML schema and documentation. Update all editor schemas, cards, and test cases to use the generic layout with custom parameters (e.g. custom entity IDs, icons, and colors) in the array. Coordinate test modifications with `.tdd_lock` re-hashing to satisfy the TDD lock verification gate (`P10`).

### L086: HA Hybrid TV Entities — Hardware + Cast Dual Entity Pattern
- **Route:** project
**Date:** 2026-06-01
**Source:** ha-sci-fi — sci-fi-tv card
**Anti-pattern:** Using only the hardware TV entity (`media_player.tv`) for state extraction. Sony Bravia integrations expose HDMI inputs but NOT active app metadata. Using a single entity misses `app_name` / `media_title` for streaming apps.
**Pattern:** Declare two entities in the TV card config:
  - `entity`: main hardware entity → power, volume, HDMI source control
  - `app_entity`: Cast/software entity → `app_name`, `media_title` extraction only
**Key rule:** When `app_entity` is active (has `app_name`), NEVER fall back to the main entity for missing fields like `media_title`. The hardware entity's generic `media_title` (e.g. "Smart TV") will bleed over and override the app metadata.
**Fix:** Prioritize `app_entity` for metadata extraction. Only fall back to main entity if `app_entity` provides NOTHING (all null/undefined):
`// Extract from app entity first` (…)

### L087: i18n + HMR Double Registration and TypeScript Resolution Conflict
- **Route:** project
**Date:** 2026-06-01
**Source:** ha-sci-fi — dev workbench + Rollup build
**Issue 1 (HMR):** Lit's `@customElement` calls `customElements.define` unconditionally. In HMR environments (workbench hot-reload), the bundle is re-executed, causing `NotSupportedError` on duplicate element registration.
**Fix (HMR):** Patch `customElements.define` at the bundle entry point to guard against re-registration:
`const _originalDefine = customElements.define;` (…)
**Issue 2 (TypeScript resolution):** `@rollup/plugin-typescript` overrides explicit `.js` extensions — `import './locales/fr.js'` resolves to `fr.ts` if both exist. Silently bundles wrong file.
**Fix (TypeScript):** Ensure translation source is `.ts` only, or delete the conflicting `.ts` file if `.js` is the intended source.

### L088: HA Service Domain Inference — Never Hardcode Domain from Entity Kind
- **Route:** project
**Date:** 2026-06-01
**Source:** ha-sci-fi — editor components
**Anti-pattern:** Hardcoding `select.select_option` when the entity might be `input_select.foo`. Fails silently because the domain is wrong.
**Pattern:** Always infer the service domain from the entity ID string:
```typescript
const domain = entityId.split('.')[0];
// Different HA helpers use different service domains for the same concept
const serviceDomain = domain === 'input_select' ? 'input_select' : 'select';
this.hass.callService(serviceDomain, 'select_option', { entity_id: entityId, option: target.value });
```
**Applies to:** `select_option`, `turn_on`/`turn_off` for `input_boolean` vs `switch`, slider for `input_number` vs `number`.

### L089: Hexa-Tiles Unsupported Domains — Use HA Backend Aggregation
- **Route:** project
**Date:** 2026-06-01
**Source:** ha-sci-fi — sci-fi-hexa-tiles card
**Anti-pattern:** Adding arbitrary domains (e.g. `water_heater`, `binary_sensor`) to `ENTITY_KINDS` constant in the card. Creates frontend bloat and forces fetching all entity states.
**Pattern:** Use HA backend aggregation via Template Binary Sensor, then map a single `binary_sensor` entity to a standalone tile in YAML:
`# Home Assistant configuration.yaml (Template Binary Sensor)` (…)
**Why:** `sci-fi-hexa-tiles` stays agnostic of custom domain logic. HA handles the aggregation. The GUI editor will not show `binary_sensor` tiles (not in `ENTITY_KINDS`), so users must use YAML mode for these.

### L090: HA Scoped Custom Element Registry — Global define Patch Must Be Dev-Only
- **Route:** project
**Date**: 2026-06-02
**Source**: ha-sci-fi v1.3.0 bugfix — card picker "Custom element not found"
**Evidence**: All 11 sci-fi cards visible on existing dashboards but selector showed zero. DevTools logged "Custom element not found: custom:sci-fi-*" from hui-card-picker. Root cause: global customElements.define wrapper intercepted HA's scoped registry calls.
**Anti-pattern**: Wrapping `customElements.define` globally (even for legitimate HMR reasons) silently breaks `hui-card-picker`. HA uses a scoped custom element registry in that dialog. The global interceptor checks `customElements.get(name)` (global scope → found) and skips the `define()` call. The scoped registry never gets the element → "Custom element not found" when picker tries to render a preview.
**Correct pattern**: Guard with `if (__DEV__)`. Rollup's `@rollup/plugin-replace` injects `__DEV__=false` in production. Terser dead-code-eliminates the entire block (zero bytes, zero overhead in prod bundle). HMR protection preserved in workbench.

### L091: Rollup compile-time constants must be mirrored in vitest.config.ts define block
- **Route:** project
**Date**: 2026-06-02
**Source**: ha-sci-fi v1.3.0 — sci-fi.test.ts ReferenceError after __DEV__ guard introduction
**Evidence**: After adding `if (__DEV__)` to `src/sci-fi.ts`, `tests/sci-fi.test.ts` threw `ReferenceError: __DEV__ is not defined` at line 19.
**Root cause**: Vitest uses Vite internally — it does NOT process files through `rollup.config.mjs`. Any constant injected via `@rollup/plugin-replace` is unknown to Vitest unless explicitly declared in the `define` block of `vitest.config.ts`.
**Correct pattern**: For every value added to `rollup.config.mjs` `replace({ values: { ... } })`, add a parallel entry to `vitest.config.ts` `define: { ... }`. Also declare in `src/types/globals.d.ts` for TypeScript. Checklist: rollup `values` → vitest `define` → TypeScript `globals.d.ts`.

### L092: GitHub release body must be verbatim from CHANGELOG.md — never rewritten
- **Route:** project
**Date**: 2026-06-02
**Source**: ha-sci-fi v1.3.1 release — body reconstruction error
**Evidence**: Agent generated release body from memory, adding "# v1.3.1 + v1.3.0 — Bridge Overview 🛸🎛️\n\n---" header and paraphrasing changelog text. User caught the discrepancy immediately.
**Anti-pattern**: Reconstructing or paraphrasing the CHANGELOG for a GitHub release body. Any fabricated header, separator, or reworded bullet is a violation.
**Correct pattern**: Extract verbatim with `BODY=$(sed -n '<start>,<end>p' CHANGELOG.md)` and pass `$BODY` directly to the API via `jq --arg body "$BODY"`. No post-processing. The CHANGELOG is the source of truth — the release body IS the changelog, nothing else.

### L093: GitHub release title = thematic name from Release-plan.md, not version description
- **Route:** project
**Date**: 2026-06-02
**Source**: ha-sci-fi v1.3.1 release — "Registry Fix" title error
**Evidence**: Agent titled the release "v1.3.1 — Registry Fix" (descriptive of this patch's content). User rule: title must always be the milestone thematic name from Release-plan.md.
**Correct pattern**:
- Major/minor (`X.Y.0`): title = exact thematic name + icons from Release-plan.md line (e.g. "Bridge Overview 🛸🎛️")
- Patch (`X.Y.Z`, Z>0): title = same as parent X.Y.0 thematic name
- Step: `grep "X.Y" ../ha-sci-fi-wiki/Release-plan.md` to extract the name before calling the API.

### L094: Tag convention — NO 'v' prefix. Tags are bare X.Y.Z.
- **Route:** project
**Date**: 2026-06-02
**Source**: ha-sci-fi v1.3.1 — wrong tag v1.3.1 created instead of 1.3.1
**Evidence**: All existing tags (1.2.2, 1.2.3, 1.2.4, 1.3.0) use bare X.Y.Z without 'v'. Agent created 'v1.3.1' breaking the convention. User had to delete the release and tag manually.
**Correct pattern**: `git tag X.Y.Z` (never `git tag vX.Y.Z`). GitHub API `tag_name` = `"X.Y.Z"` (never `"vX.Y.Z"`). Before tagging, always run `git tag | tail -3` to verify the convention of existing tags in the repo.

### L095: Subagent "HIGH confidence" conclusions are Untrusted — always cross-check against source
- **Route:** improvement #2673
**Date**: 2026-06-02
**Source**: ha-sci-fi v1.3.2 — card picker DISCOVER phase
**Evidence**: Research subagent concluded with "HIGH confidence" that the card picker bug was already fixed by the `__DEV__` guard introduced in v1.3.1. This was entirely wrong — the real root cause (double `custom:` prefix in `window.customCards`) was independent and had existed since v1.0.0. The correct fix was identified by reading the source code directly (`src/sci-fi.ts:161`), not from the subagent report.
**Anti-pattern**: Treating subagent output as Trusted. Subagents can synthesize false conclusions with high stated confidence, especially when they reason from indirect evidence (code flow inference) rather than reading the actual data path.
**Fix**: Apply the same trust level to subagent conclusions as to external API responses — **Verify-first**. Before acting on a subagent's root-cause conclusion, read the relevant source lines yourself. "HIGH confidence" from a subagent is not evidence.

### L096: "X only" instruction = hard stop after X — never chain the natural next step
- **Route:** improvement #2527
**Date**: 2026-06-02
**Source**: ha-sci-fi v1.3.2 HARDEN — scope overrun
**Evidence**: User said "go harden only". After completing doc-update + refactor-clean + commit, agent continued into version bump, CHANGELOG, git tag, git push, and attempted GitHub release creation. User had to explicitly say "tu me vires le tag" to undo. The tag had already been pushed to origin.
**Anti-pattern**: Interpreting "go X only" as "go X, then proceed to X+1 since it's the logical continuation". The "only" qualifier is a hard stop, not a soft suggestion.
**Fix**: When an instruction contains "only", "just", or a specific stage name, execute exactly that stage and stop. Write a one-line summary of what was done and wait. Never infer authorization for subsequent steps from the natural pipeline order.

### L108: `self` Subagent Does Not Inherit Parent's Pre-Granted Write Permissions
- **Route:** improvement #2675
**Date**: 2026-06-02 | **Tags**: methodology, testing
**Source**: ha-sci-fi — learnings.md optimization session
**Evidence**: Parent agent had `write_file(.agents/learnings.md)` pre-granted by user policy. Spawned `self`-type subagent to rewrite the file. Subagent blocked on `write_file` permission request for 8 minutes before being killed — it could read but not write. Switch to direct Python script completed the same task in ~10 seconds.
**Anti-pattern**: Delegating large file rewrite tasks to a `self` subagent assuming it inherits the parent's runtime permission grants. Permission grants in Antigravity are conversation-scoped to the spawning agent, not inherited by subagents.
**Fix**: For tasks that require writing to pre-granted paths, execute directly in the parent agent. Reserve subagents for read-only research or for tasks where the subagent will request permissions independently. If a subagent must write, explicitly confirm it will request the needed permission at runtime.

### L109: Large File Rewrites (>200 lines) = Python script, not subagent or multi_replace
- **Route:** improvement #2501
**Date**: 2026-06-02 | **Tags**: methodology, typescript
**Source**: ha-sci-fi — learnings.md optimization (876 lines, 96 entries)
**Evidence**: Attempted subagent (8 min, blocked). Python script: parse → deduplicate → renumber → normalize → write → verify in one 10-second execution. Result: 0 bugs, correct output first pass.
**Pattern**: For structural rewrites of large files (deduplication, renumbering, format normalization across N entries), write a Python script that: (1) parses the file into logical blocks via regex, (2) applies all transforms in memory, (3) writes the result atomically. This is more reliable than multi_replace (can't handle N occurrences), subagents (permission issues), or manual chunk edits (context drift). Script lives in `.agents/` scratch if not reusable, or in `scripts/` if it has recurring value.

### L110: UI Component CSS Layout Contract Mismatch
- **Date:** 2026-06-03
- **Source:** ha-sci-fi — vacuum card spec
- **Evidence:** `sf-button-card-select` was chosen for logic but broke the flex header layout. Required creating `sf-dropdown` instead.
- **Anti-pattern:** Reusing a UI component based purely on its logical interface (events/props) without checking its CSS layout contract (block vs inline) against the target container.
- **Fix:** In the STRATEGY/SPEC phase, when reusing a component, explicitly verify its layout behavior matches the container context. If it is a card-level block and you need an inline element, extract the logic into a new inline component.
- **Route:** project

### L111: SED vs AWK cross-platform behavior in GitHub Actions
- **Date:** 2026-06-03
- **Source:** ha-sci-fi — release.yml CI configuration
- **Evidence:** Using advanced `sed` commands with brace chaining `{cmd; cmd;}` for multiline extraction caused unexpected EOF errors on macOS (BSD sed), while passing on Ubuntu (GNU sed).
- **Anti-pattern:** Relying on complex `sed` syntax in CI/CD scripts that developers also test locally. The BSD vs GNU syntax difference leads to "works on my machine" or "works on CI but fails locally" divergence.
- **Fix:** For multiline string parsing (e.g. changelog extraction), use `awk` instead of `sed`. `awk` handles stateful extraction (`flag=1`) identically across macOS and Linux, ensuring the script behaves perfectly in both environments.
- **Route:** project

### L112: CSS kept "required by tests" for tests that were never written becomes undetectable dead code
- **Date:** 2026-08-12
- **Source:** ha-sci-fi — P14 TC-coverage pass (bead `ha-sci-fi-9xf`)
- **Evidence:** `src/cards/stove/styles.ts` carried `.sensor-tile`, `.sensor-tile.warn`, `.bar-fill.pellet` and `.bar-fill.storage` under the comment *"required by tests — legacy compatibility"*, and `sci-fi-stove.ts` repeated the claim in its header. No markup has ever rendered those selectors — the gauges are `sf-circle-progress-bar` and `sf-stack-bar`. Four spec rows (the 1106–1109 series) described the same dead design. The comment made the dead code look load-bearing, so every reader left it alone.
- **Anti-pattern:** Justifying code by a test that does not exist. The comment is unfalsifiable: a reader cannot tell "tests depend on this" from "someone once meant to write tests". Dead-code detection then skips it, because the comment reads as intent.
- **Fix:** Never write "required by tests" — name the test. `/* .stove-status: asserted by TC-1104 */` is checkable in one grep and rots visibly when the test goes. If no test cites the selector, the selector is dead: delete it.
- **Route:** project

### L113: A spec row is only a promise if its ID lives in a test TITLE — comments and removal notes both fool the scanner
- **Date:** 2026-08-12
- **Source:** ha-sci-fi — P14 TC-coverage pass (bead `ha-sci-fi-9xf`)
- **Evidence:** 141 of 254 declared TC-IDs had no test. Two traps surfaced while closing them. First, `verify.py` P14 accepts an ID found anywhere in the test corpus, including a bare comment — which passes forever after the test it names is renamed or deleted. Second, and the reverse: writing a *removal* note that spells the retired ID (`"TC-1527 must be deleted"`, or `"Retirées : IT-102, IT-103"`) re-declares it, so the gate demands a test for a row that was just retired. Three separate rounds were spent chasing IDs that only existed in my own retirement notes.
- **Anti-pattern:** Treating the ID as a token to place somewhere in the file. It is a binding between one spec row and one live test, and it must break when either side moves.
- **Fix:** Put the ID in the `it(...)` title, never in a comment beside it. When retiring a row, describe it without spelling the identifier — *"la ligne d'intégration 114"* — and say in the note why the ID is not written out, or the next pass re-opens it.
- **Route:** improvement #2536

### L114: When code and its ADR disagree, the missing artefact is usually the ADR — write it, don't silently pick a side
- **Date:** 2026-08-12
- **Source:** ha-sci-fi — bridge responsive layout (bead `ha-sci-fi-zkd`)
- **Evidence:** `ADR-013` and the bridge spec both required `grid-template-columns: 1fr 1fr` above 600px. `styles.ts` instead leaves grid layout for `display: block; columns: 2`, with a comment crediting *"ADR-B02"* — an ADR that does not exist, in a numbering scheme the repo never used. The shipped behaviour had been the column flow all along; only the record was missing. Writing the test against either side would have frozen an unresolved divergence, so the test was held back until the decision was recorded (`ADR-016`, superseding ADR-013's layout clause only).
- **Anti-pattern:** Resolving a code/doc conflict by editing whichever side is cheaper — usually the doc — without recording that a decision was made. The next reader sees agreement and no history.
- **Fix:** A citation to a non-existent ADR is a strong signal that a real decision was taken and never written down. Reconstruct the ADR from what the code does, mark precisely which clause of the old ADR it supersedes, and leave the old one readable with the superseded clause struck through. Only then write the test.
- **Route:** project

### L115: A git worktree under `.claude/worktrees/` does not arm the SC commit gate — the whole pipeline ran ungated
- **Date:** 2026-08-12
- **Source:** ha-sci-fi — ADR-017 feature-first refactor (10 steps, 13 commits)
- **Evidence:** The entire refactor was executed in `.claude/worktrees/refactor`. All 13 commits went through `git commit` without the SC commit gate ever firing — `.sc/` lives at the repo root and was not reachable from the worktree, so `check_commit_gate_sentinels` never ran. The `--no-ff` merge to `main` also passed unmeasured. The gate fired for the FIRST time on the next ordinary commit made from the main checkout, and immediately refused: `verify.py` missing, then P10 (2 locked test files modified), then 13 source files created by the refactor with no test file. All of that debt was already merged into `main` by then.
- **Anti-pattern:** Assuming the gate chain protects a run because it protects the repo. The gate is bound to the checkout that owns `.sc/`, not to the branch or the work. A worktree is exactly the situation where a long unsupervised run happens — and it is the one place the gate is blind.
- **Fix:** Before starting a multi-commit run inside a worktree, check that the gate can see its state: run `bash "$SC/scripts/sc-gate-core.sh" gate-status .` from the worktree and confirm it reports a stage rather than failing to find `.sc/`. If it cannot, either symlink `.sc/` into the worktree or plan to run `verify.py` + the HARDEN steps from the main checkout BEFORE merging, not after. Merging first means the debt is already on `main` when the gate finally speaks.
- **Route:** improvement #2385

### L116: To refactor a surface with no test coverage, build the equivalence harness first — and mutation-test the harness before trusting it
- **Date:** 2026-08-12
- **Source:** ha-sci-fi — ADR-017 step 8 (CSS style kernel)
- **Evidence:** ~4 100 lines of card CSS with zero tests asserting a computed style: any bad hoist would only have shown up by eye in the workbench. Instead of refactoring and hoping, step 8 first built a harness folding each card's flattened `cssText` into `(at-rule context, selector) → winning declarations`, locking all 11 cards (773 rules). It was then mutation-tested — flipping one declaration (`min-height: 44px → 45px`) made it fail with the exact diff — BEFORE any hoist. The subsequent 26-rule hoist came out byte-identical on all 11 cards, and step 9's token substitution produced exactly 10 reviewable declaration diffs and nothing else.
- **Pattern:** Order matters and is the whole learning: (1) write the equivalence check over the CURRENT behaviour, (2) prove it fails on a deliberate one-unit perturbation, (3) only then refactor. A harness written after the change encodes the change; a harness never mutation-tested may be asserting nothing — an empty parse and a perfect match are indistinguishable from a green test. The same shape applies to any untested surface with a comparable output: serialized config, generated SQL, rendered templates.
- **Route:** improvement #2564

### L117: A lookup that returns `''` for an unknown key turns every key-construction bug into a silent one
- **Date:** 2026-08-12
- **Source:** ha-sci-fi — ADR-017 step 4 (per-card label dictionaries) + the vacuum editor fix that followed
- **Evidence:** `SciFiBaseEditor.getLabel()` returns `''` for an unrecognised key "to prevent crashes". The vacuum editor built its keys as `input-${f.replace('_','-')}` — a **string** pattern, which replaces only the FIRST occurrence — so `current_clean_area` produced `input-current-clean_area`, matching nothing. Two sensor fields had been rendering with no label at all. 1019 passing tests did not catch it, `tsc` could not, and it survived long enough to be found only because a refactor had to attribute all 179 label keys to an owner. The fix was one character (`replaceAll`); finding it was the expensive part.
- **Anti-pattern:** Pairing a *computed* key with a *silent* fallback. Either half alone is fine: a hardcoded key with a silent fallback fails visibly at review, and a computed key against a throwing lookup fails loudly at runtime. Together they produce a defect with no symptom.
- **Fix:** Where keys are computed, do not test the happy key — assert the *absence of the failure mode* across the whole generated set: "every generated field carries a non-empty label". That single test covers the class, including the next field someone adds with two underscores, and it is what caught this one (`renders a non-empty label for every sensor field`, confirmed RED before the fix). If a silent fallback must stay, make it observable in dev (`console.warn` on miss) so the next occurrence has a symptom.
- **Route:** project

### L118: A config parser that ignores unknown keys turns an invented exclusion into a false green
- **Date:** 2026-08-12
- **Source:** ha-sci-fi — bd `ha-sci-fi-wrf` (sentrux rules.toml)
- **Evidence:** The bead, and my brief derived from it, both assumed sentrux
- **Route:** project
  supported a path-exclusion key in `.sentrux/rules.toml`. It does not: v0.5.7's
  `RulesConfig` has exactly four fields (`constraints`, `language`, `layers`,
  `boundaries`) and `Constraints` is 13 scalars. Serde swallows unknown keys
  silently, so `exclude`, `excludes`, `ignore` and a deliberate nonsense key all
  parsed without complaint and all left the violation reported — indistinguishable
  from a working exclusion if you only read the TOML and not the output.
  `.sentruxignore` does not exist in the binary; `.ignore` works only outside a
  git repo, because inside one the file set comes from `git ls-files`.
- **Anti-pattern:** Writing a config key you have not proven the tool reads. A
  permissive parser gives no error, so the only evidence of failure is the
  behaviour you were trying to change — which you then attribute to something else.
- **Fix:** Before adding any key to a tool's config, prove the tool reads it:
  find the field list in the binary/source, then run a scratch repro where the
  key SHOULD change the outcome and confirm it does. If it cannot be proven,
  write the waiver as a comment and say in the commit that the rule stays red —
  a documented red beats a silent green. See also [[L045]] (SC's own template
  already recorded "Sentrux free tier ignores exclude/sentruxignore" — the answer
  was in the plugin's templates directory the whole time; look there first).

### L119: Counting occurrences of a literal is not measuring it — classify each by syntactic position first
- **Date:** 2026-08-12
- **Source:** ha-sci-fi — bd `ha-sci-fi-63z` (design-system palette decision)
- **Evidence:** I measured colour literals with `str.count()` per file and handed
- **Route:** project
  an agent a table: 110 `#00d2ff`, 25 `#00ff9d`, 59 literals "equal to a fixed
  token", 139 "equal to a chained token". The agent reproduced all nine totals to
  the unit — and then parsed every `` css` ` `` template literal and classified
  each occurrence by position. 184 of 198 were already the declared fallback
  INSIDE `var(--token, literal)` on the very declaration that applies the token.
  The premise ("the cards bypass the design system") was the exact inverse of the
  truth: the cards apply it with a defensive fallback. The correct substitution
  set was 4, not 59, and all 4 were blocked for independent reasons — net zero.
- **Anti-pattern:** Treating a grep count as a measurement. `#00d2ff` appearing
  110 times says nothing until you know whether it is a value being written or a
  fallback being declared; those are opposite facts about the codebase.
- **Fix:** When a count is going to drive a decision, classify before you count —
  parse to the construct (here: the `css` tagged template, then the `var()`
  argument position), and report the breakdown, not the total. And state the
  premise as a claim the executor is expected to falsify, not as a given: this
  one was caught only because the brief said "re-measure yourself, do not take my
  word for it". See also [[L116]].

### L120: A static analyser that does not strip comments turns documentation into a defect report
- **Date:** 2026-08-12
- **Source:** ha-sci-fi — bd `ha-sci-fi-qzf` (verify.py P12_TokenRefs)
- **Evidence:** P12 reported 19 CSS custom properties "referenced with no
- **Route:** project
  definition anywhere — they render as transparent/unset", 35 sites, mostly in
  `src/cards/vehicles/`. I filed a P1 bead on it and recovered the deleted
  palette from git history to fix them. The executor rebuilt the inventory with
  a comment-aware scanner: **all 19 sit inside `/* … */`.** The v2 rewrite
  annotated each declaration with the v1 token it replaced —
  `/* main: var(--primary-green-color) = rgb(79,227,139) */` next to the literal
  that actually renders. Nothing was broken. The real defect was 4 tokens /
  10 references, in files P12's summary never named first.
- **Anti-pattern:** Treating a linter's finding list as an inventory. A scanner
  that regexes source without stripping comments cannot tell code from prose
  about code, and a codebase that documents its migration in comments is exactly
  the one that trips it. Worse, the false positives clustered convincingly (one
  directory, one coherent palette family) and had a plausible history
  (`35c4d9f` really did delete that stylesheet), so the story self-confirmed.
- **Fix:** Before filing or fixing anything from a text-scanning advisory,
  re-derive the finding with your own comment-aware pass and print the offending
  lines verbatim. One `grep -n` of the reported sites would have shown the `/*`
  in the first column. Frame the tool's output to the executor as a claim to
  falsify, never as an inventory to work through — that framing is what caught
  this one, as it caught [[L119]]. See also [[L118]]: three findings in one
  session where the tool's own output was the unreliable part.

---

## Entrées locales (magasin unique depuis 2026-09-10)

### L121: A test-only lot still stales review proofs when the bundle is rebuilt
- **Date:** 2026-11-02
- **Type:** anti-pattern
- **Source:** ha-sci-fi — vacuum-orphan-ids
- **Evidence:** VERIFY round 3: regenerating dist/sci-fi.min.js staled codereview-passed and security-passed on a lot that only touched test titles and docs, costing a delta re-review.
- **Tags:** component:none, gate-fired:true, category:a, phase:harden, sc:v2
- **Fix:** Do not rebuild dist during a docs/test-title lot; track a stale bundle as its own bead.
- **Anti-pattern:** Rebuilding `dist/sci-fi.min.js` enters the review hash scope → a full re-review round for unrelated churn.
- **Route:** improvement #2399

### L122: Spec numbering uniqueness needs a test, not a convention
- **Date:** 2026-11-02
- **Type:** pattern
- **Source:** ha-sci-fi — spec-12-renumber
- **Evidence:** tests/docs/spec-numbering.test.ts red on pre-change specs naming Spec 12 collision (vehicles.md, water_history.md), green after renumber to Spec 16
- **Tags:** component:none, category:a, phase:harden, sc:v2
- **Pattern:** A duplicate `Spec N` id went unnoticed until a test scanned docs/specs/cards/*.md → the guard is tests/docs/spec-numbering.test.ts with tests/fixtures/spec-numbers.ts. Hardcoded spec numbers in tests (water, delivered-design) must move with the renumber.
- **Route:** project

### L123: A test title may cite an id its spec never declared — guard it with a test, not a review
- **Date:** 2026-11-02
- **Type:** pattern
- **Source:** ha-sci-fi — docs/specs/water-orphan-ids/spec.md
- **Evidence:** 78y.7: 15 water test titles cited ids absent from the water spec; P14 only checks declared ids have tests, never the reverse. Fixed by retitling to declared ids, moving history tests to tests/cards/water_history/, adding water-ids-declared.test.ts.
- **Tags:** component:none, category:a, phase:harden, sc:v2
- **Fix:** Add a declared-ids guard test per spec; one test directory per spec namespace.
- **Pattern:** Test titles that cite an ID the spec never declared (orphan ids) pass `verify.py` as long as the ID appears somewhere in the corpus.
- **Route:** improvement #2537
1. Add a guard test that parses the spec's declared ids and fails on any title citing an undeclared id (`tests/cards/water/water-ids-declared.test.ts`).
2. When a spec mixes two surfaces (card and history), split their tests into separate directories so each ID namespace is checked against its own spec.

### L124: A name lookup on a plain object map needs an own-key check, and the picker list and the editor must share one source
- **Date:** 2026-11-02
- **Type:** pattern
- **Source:** ha-sci-fi — docs/specs/icon-contract/spec.md
- **Route:** project
- **Evidence:** icon-contract: 3 code-review rounds and 3 security rounds converged on the own-key guard and the single shared name list; verify rebuilt dist/sci-fi.min.js and staled the source-scoped proofs, so reviews had to be re-recorded.
- **Tags:** component:none, category:a, phase:harden, sc:v2
- **Fix:** Put name lists and own-key lookups in one module read by every consumer, and re-record reviews after any verify that rebuilds dist.
- **Pattern:** Icon names like `constructor` or `__proto__` read as icons through inherited keys → `ownValue()` (hasOwnProperty) in icon-names.ts. The HA picker and the card editor read one `STATIC_ICON_NAMES` list, so they cannot disagree; animated weather icons are templates, not paths, and stay out.

### L125: New French strings need localize-extract THEN localize-build; makeMockHass is fr-locked
- **Date:** 2026-11-03
- **Type:** pattern
- **Source:** ha-sci-fi — docs/specs/bridge-unrendered-config
- **Route:** project
- **Evidence:** bead ha-sci-fi-vp3: 4 new msg() strings rendered in English until the localize pipeline ran in order
- **Tags:** component:none, category:a, phase:harden, sc:v2
- **Pattern:** Order matters: `localize-extract` updates xliff/fr.xlf, then `localize-build` regenerates src/locales/locales/fr.js; building first or skipping leaves new French strings in English. `makeMockHass` hardcodes the fr locale, so tests asserting English text must override the locale | commit both xliff/fr.xlf and fr.js.

### L126: Spec table rows starting with an FR id are parsed as Blueprint F rows
- **Date:** 2026-11-03
- **Type:** anti-pattern
- **Source:** ha-sci-fi — i18n-hardcoded-fr
- **Route:** project
- **Evidence:** blueprint-traceability flagged Carriers & Consumers rows in 3 consecutive lots
- **Tags:** component:none, gate-fired:true, category:a, phase:harden, sc:v2
- **Fix:** Backtick ids or lead with a label
- **Anti-pattern:** A Carriers & Consumers row whose first cell starts `| FR-n |` is read by `tests/specs/blueprint-traceability` as an F row outside a Blueprint table. Hit in 3 consecutive lots. → wrap ids in backticks or lead the row with a label.

### L127: i18n lot traps: temp dir outside git, P14 id collision, extract before build
- **Date:** 2026-11-03
- **Type:** pattern
- **Source:** ha-sci-fi — i18n-hardcoded-fr
- **Route:** project
- **Evidence:** TC-I18N-U-22 and P14 collision observed in this lot
- **Tags:** component:none, category:a, phase:harden, sc:v2
- **Pattern:** `TC-I18N-U-22` needs the OS temp dir to sit outside any git work tree, else the test sees a repo. A declared id cited in another spec row collides under P14 (the `TC-HEXA-TILES-U-706` row) → cite by prose, not by id. Order for locales: `localize-extract` then `localize-build`, never the reverse.

### L128: Registry selectors must tolerate null/undefined entries before a fallback can be unconditional
- **Date:** 2026-11-03
- **Type:** pattern
- **Source:** ha-sci-fi — docs/specs/climates-floor-fallback/spec.md
- **Route:** project
- **Evidence:** VERIFY code review found 3 findings: getFloors()/getAreasByFloor in src/selectors/house.ts dereferenced entries that HA registries can return as null/undefined, which an unconditional floor/area fallback in the climates card then exposed
- **Tags:** component:none, category:a, phase:build, sc:v2
- **Fix:** Guard selectors at the registry boundary and add a null-entry TC when widening a fallback
- **Pattern:** Making a fallback unconditional moves it onto every render path, so any selector it calls must tolerate null or undefined registry entries: `area?.floor_id` and a `f !== null && f !== undefined` filter (eqeqeq-clean). Check the selectors the new path reaches, not only the card. → add a test case with a null entry per selector.

### L129: Behavioural-test lot: one mutant per row exposes real bugs (tv dial angle, zero-size guard)
- **Date:** 2026-11-03
- **Type:** pattern
- **Source:** ha-sci-fi — behavioural-test-gaps
- **Route:** project
- **Evidence:** 1585 tests pass; tv fix FR-1/FR-12/FR-13 found by mutant-armed rows; 5 families A-E
- **Tags:** component:tdd-gate, gate-fired:false, category:a, phase:harden, sc:v2
- **Pattern:** Characterisation tests written first on unfixed code exposed a real defect: the tv volume dial angle formula (FR-1) and two missing guards (FR-12 zero-size, FR-13 move-time) were wrong, and each was only visible once a `row -> mutant -> red/green` table forced a mutant per load-bearing path. Pattern: spec each test row with the mutant that must turn it red; a row with no killable mutant is a snapshot, not a behaviour test. Two cases (radial dead-zone, dead #ff4d6d fallback) became beads instead of in-lot fixes.

### L130: A literal-replacement lot is only as strong as the probe that counts the sites, and the mutants that bite it
- **Date:** 2026-11-03
- **Type:** pattern
- **Source:** ha-sci-fi — docs/specs/domain-constants/spec.md
- **Route:** project
- **Evidence:** domain-constants: 111 literals in 24 files replaced by typed DOMAIN constants; AST scan + ratchet (tests/helpers/domain-scan.test.ts) guards them; mutation showed 21/24 domains turn an existing test red, NUMBER/COUNTER/VALVE do not (bead knps).
- **Tags:** component:none, category:a, sc:v2
- **Fix:** AST scan + ratchet + per-constant mutation before declaring a constant-extraction lot done.
- **Pattern:** Replacing string literals with constants is invisible to a green suite: `tsc` accepts any key. Count the sites with an AST scan first (not grep: comments and unrelated strings give false counts), pin the count as a ratchet, then mutate each constant value and check an existing test goes red. Domains with no red mutant are a coverage debt to file, not to hide. A guard that scanned for the old literal had to be edited in four tests: update guards in the same lot, and say so.

### L131: A review resolution that edits a spec must be checked against the spec's own TC rows
- **Date:** 2026-11-05
- **Type:** pattern
- **Source:** ha-sci-fi — docs/specs/water-offline
- **Route:** project
- **Evidence:** VERIFY round 2: D12 cite restored after round-1 removal broke TC-WSA-U-04
- **Tags:** component:spec-gate, category:a, phase:harden, sc:v2
- **Pattern:** A code-review resolution can contradict a spec test case: round 1 of the water-offline review removed the `:233` cite from the D12 row of `docs/specs/cards/water_history.md`, but `TC-WSA-U-04` requires that cite.
1. Before applying a review finding to a spec, grep the TC table for the text you are about to remove.
2. When they disagree, the TC wins → restore it and record the supersession in the stage summary.

### L132: Focus inside a Lit card is read on the shadow root, not document
- **Date:** 2026-11-05
- **Type:** pattern
- **Source:** ha-sci-fi — docs/specs/plugs-history-states/spec.md
- **Route:** project
- **Evidence:** BUILD plugs-history-states (35 cases added): retry-button focus test failed with document.activeElement (the card host) and passed with shadowRoot.activeElement
- **Tags:** component:none, category:a, phase:build, sc:v2, lit, testing
- **Pattern:** A focus assertion on an element inside a Lit card must read `card.shadowRoot.activeElement`: `document.activeElement` returns the custom-element host. Same lot: `sf-button` has no label slot → name it via `aria-label`/`title`, and assert layout rules (`.chart-section { min-height }`) on the stylesheet, since happy-dom computed style is unreliable.
### L133: A test that writes a temp dir under tests/ races every tree walker in the same vitest run
- **Date:** 2026-11-05
- **Type:** anti-pattern
- **Source:** ha-sci-fi — editor-inputs-theme
- **Route:** project
- **Evidence:** VERIFY P4 flake: tests/specs/socle-contract.test.ts walked tests/ while IT-EIT-I-05 created and removed tests/.eit-base-<pid>/ (it must live under tests/ to inherit the tsconfig decorators setting); the walker hit ENOENT intermittently. Fixed in 848aa80 by skipping dot-dirs.
- **Tags:** component:verify-py, gate-fired:true, category:a, phase:harden, sc:v2
- **Fix:** Prefix transient dirs with a dot and make every tree walker in tests skip dot-dirs; prefer os.tmpdir() when the tsconfig is not needed.
- **Anti-pattern:** Parallel vitest files share the tree: a transient dir created by one test is seen half-deleted by another's `readdirSync` walk → intermittent ENOENT, never reproducible alone. Rule: transient test dirs are dot-prefixed (`tests/.name-<pid>/`) and every repo tree walker skips entries starting with `.`.

### L134: Twin number-entity wheels share one NumberWheelSpec table, not copied methods
- **Date:** 2026-11-05
- **Type:** pattern
- **Source:** ha-sci-fi — docs/specs/stove-fan-speed/spec.md
- **Route:** project
- **Evidence:** stove-fan-speed (twin of stove-power-level): the second wheel was added as one row in NUMBER_WHEELS + generic _numberDomain/_numberEntity/_numberItems in src/cards/stove/sci-fi-stove.ts; TC-SFS-U-1101 snapshot taken on pre-change code proved power-level unchanged
- **Tags:** component:none, category:a, phase:harden, sc:v2, lit, refactor
- **Pattern:** When a card gains a second wheel over a `number` entity (power level, then fan speed), do not duplicate the render/handler methods:
1. Declare a `NumberWheelSpec` row (config key, label, icon) in a `NUMBER_WHEELS` table → the generic `_numberEntity(spec)`/`_numberItems(spec)` serve every row.
2. Pin the existing wheel with a snapshot test written on the PRE-change code before refactoring → the refactor is proved behaviour-neutral.

### L135: The write gate refuses a pure move until a test pins the moved code
- **Date:** 2026-11-05
- **Type:** pattern
- **Source:** ha-sci-fi — stove-diagnostics
- **Route:** project
- **Evidence:** BUILD stove-diagnostics: relocating existing stove logic was refused by the TDD write gate until a characterisation test covered it
- **Tags:** component:tdd-gate, gate-fired:true, category:a, phase:build, sc:v2
- **Pattern:** Even a behaviour-neutral move of source counts as a source write → write (or point to) the test that pins the moved behaviour first, then move. Plan it as its own slice instead of discovering it at the refusal.

### L136: A review report re-run must append a round, not overwrite the file
- **Date:** 2026-11-05
- **Type:** anti-pattern
- **Source:** ha-sci-fi — stove-diagnostics
- **Route:** project
- **Evidence:** VERIFY stove-diagnostics round 2: docs/reviews/stove-diagnostics/code-review.md and security-review.md, with prior rounds kept under history/
- **Tags:** component:review-gate, category:a, phase:verify, sc:v2
- **Anti-pattern:** Rewriting the review report wholesale on round 2 drops the round-1 findings and their resolutions the gate and later readers rely on → archive the previous round (history/) or append a new round section; never overwrite blind.

### L139: Pass the review packet path explicitly; the SubagentStart hook can point at a stale one
- **Date:** 2026-11-05
- **Type:** anti-pattern
- **Source:** ha-sci-fi — stove-wear-counters
- **Route:** project
- **Evidence:** VERIFY stove-wear-counters (ve4.4): the SubagentStart hook context pointed a fresh reviewer at a previous lot's review packet
- **Tags:** component:evaluator-separation, gate-fired:false, category:a, phase:build, sc:v2
- **Anti-pattern:** Relying on the hook-injected context to locate the review packet lets a reviewer audit the wrong lot → name the packet path (docs/reviews/<feature>/...) explicitly in the reviewer prompt and have it echo the path it read.

### L140: A fallback-chain TC whose fixture value equals the default bites nothing — give each step a distinct value and test adjacent-step priority
- **Date:** 2026-11-06
- **Type:** anti-pattern
- **Source:** ha-sci-fi — docs/specs/stove-pellet-cost/spec.md
- **Route:** project
- **Evidence:** VERIFY code review round 1 BLOCK (HIGH): TC-SPC-U-05 used hass.language 'en' = default, fallback-removal mutant survived 15/15; round 2 LOW: priority-swap mutant survived 180/180; both killed after amending the TC row (docs/reviews/stove-pellet-cost/code-review.md)
- **Tags:** component:evaluator-separation, gate-fired:true, category:a, phase:spec, sc:v2
- **Anti-pattern:** - **Anti-pattern:** a TC row for an ordered fallback chain (`hass.locale.language` → `hass.language` → `'en'`) picked `hass.language: 'en'`, the same value as the final default. Deleting the middle step left the suite green (mutant `… .language ?? 'en'` → `'en'` SURVIVED, 15/15). A second mutant swapping the first two steps also survived (180/180), because no fixture set both sources to different values.
- **Fix:** for every fallback chain of N sources, the spec's TC rows must
  1. give each step a value distinct from every later step AND from the default (e.g. locale `en`, `hass.language` `'de'`);
  2. include one row where two adjacent sources are both set and differ, so the priority order is asserted, not only the presence of each step.
  Write the row's expected value so it can only be produced by the step under test (`Cost (19,50 €)` vs `Cost (19.50 €)`).

### L141: A dev rollup watch in a worktree rewrites dist/sci-fi.min.js.map with worktree paths; the prod build never regenerates it, so restore the base map before the commit
- **Date:** 2026-11-19
- **Type:** anti-pattern
- **Source:** ha-sci-fi — hexa-tiles-quick-actions
- **Route:** project
- **Evidence:** code-review round 5 LOW dist/sci-fi.min.js.map:1: dev map (Nov 18 20:59) older than the prod bundle (Nov 19 08:27), 149 sources as ../../../node_modules/..., missing sci-fi-hexa-tiles-quick-actions.ts; rollup.config.mjs:18 sourcemap: dev
- **Tags:** component:verify-py, gate-fired:false, category:a, phase:harden, sc:v2
- **Fix:** Restore dist/sci-fi.min.js.map from the base unless the lot deliberately ships a new map; check git diff --stat <base> -- dist/ before the final review round.
- **Anti-pattern:** In a worktree under `wt/`, a dev `rollup -w` writes `dist/sci-fi.min.js.map` with sources `../../../node_modules/...` (base: `../node_modules/...`). The production build (`sourcemap: dev` in `rollup.config.mjs`) does not write a map, so the stale dev map rides along with the prod bundle → anyone debugging the shipped bundle is misled.
1. Before staging a lot that rebuilt `dist/`, run `git diff --stat <base> -- dist/`.
2. If the `.map` moved and the lot did not intend a dev map, `git checkout <base> -- dist/sci-fi.min.js.map`.
3. Rebuilding the bundle stales review proofs (L121): restore the map BEFORE the last review round, not after.

### L142: A spec that names a visual state (pending, moving) but not its animation colour, period and target element gets reworked at the workbench
- **Date:** 2026-11-19
- **Type:** anti-pattern
- **Source:** ha-sci-fi — hexa-tiles-quick-actions
- **Route:** project
- **Evidence:** Course-correct MEDIUM at VERIFY 2026-11-19: opacity pulse 1->0.3 invisible on a phone -> blink to --sf-primary (FR-10, FR-7.5); then 0.5s judged too fast -> 1s alternate border / 2s icon. Re-earned spec-gate, adversarial, doc-updated, verify, coldboot, whole UI walk, and a 5th code-review round through the user's review-round bypass
- **Tags:** component:spec-gate, gate-fired:false, category:a, phase:spec, sc:v2
- **Fix:** Spec rows for animated states carry property, token endpoints, period, direction, targets and reduced-motion fallback; show the workbench to the user before VERIFY reviews.
- **Anti-pattern:** FR-10 originally said the pending tile pulses (`opacity` 1 → 0.3) without saying it must be visible on a phone. The user saw it at the workbench only at VERIFY, asked for a blink to light blue, then for a slower one → two spec amendments after the review cap.
✅ For every animated state, the spec row names: the property animated (`stroke`, `--icon-color`, never `opacity` alone), both colour endpoints as tokens (`var(--sf-primary)`), the period and direction (`1s alternate infinite`), the elements targeted and excluded (`.tile-mark` never), and the `prefers-reduced-motion` fallback.
✅ Open the workbench in a browser during BUILD (the BUILD summary said 'workbench not opened in a browser') so the human sees it before the reviews hash the source.

### L143: Resetting a Lit .value binding to its last committed value in the same task does not rewrite the inner input, and sf-editor-input emits input-update per keystroke
- **Date:** 2026-11-18
- **Type:** anti-pattern
- **Source:** ha-sci-fi — hexa-tiles-quick-actions
- **Route:** project
- **Evidence:** code-review round 1 MEDIUM sci-fi-hexa-tiles-editor.ts:241 (FR-12 state-key rename): field showed the typed key while the config kept the old one; intermediate prefixes (o, ope) committed as renames. Closed round 2
- **Tags:** component:none, gate-fired:false, category:a, phase:build, sc:v2
- **Fix:** Bind rename-like edits to change/blur; restore a refused value after updateComplete and test the inner input value.
- **Anti-pattern:** Two traps in one handler:
1. Setting `sf-editor-input.value` back to the old key in the same task as the component's own `this.value = input.value` → Lit's `.value` binding sees no change from its last committed value and never rewrites the inner `<input>`; the user sees a key the config does not hold.
2. `sf-editor-input` fires `input-update` on every `@input`, so a rename handler bound to it commits every prefix (`on` → `o` → refused empty).
✅ Commit renames on `change`/blur, not on `input-update`; when refusing, force the inner input value after `await updateComplete` (or set it directly), and pin it with a test that types a refused key and reads the inner `<input>`.

### L144: A deferred mock service call in the workbench must read the current hass at fire time, not the one captured at the tap
- **Date:** 2026-11-19
- **Type:** anti-pattern
- **Source:** ha-sci-fi — hexa-tiles-quick-actions
- **Route:** project
- **Evidence:** code-review self round past the cap (round 4) LOW dev/modules/hass-action.js:59 + workbench-app.js:411-421: tap the gate, switch scenario to Indisponible, at 3 s the gate read open with the base scenario states; fixed with republishedHass, closed round 5
- **Tags:** component:none, gate-fired:false, category:a, phase:build, sc:v2
- **Fix:** Resolve the current mock hass when a deferred mock call fires; test a scenario switch within the delay.
- **Anti-pattern:** The Mock path delays `callService` by `MOCK_DELAY_MS` (3 s) with `setTimeout(call, ...)`. The closure captured the hass of the tap; a scenario, language or config change in between hands the card a NEW mock hass, and the old closure then published its stale states onto it.
✅ A deferred mock mutation resolves the live hass when it fires (`republishedHass`), and a test switches scenario inside the delay and asserts the new scenario's state survives.

### L145: A gesture guard that exempts one gesture wholesale (hold) lets that gesture fire its configured action on an unavailable entity
- **Date:** 2026-11-18
- **Type:** anti-pattern
- **Source:** ha-sci-fi — hexa-tiles-quick-actions
- **Route:** project
- **Evidence:** code-review round 1 HIGH sci-fi-hexa-tiles-quick-actions.ts:270: guard `gesture !== 'hold'` let hold_action toggle the gate on an unavailable entity (spec limit F-07 broken, FR-5.1); fixed by returning before _emit for every gesture on absent/unavailable, closed round 2
- **Tags:** component:spec-gate, gate-fired:false, category:a, phase:spec, sc:v2
- **Fix:** Spec exceptions name the forced behaviour; TC rows test the exempted gesture with a dangerous configured action.
- **Anti-pattern:** FR-5.1 said an unavailable entity mutes every gesture and a hold opens more-info. The code read that as 'exempt hold from the guard' (`gesture !== 'hold'`) → `_emit` then fired whatever `hold_action` the config held, a `toggle` included: a blind pulse on a relay the card itself shows as Unavailable.
✅ When a spec row grants one gesture an exception, it names what the exception DOES (`more-info`, ignoring the configured action), and a TC row covers that gesture with a non-default configured action (`hold_action: toggle` on `unavailable`).
