# Spec 05 — Cards Rewrite (11 cartes)

> Document Type: Implementation
> Covers: Step 5 from [MASTER.md](../MASTER.md#spec-gate-pre-checklist)
> Depends on: [Spec 01](./01_infrastructure.md#blueprint-coverage), [Spec 02](./02_domain_selectors.md#blueprint-coverage), [Spec 03](./03_base_classes.md#blueprint-coverage), [Spec 04](./04_components.md#blueprint-coverage)
> **ADR-005 : Zero breaking YAML changes — champs gelés, features gelées**
>
> Tables de champs YAML par carte : [`docs/cards/<card>.md`](../cards/). Les specs `docs/specs/cards/<card>.md` portent le comportement, pas la table de champs ; c'est cette table que la règle de validation d'ADR-005 compare à `src/cards/<card>/config.ts`.

---

## Assumptions

| ID | Assumption | Risk | Validation |
|---|---|---|---|
| 1 | The production dashboards use exactly the properties backed up in '"yaml backup"/*.yaml', without undocumented parameters. | Medium | → Validated against primary config schemas and exact production YAML files. |
| 2 | Home Assistant's Lovelace custom card registration system remains fully compatible with `@customElement` auto-registration. | Low | → Confirmed through standard custom element registry practices in HA developer docs. |
| 3 | The Lit-based base classes and selectors from Spec 02, 03, and 04 satisfy all specific interface needs for these 11 cards. | Low | → Verified by dependency type definitions in `tsconfig.json` and base class test coverage. |
| 4 | Chart.js can be bundled directly in the IIFE without violating HA's dashboard runtime limits or memory constraints. | Medium | → Profiled and tested on sample dashboards with active sensor state changes. |

---

## Blueprint Coverage

| Feature ID | Description | Covered here | Covers |
|---|---|---|---|
| F-CARD-01 | `sci-fi-hexa-tiles` Lovelace Card | ✅ `hexa-tiles/` | tests/cards/hexa-tiles/sci-fi-hexa-tiles.test.ts :: TC-501 · tests/sci-fi.test.ts :: IT-501 |
| F-CARD-02 | `sci-fi-lights` Lovelace Card | ✅ `lights/` | tests/sci-fi.test.ts :: IT-501 — cas propres dans [lights.md](./cards/lights.md#test-case-specifications) |
| F-CARD-03 | `sci-fi-climates` Lovelace Card | ✅ `climates/` | tests/cards/climates/sci-fi-climates.test.ts :: TC-504 · tests/sci-fi.test.ts :: IT-501 — cas propres dans [climates.md](./cards/climates.md#test-case-specifications) |
| F-CARD-04 | `sci-fi-plugs` Lovelace Card | ✅ `plugs/` | tests/cards/plugs/sci-fi-plugs.test.ts :: TC-505 · tests/sci-fi.test.ts :: IT-501 — cas propres dans [plugs.md](./cards/plugs.md#blueprint-coverage) |
| F-CARD-05 | `sci-fi-weather` Lovelace Card | ✅ `weather/` | tests/cards/weather/sci-fi-weather.test.ts :: TC-502, TC-503 · tests/sci-fi.test.ts :: IT-501 — cas propres dans [weather.md](./cards/weather.md#test-case-specifications) |
| F-CARD-06 | `sci-fi-stove` Lovelace Card | ✅ `stove/` | tests/cards/stove/sci-fi-stove.test.ts :: TC-507 · tests/sci-fi.test.ts :: IT-501 — cas propres dans [stove.md](./cards/stove.md#blueprint-coverage) |
| F-CARD-07 | `sci-fi-vehicles` Lovelace Card | ✅ `vehicles/` | tests/cards/vehicles/sci-fi-vehicles.test.ts :: TC-508 · tests/sci-fi.test.ts :: IT-501 — cas propres dans [vehicles.md](./cards/vehicles.md#blueprint-coverage) |
| F-CARD-08 | `sci-fi-vacuum` Lovelace Card | ✅ `vacuum/` | tests/cards/vacuum/sci-fi-vacuum.test.ts :: TC-VACUUM-U-1518 · tests/sci-fi.test.ts :: IT-501 — cas propres dans [vacuum.md](./cards/vacuum.md#blueprint-coverage) |
| F-CARD-09 | `sci-fi-tv` Lovelace Card | ✅ `tv/` | tests/sci-fi.test.ts :: IT-501 — cas propres dans [tv.md](./cards/tv.md#blueprint-coverage) |
| F-CARD-10 | `sci-fi-water-management` Lovelace Card | ✅ `water/` | tests/sci-fi.test.ts :: IT-501 — cas propres dans [water.md](./cards/water.md#blueprint-coverage) et [water_history.md](./cards/water_history.md#blueprint-coverage) |
| F-CARD-11 | `sci-fi-bridge` Lovelace Card | ✅ `bridge/` | tests/sci-fi.test.ts :: IT-501 — cas propres dans [bridge.md](./cards/bridge.md#blueprint-coverage) |

---

## ⛔ YAML Config Contracts (ADR-005 — Source de vérité)

> [!CAUTION]
> Les noms de champs ci-dessous sont figés. Toute divergence dans `src/cards/<card>/config.ts` (interfaces propres à la carte, ADR-017) ou dans le code des cartes est un bug bloquant.
> Source primaire : 'config-metadata.js' de chaque card en v0.9.6.
> Source de vérification : '"yaml backup"/*.yaml' dans le workspace HA.

---

### sci-fi-hexa-tiles
 
See [hexa-tiles.md](./cards/hexa-tiles.md#L1) for full config contract.
 
---
 
### sci-fi-lights
 
See [lights.md](./cards/lights.md#L1) for full config contract.

Sélection initiale floor/area — le contrat que la carte applique :

| Config | Comportement |
|---|---|
| `first_floor_to_render: 'rdc'` | Sélectionne 'rdc' SI l'ID ou le nom existe dans `hass.floors` (case-insensitive) |
| `first_floor_to_render` absent ou inconnu | Fallback → 1er floor avec lumières → 1er floor |
| `first_area_to_render: 'chambre'` | Sélectionne 'chambre' SI elle est dans les areas du floor actif |
| `first_area_to_render` absent ou area hors floor | Fallback → 1ère area avec lumières → 1ère area du floor |
 
> [!NOTE]
> La validation ne requiert **pas** la présence de lumières pour conserver un floor/area configuré. Cela évite un flash d'écran vide lors du 1er rendu quand le registre d'entités HA n'est pas encore chargé.
 
**CSS selectors des éléments interactifs (pour tests E2E) :**
 
| Élément | Sélecteur | Attribut d'état |
|---|---|---|
| Hexagone de floor | `.floor-hexa` | `data-selected="true/false"`, `data-active="true/false"` |
| Hexagone d'area | `.area-hexa` | `data-selected="true/false"`, `data-active="true/false"` |
| Bouton de lumière | `.light-btn` | classe `light-off` si éteinte |
| Label de lumière | `.light-label` | — |
 
**Icône jour/nuit dans le header :**
L'icône en haut à droite du header lit l'état de `sun.sun`. Si `above_horizon` → icône animée `sf:sunny-day` ; sinon → `sf:starry-night`. Utilise `WEATHER_ICON_SET` de `sf-weather-icons.ts`.
 
**getCardSize() :** retourne `9`, la hauteur dessinée (409 px) en rangées de 50 px.
 
---
 
### sci-fi-climates
 
See [climates.md](./cards/climates.md#L1) for full config contract.
 
---
 
### sci-fi-plugs
 
See [plugs.md](./cards/plugs.md#L1) for full config contract.
 
---
 
### sci-fi-weather
 
See [weather.md](./cards/weather.md#L1) for full config contract.
 
---
 
### sci-fi-stove
 
See [stove.md](./cards/stove.md#L1) for full config contract.
 
---
 
### sci-fi-vacuum
 
See [vacuum.md](./cards/vacuum.md#L1) for full config contract.
 
---
 
### sci-fi-vehicles
 
See [vehicles.md](./cards/vehicles.md#L1) for full config contract.

---

### sci-fi-tv

See [tv.md](./cards/tv.md#L1) for full config contract.

---

### sci-fi-water-management

See [water.md](./cards/water.md#L1) for the base config contract, and
[water_history.md](./cards/water_history.md#L1) for the history panel it adds.

---

### sci-fi-bridge

See [bridge.md](./cards/bridge.md#L1) for full config contract.

---

## 📋 Implementation Constraints & Disambiguations

To ensure robust and correct code generation across the 11 cards, the following constraints must be strictly adhered to:

### 1. Chart.js Shadow DOM Selection (plugs & weather cards)
* **Constraint**: Querying the canvas context using standard `document.getElementById` or global queries will fail inside Shadow DOM.
* **Rule**: Always select the canvas element using `this.shadowRoot!.querySelector('canvas')` or Lit's `@query('canvas')` decorator to guarantee that Chart.js initializes on the correct element boundary.

### 2. Vacuum Shortcut Service Payloads (vacuum card)
* **Constraint**: Roborock and other vacuum integrations require exact payload parameters when invoking segment clean service calls.
* **Rule**: When executing a shortcut, construct the service call payload exactly as follows:
  ```typescript
  this.hass.callService('vacuum', serviceName || 'send_command', {
    entity_id: vacuumEntityId,
    command: commandName || 'app_segment_clean',
    params: segmentsArray
  });
  ```
  If `shortcuts` defines no description or segments, the shortcut buttons panel must be completely hidden.

### 3. Hexa-Tiles Fallback Icons (hexa-tiles card)
* **Constraint**: Standalone tiles might omit `active_icon` or `inactive_icon` parameters.
* **Rule**: Fall back to the entity's native registry icon (`state.attributes.icon`) or a domain default icon (e.g., `mdi:lightbulb` for lights, `mdi:power` for switches/plugs, `mdi:thermometer` for climates/stove) if the config icon properties are absent.

### 4. Case-Insensitive Weather Alerts (weather & hexa-tiles cards)
* **Constraint**: Weather alert states in Home Assistant (e.g., French "Vert", "Jaune", "Orange", "Rouge") might have case drift.
* **Rule**: Perform case-insensitive, trimmed exact string matching when evaluating alert states against green/yellow/orange/red configurations. A level left out of the configuration reads `Vert`, `Jaune`, `Orange` or `Rouge`. Both cards read the entity through `readWeatherAlert()` (`src/selectors/weather-alert.ts`); only the presentation is their own.

### 5. Empty States Handling (lights & climates cards)
* **Constraint**: Selectors might return no entities for a specific area or floor.
* **Rule**: When no active lights or climate entities are found, the card must render a clear empty state message (e.g. `"Aucune lumière"`) instead of displaying an empty panel.
* **Note (lights)**: "Aucune lumière configurée pour cet étage" is shown ONLY when `areasWithLights.length === 0` for the selected floor. A configured floor is kept (even with 0 lights) if its ID exists in `hass.floors`, preventing false empty state on initial HA load.

### 6. Floor/Area Initial Selection (lights card)
* **Constraint**: `first_floor_to_render` / `first_area_to_render` may refer to floors/areas with no lights (e.g. during HA entity registry load, or misconfiguration).
* **Rule**: Validate `first_floor_to_render` by ID existence in `hass.floors` only — NOT by light count. Validate `first_area_to_render` by presence in the active floor's area list — NOT by light count. Fallback only when ID is truly absent from HA.

### 7. Selective Sensor Visibility (stove & vehicles cards)
* **Constraint**: Electric-only, combustion-only, or custom stove sensors might omit specific gauge or state parameters.
* **Rule**: Check for the presence of each optional sensor configuration key. If the key is omitted, hide the corresponding UI gauge or state badge dynamically, enabling clean rendering for EV-only or ICE-only vehicles.

### 8. Climates HVAC Mode Fallback (climates card)
* **Constraint**: Unmapped HVAC modes in HA (e.g. `dry`, `fan_only`) might crash the icon/color lookups.
* **Rule**: If a mode is not mapped in `state_icons` or `state_colors`, fall back safely to the default `off` mode icon and color.

---

## File Tree

Anatomie standard d'une carte (ADR-009 pour l'urbanisation, ADR-017 pour la
co-location) :

```
src/cards/<card>/
├── sci-fi-<card>.ts        Logique de la carte — étend SciFiBaseCard
├── sci-fi-<card>-editor.ts Éditeur de config — étend SciFiBaseEditor
├── styles.ts               css`` de la carte
├── config.ts               Interfaces de config de CETTE carte      (ADR-017)
├── labels.ts               Dictionnaire i18n de CET éditeur         (ADR-017)
├── <card>_const.ts         Constantes / type-guards (optionnel)
├── <composants privés>.ts  Composants à consommateur unique         (ADR-017)
└── sections/               Sous-composants (bridge uniquement)
```

Cartes couvertes : `hexa-tiles/`, `lights/`, `climates/`, `plugs/`, `weather/`,
`stove/`, `vehicles/`, `vacuum/`, `tv/`, `water/`, `bridge/`.

Composants privés effectivement rapatriés par ADR-017 :

| Carte | Fichiers |
|---|---|
| `vehicles/` | `sf-landspeeder.ts`, `vehicle_const.ts` |
| `climates/` | `sf-radiator.ts` |
| `stove/` | `sf-stove-image.ts` |

---

## Cross-Spec Contracts

 ### Produces
| Artefact | Consumer | Description |
|---|---|---|
| `sci-fi-hexa-tiles` | Dashboard HA | Registered custom Lovelace card |
| `sci-fi-lights` | Dashboard HA | Registered custom Lovelace card |
| `sci-fi-climates` | Dashboard HA | Registered custom Lovelace card |
| `sci-fi-plugs` | Dashboard HA | Registered custom Lovelace card |
| `sci-fi-weather` | Dashboard HA | Registered custom Lovelace card |
| `sci-fi-stove` | Dashboard HA | Registered custom Lovelace card |
| `sci-fi-vehicles` | Dashboard HA | Registered custom Lovelace card |
| `sci-fi-vacuum` | Dashboard HA | Registered custom Lovelace card |
| `sci-fi-tv` | Dashboard HA | Registered custom Lovelace card |
| `sci-fi-water-management` | Dashboard HA | Registered custom Lovelace card |
| `sci-fi-bridge` | Dashboard HA | Registered custom Lovelace card |

 ### Consumes
| Artefact | Provider | Description |
|---|---|---|
| `SciFiBaseCard` | Spec 03 | Standard card parent class |
| `<sf-icon>` | Spec 04 | Icon renderer |

| `getFloors()`, `getLightEntities()` etc. | Spec 02 | Domain selectors |

 ### Public Interface
| Element | Signature | Description |
|---|---|---|
| `sci-fi-*` tags | Custom Elements | Lovelace custom cards registered globally, instantiated by Home Assistant. No JS public API exposed. |

---

## Anti-Patterns

| # | Anti-Pattern | Violation | Correct Behavior |
|---|---|---|---|
| 1 | **Renommer un champ YAML** | `entity_id` à la place de `entity` dans stove/vacuum | Utiliser exactement les noms de 'config-metadata.js' v0.9.6 |
| 2 | **Supprimer une feature** | Enlever `shortcuts` du vacuum | Toute feature de v0.9.6 doit être présente |
| 3 | **Réduire le schéma sensors** | `sensors: {power: string, energy: string}` pour plugs | `sensors` = dict keyed par entity_id avec `show/name/power/icon` |
| 4 | **Remplacer config-metadata** | Mettre des types TS simples à la place | Migrer 'config-metadata.js' en `.ts` — ne pas supprimer tant qu'un code le lit. Exception : `bridgeConfigMetadata`, export sans aucun lecteur, supprimé sur décision utilisateur (2026-11-04, bead `ha-sci-fi-14z`) |
| 5 | **Inline styling duplication** | Redefining styles across cards | Import common classes from `common.ts` |
| 6 | **Heavy state calculations** | Recomputing arrays in render | Delegate tasks to selector utility functions |
| 7 | **Dynamic CDN load of Chart.js** | `import('https://cdn.jsdelivr.net/npm/chart.js')` | Bundle Chart.js in the IIFE — never load from CDN |
| 8 | **`window.location.assign()` for HA navigation** | Replaces entire SPA | Use `window.history.pushState()` + `location-changed` CustomEvent |
| 9 | **`state_icons`/`state_colors`/`mode_icons`/`mode_colors` absents dans climates** | Feature manquante | Ces 4 sections sont obligatoires dans la card climates |
| 10 | **Section `alert` absente dans weather** | Feature manquante | La section `alert` est obligatoire dans la card weather |

---

## Test Case Specifications

| Test ID | Type | Description | Input | Expected Output |
|---|---|---|---|---|
| TC-501 | Unit | HexaTiles respecte le champ `entity` (pas `entity_id`) | YAML tile avec `entity: climate.clou` | Tile lit `climate.clou` depuis hass |
| TC-502 | Unit | WeatherCard lit `weather_entity` (pas `weather_entity_id`) | `weather_entity: weather.test` | Card initialise avec cette entité |
| TC-503 | Unit | WeatherCard render l'`alert` | Config avec section `alert` | Badge alerte visible selon état |
| TC-504 | Unit | ClimatesCard applique `state_icons` custom | `state_icons.heat: mdi:fire` | Icône personnalisée affichée |
| TC-505 | Unit | PlugsCard accepte sensors dict | `sensors: {sensor.power: {show: true, power: true}}` | Sensor affiché avec graph |
| TC-506 | Unit | VacuumCard execute un shortcut | Click shortcut "Bureau" | `callService` avec `segments: [16]` |
| TC-507 | Unit | StoveCard lit `sensor_inside_temperature` | Config stove complète | Température intérieure affichée |
| TC-508 | Unit | VehiclesCard affiche `fuel_quantity` | Config vehicles avec `fuel_quantity` | Jauge carburant visible |
| IT-501 | Integration | les 11 cartes s'enregistrent | Import `src/sci-fi.js` — le point d'entrée que le test charge | `customElements.get('sci-fi-*')` retourne les 11 classes de `CARD_REGISTRATIONS` |

> **Retirées le 2026-08-12** (bead `ha-sci-fi-9xf`) — les trois lignes d'intégration 502,
> 503 et 504 : chargement des YAML de sauvegarde (`"yaml backup"/plugs.yaml`,
> `vacuum.yaml`, `climate.yaml`). (Les identifiants ne sont pas réécrits ici : le contrôle
> de couverture P14 lit tout ID présent dans une spec comme une promesse à tenir.)
> Le répertoire `"yaml backup"` n'existe pas dans le dépôt : ces fixtures datent
> d'avant la réécriture (ADR-001) et n'ont pas été reprises. La compatibilité
> ascendante YAML qu'elles gardaient est aujourd'hui portée par les tests de config
> de chaque carte (TC-501 à TC-508). À réintroduire si l'on recrée de vraies fixtures
> sous `tests/fixtures/yaml/`.
| IT-505 | Integration | Editor synchronise configuration | Change toggle en editor | Dispatche `config-changed` valide |

---

## Error Handling

| Error | Detection | Response | Fallback |
|---|---|---|---|
| Champ YAML inconnu | `__validateConfig` — clé non dans metadata | Log warning console | Config partielle chargée avec défauts |
| Champ mandatory manquant | `__validateConfig` — mandatory = true | Throw `Error('Missing X mandatory config parameter.')` | `SciFiBaseCard.render()` error boundary → error card |
| Entity unavailable | Missing entity in HASS state | Display warning badge | Show entity unavailable placeholder text |
| Chart.js Init Failure | `new Chart()` throws | Catch exception | Render CSS grid fallback avec chiffres bruts |
