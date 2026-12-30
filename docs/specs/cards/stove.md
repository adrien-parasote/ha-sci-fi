# Spec 14 — Stove Card

> Document Type: Implementation
> Covers: la carte `sci-fi-stove` telle qu'elle est livrée — en-tête, zone contenu, barre de contrôles, et le contrat d'intégration Fumis
> Depends on: [Spec 05](../05_cards.md#sci-fi-stove), [Spec 03](../03_base_classes.md#L1)
> ADR-005: Zero breaking YAML changes — all config fields frozen, all CSS selectors used by tests frozen
>
> **Renumérotée le 2026-11-01** (lot fix `specs-design-abandonne`, O8) : cet
> en-tête disait « Spec 11 », déjà pris par
> [11_guidelines_remediation.md](../11_guidelines_remediation.md). Le premier
> correctif l'a mis en « Spec 12 », qui était pris deux fois —
> [vehicles.md](./vehicles.md) et [water_history.md](./water_history.md) :
> j'avais comparé avec le seul fichier que le bead nommait, et remplacé une
> collision à deux par une collision à trois. Mesuré sur les 22 specs,
> 14 était libre. Le titre disait aussi « Design Update » — un nom de
> chantier, alors que le document est la spec de la carte.

---

## Blueprint Coverage

| Feature ID | Description | Spec file | Covers |
|---|---|---|---|
| F-STOVE-D01 | En-tête : le `friendly_name` seul, sur une ligne à bordure basse, avec repli localisé | ✅ This spec § Header et ligne de statut | tests/cards/stove/sci-fi-stove.test.ts :: TC-STOVE-U-1105, TC-STOVE-U-1115, IT-STOVE-I-1102 |
| F-STOVE-D02 | Statut : icône, libellé et classe de couleur choisis ensemble par `STATUS_ICONS`, sur `.status` dans la zone médiane | ✅ This spec § Header et ligne de statut | tests/cards/stove/sci-fi-stove.test.ts :: TC-STOVE-U-1101, TC-STOVE-U-1102, TC-STOVE-U-1103, TC-STOVE-U-1104, TC-STOVE-U-1114 |
| F-STOVE-D03 | Extract CSS into `styles.ts` (climate pattern) | ✅ This spec § styles.ts | tests/cards/stove/styles.test.ts :: TC-STOVE-U-1113 · tests/cards/stove/sci-fi-stove.test.ts :: IT-STOVE-I-1103 |
| F-STOVE-D04 | `ha-card` background `var(--sf-bg)` — mesuré le 2026-11-01 dans `tests/styles/card-css-baseline.json` ; la valeur `rgba(39,40,43,0.3)` que cette ligne annonçait n'est appliquée par aucune règle de `sci-fi-stove` (elle l'est par `lights`, `vehicles`, `water-management` et `weather`) | ✅ This spec § styles.ts | tests/styles/card-css-baseline.test.ts (« sci-fi-stove resolves to the same CSS as the baseline », sans id) |
| F-STOVE-D05 | Zone contenu : l'illustration `sf-stove-image`, puis le panneau `.info` en trois zones (jauges, statut + températures, puissances) | ✅ This spec § sci-fi-stove.ts — la structure rendue | tests/cards/stove/sci-fi-stove.test.ts :: IT-STOVE-I-1102 · tests/cards/stove/sci-fi-stove.test.ts (« renders .content with .info panel », « renders stove-image component with correct state », « renders fan speed in .powers section… », sans id) |
| F-STOVE-D06 | Les jauges sont des composants, pas des règles de la feuille : `sf-circle-progress-bar` pour les granulés, `sf-stack-bar` pour le stock, et rien quand l'état n'est pas numérique | ✅ This spec § sci-fi-stove.ts — la structure rendue | tests/cards/stove/sci-fi-stove.test.ts (« renders sf-circle-progress-bar for pellet quantity », « renders sf-stack-bar for storage_counter », « does not render pellet gauge when state is non-numeric (NaN branch) », sans id) |
| F-STOVE-D07 | Les sélecteurs que les tests lisent ne sont pas renommés | ✅ This spec § Test Selectors — Frozen Contract | tests/cards/stove/sci-fi-stove.test.ts :: TC-STOVE-U-1111, TC-STOVE-U-1114, IT-STOVE-I-1101 |
| F-STOVE-D08 | Barre inférieure : mode HVAC, molette de température et mode éco, chacun écrivant par un service et confirmant par `sf-toast` | ✅ This spec § Barre inférieure — les contrôles interactifs | tests/cards/stove/sci-fi-stove.test.ts :: test_O3_eco_switch_renders_a_toggle_and_reflects_its_state, test_O3_eco_switch_toggle_calls_switch_toggle, test_O3_no_dead_control_when_neither_switch_nor_presets · tests/cards/stove/sci-fi-stove.test.ts (« renders .bottom interactive section », « calls climate services and shows sf-toast on hvac/temp/preset actions », les trois chemins d'erreur et le garde `isNaN`, sans id) |
| F-STOVE-D09 | Niveau de puissance : champ racine optionnel `number_power_level`, molette `sf-wheel.power-level` dans la barre inférieure écrivant par `number.set_value` ; absent, la carte rend exactement comme avant | ✅ This spec § Niveau de puissance — `number_power_level` | tests/cards/stove/sci-fi-stove-power-level.test.ts :: TC-SPL-U-1116, TC-SPL-U-1117, TC-SPL-U-1118, TC-SPL-U-1119, TC-SPL-U-1120, TC-SPL-U-1121, TC-SPL-U-1126, TC-SPL-U-1128, TC-SPL-U-1129, TC-SPL-U-1130, TC-SPL-U-1131, IT-SPL-I-1104, IT-SPL-I-1105, IT-SPL-I-1106 |
| F-STOVE-D10 | Vitesse de ventilation : champ racine optionnel `number_fan_speed`, molette `sf-wheel.fan-speed` juste après la molette de puissance, même mécanisme partagé, repli 0/5/1 ; absent, la carte rend exactement comme avant | ✅ This spec § Vitesse de ventilation — `number_fan_speed` | tests/cards/stove/sci-fi-stove-fan-speed.test.ts :: TC-SFS-U-1101, TC-SFS-U-1102, TC-SFS-U-1103, TC-SFS-U-1104, TC-SFS-U-1105, TC-SFS-U-1106, TC-SFS-U-1110, TC-SFS-U-1111, TC-SFS-U-1112, TC-SFS-U-1113, TC-SFS-U-1114, TC-SFS-U-1115, IT-SFS-I-1101, IT-SFS-I-1102, IT-SFS-I-1103 |
| F-STOVE-D11 | Diagnostics : champs optionnels `sensors.sensor_door`, `sensor_alert`, `sensor_error` ; une ligne `.diagnostic` par diagnostic actif après la ligne de statut, textes traduits par `hass.formatEntityState`, erreur suivie de son code brut ; rien quand tout va bien ; absents, la carte rend exactement comme avant | ✅ This spec § Diagnostics — porte, alerte, erreur | tests/cards/stove/sci-fi-stove-diagnostics.test.ts :: TC-SDG-U-02, TC-SDG-U-03, TC-SDG-U-04, TC-SDG-U-05, TC-SDG-U-06, TC-SDG-U-07, TC-SDG-U-08, IT-SDG-I-01, IT-SDG-I-02, IT-SDG-I-03 |
| F-STOVE-D12 | Usure : cinq champs optionnels `sensors.sensor_heating_time`, `sensor_fuel_used`, `sensor_igniter_starts`, `sensor_misfires`, `sensor_overheatings` ; bouton `button.wear-toggle` dans l'en-tête ouvrant une vue `div.wear-view` « Usure » (fermée par défaut, remplace le contenu de la carte), une ligne valeur + unité par compteur, valeur numérique arrondie à une décimale ; absents, la carte rend exactement comme avant | ✅ This spec § Usure — compteurs fumis | tests/cards/stove/sci-fi-stove-wear-counters.test.ts :: TC-SWC-U-02, TC-SWC-U-03, TC-SWC-U-04, TC-SWC-U-05, TC-SWC-U-06, IT-SWC-I-01, IT-SWC-I-02, IT-SWC-I-03, IT-SWC-I-04 |
| F-STOVE-D13 | Coût des pellets : champ racine optionnel `pellet_cost`, cellule `div.pellet-cost` (icône `mdi:cash`, libellé `Coût` au-dessus du montant, en troisième colonne serrée) après le stock, montant formaté par `formatPelletCost` ; état illisible, pas de cellule ; absent, la carte rend exactement comme avant | ✅ [spec du lot](../stove-pellet-cost/spec.md) | tests/cards/stove/sci-fi-stove-pellet-cost.test.ts :: TC-SPC-U-01, TC-SPC-U-03, TC-SPC-U-04, TC-SPC-U-05, TC-SPC-U-12, TC-SPC-U-13, IT-SPC-I-01, IT-SPC-I-02, IT-SPC-I-03 |

---

## Assumptions

| ID | Assumption | Risk | Source Type | Validation |
|---|---|---|---|---|
| 1 | The `sci:stove-heat` and `sci:stove-off` icons are already registered in the custom icon set | Low | SHOW | 'grep 'sci:stove-heat' src/cards/stove/stove-status.ts' → found |
| 2 | ~~CSS selectors `.bar-fill.pellet`, `.bar-fill.storage`, `.sensor-tile`, `.sensor-tile.warn` MUST be preserved — 4 tests depend on them~~ — **fausse, retirée le 2026-11-01** (O6). Mesure : `grep -c` dans `tests/cards/stove/sci-fi-stove.test.ts` rend 0 pour `bar-fill` et pour `sensor-tile`. Zéro test en dépendait, et les classes ont été supprimées le 2026-08-12 (bead `ha-sci-fi-9xf`). Le sélecteur que les tests lisent vraiment est `.stove-status` | — | SHOW | `grep -c 'bar-fill\|sensor-tile' tests/cards/stove/sci-fi-stove.test.ts` → 0 |
| 3 | `sciFiCommonStyles` from `src/styles/common.ts` provides all `--sf-*` tokens used in the new styles | Low | SHOW | 'grep '--sf-' src/styles/common.ts' → tokens present |
| 4 | The header uses `staveState.attributes.friendly_name` as the name (already in prod) | Low | SHOW | 'grep 'friendly_name' src/cards/stove/sci-fi-stove.ts' → usage found |
| 5 | The stove is ON when `stoveState.state !== 'off' && stoveState.state !== 'unavailable'` | Low | SHOW | 'grep '!== "off"' src/cards/stove/sci-fi-stove.ts' → logic found |

---

## Constraints

| Tier | Examples |
|------|----------|
| **Always do** | Préserver les sélecteurs que les tests lisent — `.stove-status`, `.status` et ses classes de couleur, `.header` (§ Test Selectors) ; utiliser `sciFiCommonStyles` de `src/styles/common.ts` ; importer `stoveStyles` depuis `styles.ts` |
| **Ask first** | Ajouter un champ de config hors ADR-005 ; changer les noms d'icônes (`sci:stove-heat`, `sci:stove-off`, `sci:stove-eco`, `sci:stove-cool`, `sci:stove-unknow`) ; modifier les entrées de `STATUS_ICONS` ou `STATUS_LABELS` (§ Vocabulaire de statut) |
| **Never do** | Renommer `.stove-status` ou une classe de couleur de `.status` ; muter `this.config` ; renommer le champ `entity` en `entity_id` ; importer Chart.js ; remettre `.sensor-tile` / `.bar-fill` en CSS sans rendu qui les produise |

---

## Cross-Spec Contracts

 ### Produces

| Path / Identifier | Format | Schema location | Consumers |
|---|---|---|---|
| `src/cards/stove/styles.ts` | Lit CSS export (`stoveStyles`, export unique) | This spec § styles.ts | `sci-fi-stove.ts` (import `stoveStyles`) |
| `sci-fi-stove` card | Web Component | This spec § sci-fi-stove.ts — la structure rendue | Lovelace via `getConfigElement()` (Spec 05) |

 ### Consumes

| Path / Identifier | Format | Schema location | Producer |
|---|---|---|---|
| `sciFiCommonStyles` | Lit CSS | Spec 03 § styles/common.ts | `src/styles/common.ts` |
| `SciFiBaseCard` | Abstract class | Spec 03 § base-card.ts | `src/utils/base-card.ts` |
| `SciFiStoveConfig` | TS interface | Spec 05 § sci-fi-stove | `src/cards/stove/config.ts` |
| `sf-icon` | Web Component | Spec 04 § sf-icon | `src/components/sf-icon/` |

 ### Public Interface

| Element | Consumed by | Description |
|---|---|---|
| `<sci-fi-stove>` | HA Lovelace | Stove monitoring card (unchanged tag) |

 ### External Invocations

N/A — No third-party APIs. Internal `hass` property only:
- `this.hass.states[entity]` — sensor state reads
- `this.hass.config?.unit_system?.temperature` — temperature unit (°C default)
- `this.hass.config?.unit_system?.pressure` — pressure unit (Pa default)

 ### Tracked Concepts

| Concept | Status in this spec | Mentioned in |
|---|---|---|
| `--sf-bg-primary` token | Repli de la bordure basse de `.header` dans styles.ts | Spec 03 § styles/common.ts |
| `ha-card` background `var(--sf-bg)` | Hérité de `sciFiCommonStyles` — `styles.ts` ne porte **aucune** règle `ha-card` (mesuré le 2026-11-01, F-STOVE-D04) | Spec 05 (climate pattern), sci-fi-lights.ts |

---

## File Tree

```
src/cards/stove/
├── sci-fi-stove.ts             [MODIFY] — import stoveStyles, redesign renderCard()
├── stove-status.ts             [NEW]    — the status row: icon, colour, label
├── stove-fuel.ts               [NEW]    — .e.bottom-path: gauges and cost
├── stove-readings.ts           [NEW]    — .m: status, diagnostics, temperatures, pressure
├── stove-powers.ts             [NEW]    — .e.top-path: powers and fan
├── stove-commands.ts           [NEW]    — .bottom, and the service of each control; wheel .selectedId property binding + Math.round()
└── styles.ts                   [NEW]    — extracted stove CSS; header padding 5px; amber rgb(250,146,29); absolute px font-sizes

src/components/
├── sf-stove-image.ts           [NEW]    — SVG stove illustration ported 1:1 from main branch
├── sf-wheel.ts                 [MODIFY] — align-items:center on .core/.slider; min-height:24px; fallback selected item; fix circular CSS var
├── sf-stack-bar.ts             [NEW]    — stack bar component ported from main
└── buttons/
    ├── sf-button.ts            [MODIFY] — display:block on :host for centering
    └── sf-button-card.ts       [MODIFY] — justify-content:center
```

> [!NOTE]
> `sf-stove-image.ts`, `sf-stack-bar.ts`, and 'sf-circle-progress-bar.ts' are new files not in the original spec — they were extracted from main branch JS components as part of the TS port.
>
> ADR-017: `sf-stove-image.ts` lives in `src/cards/stove/` — the stove card is
> its only consumer, so it is card-private, not a shared component.
> `sf-stack-bar.ts` and `sf-circle-progress-bar.ts` have several consumers and
> stay in `src/components/`.

---

## Post-Spec Corrections (divergences fixed after initial implementation)

> These corrections were applied during the polish phase. They are documented here to preserve reproducibility.

| ID | File | Correction | Root Cause |
|----|------|------------|------------|
| C01 | `sf-stove-image.ts` | `_getCommons()` replaced with exact main SVG (body rect, right gradient strip, horizontal curves, wood grain paths) | Simplified stub didn't match main branch visual |
| C02 | `styles.ts` | Header `padding: 10px → 5px` | User correction |
| C03 | `styles.ts` | Amber color `#ffd60a → rgb(250, 146, 29)` everywhere | User-specified exact main branch color |
| C04 | `styles.ts` | All `0.75rem` fallbacks → `12px` absolute | HA root font-size 24px → `0.75rem = 18px` not 12px |
| C05 | `sf-wheel.ts` | `.core { align-items: center }` added | Arrows left-aligned in flex column without explicit centering |
| C06 | `sf-button.ts` | `:host { display: block }` added | Custom element default `inline` prevented `margin:auto` centering |
| C07 | `sf-button-card.ts` | `.btn { justify-content: center }` | `justify-content: left` was non-standard and misaligned content |
| C08 | `sf-wheel.ts` | Fallback: show first item if `selectedId` matches nothing | All items `.hide` → slider collapses → temperature invisible |
| C09 | `sf-wheel.ts` | Remove circular CSS var `--item-font-size: var(--item-font-size, …)` | Browser ignores circular self-reference → inherited 18px from HA body |
| C10 | `stove-commands.ts` | Wheel `selected-id` → `.selectedId` property binding + `Math.round()` | Attribute string vs property; float temps (20.5) didn't match integer item IDs |
| C11 | `styles.ts` | Power cell icons `--icon-color: var(--primary-light-color, #6ecbf5)` | `sf-icon` uses `currentColor` → inherited grey from label color |
| C12 | `stove-commands.ts` | Bottom bar `msg()` keys changed from French → English; 7 entries added to `xliff/fr.xlf`, then `src/locales/locales/fr.js` regenerated | French source keys generate hashes absent from `fr.js` → lit-localize falls back to raw source in all locales |

---

## Contrat d'intégration Fumis — les deux générations

> Lot `stove-fumis-core` (O2 → bead `ha-sci-fi-nib`, O3 → bead `ha-sci-fi-1qy`).
> La carte est branchée indifféremment sur l'intégration HACS `maheus/fumis_integration`
> (projet arrêté) ou sur l'intégration **core** `fumis` (HA 2026.5+). Les deux ne
> présentent pas le même poêle, et la carte doit tolérer les deux.

### Vocabulaire de statut — `sensors.sensor_status`

`STATUS_ICONS` et `STATUS_LABELS` (`stove-status.ts`) couvrent les **quatorze** valeurs de
`sensor.*_detailed_stove_status` de l'intégration core. Les sept premières sont
aussi celles qu'écrivait le `binary_sensor` de l'intégration HACS.

| État | Icône | Couleur | Génération |
|---|---|---|---|
| `off` | `sci:stove-off` | off | les deux |
| `pre_heating` | `sci:stove-heat` | amber | les deux |
| `ignition` | `sci:stove-heat` | amber | les deux |
| `pre_combustion` | `sci:stove-heat` | red | les deux |
| `combustion` | `sci:stove-heat` | red | les deux |
| `eco` | `sci:stove-eco` | green | les deux |
| `cooling` | `sci:stove-cool` | blue | les deux |
| `cold_start` | `sci:stove-heat` | amber | core |
| `cold_start_off` | `sci:stove-off` | off | core |
| `hybrid_init` | `sci:stove-heat` | amber | core |
| `hybrid_start` | `sci:stove-heat` | red | core |
| `wood_start` | `sci:stove-heat` | amber | core |
| `wood_combustion` | `sci:stove-heat` | red | core |
| `wood_burning_off` | `sci:stove-cool` | blue | core |

Le repli `sci:stove-unknow` + `replaceAll('_', ' ')` **reste en place** : il couvre une
valeur future que l'intégration ajouterait (TC-STOVE-U-1114 le vérifie).

> **Source du vocabulaire** : relevé sur l'installation d'Adrien le 2026-10-31
> (HA 2026.10.4, intégration core `fumis`), consigné dans le bead `ha-sci-fi-nib` ;
> les sept valeurs core supplémentaires sont celles que réclamait
> `maheus/fumis_integration#17`. Aucune de ces quatorze valeurs n'est garantie par un
> contrat publié : une quinzième apparaîtrait sur le repli, pas en erreur. Si
> l'intégration en ajoute, c'est ce tableau qu'il faut compléter — et le
> `STOVE_OFF_STATES` de `sf-bridge-stove.ts` en même temps, sans quoi un nouvel état
> éteint compterait comme « en marche » sur le bridge.

> [!WARNING]
> **Ne pas brancher la carte sur `sensor.*_stove_status`** (la version simplifiée de core) :
> elle renomme `combustion` en `burning`, `pre_heating` en `heating_up`, et perd
> `pre_combustion` — trois des sept clés historiques cesseraient d'être reconnues.

### Mode éco — `switch_eco_mode`

L'intégration HACS exposait `preset_modes: ['none', 'eco']` sur l'entité `climate`.
L'intégration core ne l'expose plus : ses `supported_features` valent
`TARGET_TEMPERATURE | TURN_ON | TURN_OFF`, sans `PRESET_MODE`, et le mode éco devient
une entité à part, `switch.*_eco_mode`. Le troisième contrôle de la barre du bas suit
donc trois branches, dans cet ordre :

| Condition | Rendu | Action |
|---|---|---|
| `config.switch_eco_mode` renseigné | `sf-button-card` bascule, icône `mdi:leaf` quand le switch est `on`, `mdi:circle-medium` sinon | `switch.toggle` sur l'entité |
| sinon, `attributes.preset_modes` non vide | `sf-button-card-select`, `position="above"` — comportement historique | `climate.set_preset_mode` |
| sinon | **rien** | — |

La troisième branche est le défaut corrigé : un bouton rendu mais sans liste à ouvrir
est un contrôle mort, pire qu'un contrôle absent.

`switch_eco_mode` est un champ **racine** de `SciFiStoveConfig` (ce n'est pas un capteur),
exposé par l'éditeur dans la section Configuration et ajouté à `getRelevantEntities()`.

### Niveau de puissance — `number_power_level`

> **Ajouté le 2026-11-05** — lot `stove-power-level` (bead `ha-sci-fi-ve4.1`),
> décisions utilisateur du même jour. Le contrat détaillé est la
> [spec du lot](../stove-power-level/spec.md).

L'intégration core expose le niveau de puissance comme une entité
`number.*_power_level`. `number_power_level` est un champ **racine** optionnel de
`SciFiStoveConfig`, placé comme `switch_eco_mode`, ajouté à `getRelevantEntities()`
et exposé par l'éditeur (`input-number-power-level`, juste après le switch éco).

| Condition | Rendu | Action |
|---|---|---|
| champ absent | **rien** — la barre inférieure est identique à avant | — |
| champ renseigné, entité absente de `hass` ou domaine autre que `number` / `input_number` | **rien** (même garde que le mode éco) | — |
| état `unavailable`, `unknown` ou non numérique | `sf-wheel.power-level` rendu, `disabled`, `title` « Puissance indisponible » | — |
| sinon (y compris climate `off`) | `sf-wheel.power-level` actif, après la molette de température, `aria-label` « Puissance » | `number.set_value` ou `input_number.set_value` `{ entity_id, value }`, un seul appel 400 ms après le dernier choix |

Items : de `attributes.min` à `attributes.max` par `attributes.step`, repli 1/5/1 par
borne non numérique (`Number.isFinite`), trio entier remplacé par 1/5/1 s'il est
incohérent ou dépasse 50 items. L'`id` d'un item est son index entier (pas
fractionnaires sûrs) ; l'état est comparé numériquement et borné à l'item le plus
proche. Le choix s'affiche aussitôt ; l'état de HA reprend la main à la mise à jour
de `hass` qui suit l'appel.

### Vitesse de ventilation — `number_fan_speed`

> **Ajouté le 2026-11-05** — lot `stove-fan-speed` (bead `ha-sci-fi-ve4.2`),
> décisions utilisateur du même jour. Le contrat détaillé est la
> [spec du lot](../stove-fan-speed/spec.md).

`number.*_fan_speed` (0 à 5, désactivée par défaut côté HA, donc absente de `hass`
tant que l'utilisateur ne l'active pas). Champ **racine** optionnel `number_fan_speed`,
juste après `number_power_level`, éditeur `input-number-fan-speed`. Règles identiques
à § Niveau de puissance, repli **0/5/1** ; même mécanisme de molette, partagé et
paramétré par un descripteur `NumberWheelSpec` — jamais copié. Molette
`sf-wheel.fan-speed`, libellé et `aria-label` « Ventilation », `title`
« Ventilation indisponible » si désactivée, placée après la molette de puissance et
avant le contrôle éco. Les deux molettes ont chacune leur attente et leur minuteur,
libérés par molette : `WheelPicks` (`src/utils/wheel-picks.ts`) les tient, sans rien
savoir du poêle. Si `number_fan_speed` vaut `number_power_level`, pas de molette
de ventilation. La barre `.bottom` passe à la ligne (`flex-wrap: wrap`) sur une
carte étroite.

**Activer l'entité vitesse de ventilation dans Home Assistant** : elle est désactivée
par défaut (Paramètres → Appareils → le poêle → entité « Fan speed » → Activer) ;
tant qu'elle ne l'est pas, la molette est absente. L'éditeur n'affiche aucune aide.

### Diagnostics — porte, alerte, erreur

> **Ajouté le 2026-11-05** — lot `stove-diagnostics` (bead `ha-sci-fi-ve4.3`),
> décisions utilisateur du même jour. Le contrat détaillé est la
> [spec du lot](../stove-diagnostics/spec.md).

Trois champs optionnels sous `sensors` : `sensor_door` (`binary_sensor.*_door`),
`sensor_alert` (`sensor.*_alert`, enum) et `sensor_error` (`sensor.*_error`, enum
E101..E115, code brut en attribut `code`), ajoutés à `getRelevantEntities()` et à
l'éditeur (`input-stove-door`, `input-stove-alert`, `input-stove-error`, juste après
`input-stove-status`).

| Condition | Rendu |
|---|---|
| champ absent, entité absente de `hass`, état `unavailable` / `unknown` | **rien** |
| porte `off`, alerte `none`, erreur `none` | **rien** — aucune ligne « pas d'alerte » |
| porte `on` | ligne `.diagnostic.door` « Porte ouverte » |
| alerte autre que `none` | ligne `.diagnostic.alert`, état traduit par HA |
| erreur autre que `none` | ligne `.diagnostic.error`, « <état traduit par HA> (E101) » |

Les lignes suivent `.status`, dans une zone `.diagnostics` `role="status"`
`aria-live="polite"`, dans l'ordre porte, alerte, erreur ; chacune a son icône en
plus de la couleur. États normalisés (`trim`, casse ignorée) ; une entité d'un
domaine inattendu (porte hors `binary_sensor.`, alerte/erreur hors `sensor.`) est
ignorée — l'éditeur reste en texte libre. Porte ouverte **et** alerte `door_open` :
une seule ligne, celle de l'alerte. Ces lignes sont le **seul** endroit où un diagnostic
est affiché : aucune icône ni badge sur l'illustration (retiré le 2026-11-06 : l'information
apparaissait deux fois). Chaque ligne tient sur une ligne
(ellipsis CSS) ; le texte complet va dans `title`, plafonné à
200 caractères sans jamais couper le code d'erreur. Les libellés de l'enum ne sont
jamais codés en dur : `hass.formatEntityState`, à défaut (absent, en échec, vide)
l'état brut ; un libellé égal au code affiche le code une fois. Le mécanisme
des molettes de nombre vit dans `src/cards/stove/number-wheel.ts` (déplacement pur,
même lot).

### Usure — compteurs fumis

> **Ajouté le 2026-11-05** — lot `stove-wear-counters` (bead `ha-sci-fi-ve4.4`),
> décisions utilisateur du même jour. Le contrat détaillé est la
> [spec du lot](../stove-wear-counters/spec.md).

Cinq champs optionnels sous `sensors` (`sensor_heating_time`, `sensor_fuel_used`,
`sensor_igniter_starts`, `sensor_misfires`, `sensor_overheatings`, tous `sensor.*`
`total_increasing`), ajoutés à `getRelevantEntities()` et à l'éditeur juste après
`input-stove-error`. Dès qu'un compteur est configuré, l'en-tête rend un `button.wear-toggle`
(icône `mdi:wrench-clock`, `aria-label` « Usure ») ; un tap ouvre un `div.wear-view` qui
**remplace** `.content` et `.bottom` (la carte ne rend plus de section au bas), et un second tap
referme. Vue **fermée par défaut** (état par instance, non persisté), une ligne `.wear-counter`
(icône, `.wear-label`, `.wear-value`) par compteur, dans l'ordre ci-dessus. Un état numérique est
arrondi à une décimale au plus, suivi de `unit_of_measurement` (séparés par U+00A0) ; un état non
numérique passe par `hass.formatEntityState` (aide partagée `src/cards/stove/state-label.ts`, la
même que les diagnostics) ; valeur plafonnée à 200 caractères, texte entier en `title`.
Compteur configuré dont l'entité est absente, `unavailable`, `unknown`, hors `sensor.`
ou d'id mal formé : sa ligne reste, de valeur « — » ; aucun compteur configuré : ni bouton ni
vue. L'état ouvert est perdu quand Lovelace recrée la carte (elle revient fermée,
limite acceptée). Aucun graphe. Le rendu vit dans `src/cards/stove/wear-counters.ts`.

---

## Header et ligne de statut

> **Réécrit le 2026-11-01** — lot fix `specs-design-abandonne`, O3 (bead
> `ha-sci-fi-zdw.3`). Cette section décrivait un en-tête à trois colonnes
> (icône + nom + état, bordures haute et basse) qui n'a jamais été construit :
> ni `.header-icon`, ni `.header-info`, ni `.stove-name`, ni
> `.sf-state-on|off` n'existent dans l'arbre. Ce qui suit est mesuré sur le
> code livré.

### L'en-tête rendu

L'en-tête porte le nom et, quand un compteur d'usure est configuré, le `button.wear-toggle`
(§ Usure). `_renderHeader(name, toggle)` :

```ts
private _renderHeader(name: string, toggle: TemplateResult | typeof nothing): TemplateResult {
  return html`<div class="header">${name}${toggle}</div>`;
}
```

Le nom lui est passé par `renderCard` :
`stoveState.attributes.friendly_name ?? msg('Stove')` — un repli **localisé**,
pas un littéral (TC-STOVE-U-1115 le tient).

Son CSS (`styles.ts`) n'a qu'une bordure, en bas ; `position: relative` et `padding: 5px 32px` laissent la place du bouton :

```css
.header {
  position: relative;
  text-align: center;
  border-bottom: var(--sf-border-width, 1px) solid var(--sf-bg-primary, #0d1117);
  padding: 5px 32px;
  background-color: rgba(13, 17, 23, 0.6);
  color: var(--sf-text-secondary, #b0bec5);
  font-size: var(--sf-text-sm, 12px);
  font-weight: bold;
}
```

### L'état et sa couleur — `renderStatus`, pas l'en-tête

L'icône du poêle et son état ne sont pas dans l'en-tête : ils vivent dans la
zone médiane du contenu, rendus par `renderStatus` (`stove-status.ts`) :

```ts
export function renderStatus(text: string, status: string | undefined): TemplateResult {
  const resolved = status ?? 'N/A';
  const meta = STATUS_ICONS[resolved] ?? { icon: 'sci:stove-unknow', color: 'off' };
  const label = STATUS_LABELS[resolved] ?? resolved.replaceAll('_', ' ');
  return html`
    <div class="status ${meta.color}">
      <sf-icon icon="${meta.icon}"></sf-icon>
      <div class="label">${text}:</div>
      <div class="stove-status">${label}</div>
    </div>
  `;
}
```

La coloration conditionnelle est donc portée par la classe que
`STATUS_ICONS[status].color` choisit, sur `.status`, et non par une classe
d'état sur le libellé :

| Classe rendue | Couleur appliquée (`styles.ts:291-306`) | États concernés (§ Vocabulaire de statut) |
|---|---|---|
| `.status.off` | `var(--sf-text-secondary, #7ca8c9)` | `off`, `cold_start_off`, et le repli `N/A` |
| `.status.amber` | `rgb(250, 146, 29)` | `pre_heating`, `ignition`, `cold_start`, `hybrid_init`, `wood_start` |
| `.status.red` | `#ff4444` | `pre_combustion`, `combustion`, `hybrid_start`, `wood_combustion` |
| `.status.green` | `#4caf50` | `eco` |
| `.status.blue` | `var(--primary-light-color, #6ecbf5)` | `cooling`, `wood_burning_off` |

La même classe colore l'icône (`--icon-color`) et le libellé
(`div:last-child`). `.stove-status` est le seul sélecteur de cette zone que la
spec gèle : il porte le libellé lisible, et `display: inline`
(`styles.ts:345-347`) est tout son style.

---

## styles.ts

**File:** `src/cards/stove/styles.ts`

**Export name:** `stoveStyles` — **un seul export**, aligné sur le
`climateStyles` de `src/cards/climates/styles.ts`.

> **Réécrit le 2026-11-01** — lot fix `specs-design-abandonne`, O10 (bead
> `ha-sci-fi-zdw.10`). Cette section portait une feuille CSS complète en deux
> exports, `stoveStyles` + `stoveStylesPart2`, déclarant `.header-icon`,
> `.header-info`, `.stove-name`, `.sensors-grid`, `.sensor-tile`,
> `.sensor-value`, `.sensor-label`, `.bar-bg`, `.bar-fill.pellet` et
> `.bar-fill.storage`. Aucun de ces sélecteurs n'est dans l'arbre, et
> `stoveStylesPart2` n'existe nulle part dans `src/` : c'était un brouillon de
> conception, pas la feuille livrée. Le plan ci-dessous est relevé sur
> `src/cards/stove/styles.ts`.

### Les zones de la feuille livrée

La feuille suit l'ordre du DOM rendu, chaque zone sous sa propre bannière :

| Bannière dans `styles.ts` | Ce qu'elle habille | Sélecteurs propres à la zone |
|---|---|---|
| `CONTAINER` | l'enveloppe de la carte | `.container` |
| `HEADER` | la ligne de nom | `.header` |
| `CONTENT` | l'illustration + le panneau d'info | `.content`, `.info` |
| `Zones e (top / bottom)` | les deux rangées encadrant la zone médiane — jauges en bas, puissances en haut | `.e.top-path`, `.e.bottom-path`, `.quantities` |
| `Power cells` | les puissances instantanée et nominale | `.powers`, `.power` |
| `Decorative display connector (circle + lines)` | le trait et le cercle de liaison | `.display`, `.circle`, `.h-path`, `.d-path` |
| `N/A quantity` | le repli d'une quantité absente | `.nothing` |
| `Middle zone` | la colonne statut + températures | `.m` |
| `Status + temperature rows` | les lignes statut / températures / pression | `.status`, `.temperature`, `.label`, `.no-temp`, et les classes de couleur `.off`, `.amber`, `.red`, `.green`, `.blue`, `.high`, `.medium` |
| `Status label, rendered by renderStatus` | le libellé d'état | `.stove-status` |
| `BOTTOM` | la barre de contrôles | `.bottom` |

Les jauges ne sont pas des règles CSS de cette feuille : ce sont les composants
`sf-circle-progress-bar` (quantité de granulés) et `sf-stack-bar` (stock), qui
portent leur propre feuille.

### Ce que la feuille gèle

Un seul sélecteur de cette feuille est un contrat : **`.stove-status`**, nommé
en tête de `sci-fi-stove.ts` (« CSS selector required by tests »).
Les quatre classes que cette spec gelait autrefois — `.sensor-tile`,
`.sensor-tile.warn`, `.bar-fill.pellet`, `.bar-fill.storage` — ont été
supprimées le 2026-08-12 (bead `ha-sci-fi-9xf`), et `styles.ts:349-353` porte
le commentaire qui dit pourquoi : elles n'étaient rendues par aucun template et
aucun test ne les lisait.

---

## sci-fi-stove.ts — la structure rendue

> **Réécrit le 2026-11-01** — lot fix `specs-design-abandonne`, O4 (bead
> `ha-sci-fi-zdw.4`). Cette section décrivait un import `stoveStylesPart2`, une
> grille `.sensors-grid` et quatre méthodes — `_buildSensorTiles()`,
> `_renderSensorTile()`, `_renderPelletBar()`, `_renderStorageCounter()` —
> présentées comme « unchanged ». Mesure : `grep -rl` rend **zéro** fichier de
> `src/` pour chacun des cinq symboles. Rien de cela n'a été construit. Ce qui
> suit est la structure réellement rendue.

### Imports de style

```ts
static override styles = [sciFiCommonStyles, stoveStyles];
```

`sciFiCommonStyles` reste la première entrée : elle fournit les jetons `--sf-*`,
le socle `ha-card` et la requête de conteneur. `stoveStyles` surcharge par
dessus — et c'est le seul export de `styles.ts`.

### renderCard()

```ts
return html`
  <ha-card>
    <div class="container">
      ${this._renderHeader(stoveState.attributes.friendly_name ?? msg('Stove'))}
      ${this._renderContent(stoveState)}
      ${this._renderCommands(stoveState)}
    </div>
    <sf-toast></sf-toast>
  </ha-card>
`;
```

Trois zones, pas de grille de tuiles :

```
ha-card
├── .container
│   ├── .header                      — _renderHeader : le friendly_name, rien d'autre
│   ├── .content                     — _renderContent
│   │   ├── sf-stove-image           — l'illustration SVG, state=${stoveState.state}
│   │   └── .info
│   │       ├── .e.bottom-path       — renderFuelZone (`stove-fuel.ts`) : les deux jauges, puis le coût
│   │       │   ├── .display         — .circle, .h-path, .d-path
│   │       │   └── .quantities
│   │       │       ├── sf-circle-progress-bar   — renderPelletQuantity
│   │       │       ├── sf-stack-bar             — renderPelletStock
│   │       │       └── .pellet-cost             — renderPelletCost, seulement si le coût est lisible
│   │       ├── .m                   — renderReadingsZone (`stove-readings.ts`)
│   │       │   ├── .display         — .circle, .h-path
│   │       │   └── .temperatures    — six lignes, dans cet ordre
│   │       │       ├── .temperature         — renderTimeToService
│   │       │       ├── .status.<couleur>    — renderStatus (§ Header et ligne de statut)
│   │       │       ├── .diagnostics         — renderDiagnostics, seulement si un diagnostic est actif (§ Diagnostics)
│   │       │       ├── .temperature         — renderTemperature, externe
│   │       │       ├── .temperature         — renderTemperature, interne
│   │       │       └── .temperature         — renderPressure
│   │       └── .e.top-path          — renderPowersZone (`stove-powers.ts`)
│   │           ├── .display         — .circle, .h-path, .d-path
│   │           └── .powers          — renderPower ×2, puis renderFan
│   └── .bottom                      — _renderCommands, puis renderCommands (§ Barre inférieure)
└── sf-toast                         — le retour des appels de service
```

> ⚠ Les deux noms de classe sont contre-intuitifs et c'est le code qui
> tranche : `renderFuelZone` — les jauges — rend `class="e bottom-path"`,
> et `renderPowersZone` rend `class="e top-path"`. Le nom décrit le tracé décoratif qui relie la zone au reste, pas sa
> position. La première rédaction de cet arbre, le 2026-11-01, les avait
> inversés — réintroduisant dans la correction la classe de défaut que ce lot
> existe pour supprimer. Un cas épingle désormais chaque zone sur la classe que
> sa fonction rend.

Un capteur absent n'est pas rendu : chaque fonction de zone garde son
`hass.states[...]` et retombe sur `.nothing` / `.no-temp` plutôt que sur
une tuile masquée.

---

## Barre inférieure — les contrôles interactifs

> **Ajouté le 2026-11-01** — lot fix `specs-design-abandonne`, O9 (bead
> `ha-sci-fi-zdw.9`). Cette zone est rendue et testée depuis la livraison, et
> n'apparaissait dans aucune ligne Blueprint, aucun TC et aucune ligne de
> l'Error Handling Matrix : tout correctif porté sur elle l'aurait été contre
> aucune spécification.

`renderCommands` (`stove-commands.ts`) rend trois contrôles dans `.bottom`, et les deux
molettes optionnelles. Chaque geste y demande son service ; la carte l'appelle.
Les trois écrivent, et chacun confirme par un `sf-toast` — succès ou message
d'erreur du service.

| Contrôle | Composant | Source des items | Service appelé |
|---|---|---|---|
| Mode | `sf-button-card-select`, `position="above"` — la barre est en bas de la carte, qui couperait une liste ouverte sous le bouton | `attributes.hvac_modes`, icône par `HVAC_ICONS[m]`, repli `mdi:information-off-outline` | `climate.set_hvac_mode` |
| Température | `sf-wheel` | `min_temp` (défaut 15) à `max_temp` (défaut 30), pas de 1, libellés dans l'unité de Home Assistant (`hass.config.unit_system.temperature`, défaut `°C`) ; 15 à 30 si `min_temp` dépasse `max_temp` ou s'il y a plus de 200 valeurs. Ce plafond lui est propre : 45 à 95 °F fait déjà 51 valeurs, une de plus que n'en admettent les molettes de puissance et de ventilation | `climate.set_temperature` |
| Mode éco | trois branches — voir § Mode éco | `switch.*_eco_mode`, sinon `attributes.preset_modes`, sinon rien | `switch.toggle`, sinon `climate.set_preset_mode` |
| Puissance (optionnel) | `sf-wheel.power-level` — voir § Niveau de puissance | `min`/`max`/`step` de `number_power_level`, repli 1/5/1 | `number.set_value` |
| Ventilation (optionnel) | `sf-wheel.fan-speed` — voir § Vitesse de ventilation | `min`/`max`/`step` de `number_fan_speed`, repli 0/5/1 | `number.set_value` |

Deux points de contrat qui ont chacun coûté un défaut :

- **La molette se lie par propriété, sur la valeur de sa grille la plus proche**
  de la température cible, bornée (`nearestIndex`, partagé avec les molettes de
  puissance et de ventilation). Une température entre deux valeurs (20.5), ou un
  minimum fractionnaire (44.6 °F), ne correspondrait sinon à aucun item : la
  molette s'afficherait vide et ses flèches partiraient du minimum
  (correction C10).
- **L'entité cible est lue sur l'attribut, avec repli sur la config.**
  `stoveState.attributes.entity_id ?? config.entity`, pour les
  installations où l'entité `climate` expose l'identifiant de l'appareil piloté.

La température cible est `attributes.temperature ?? attributes.current_temperature ?? 20`.

---

## Test Selectors — Frozen Contract

> **Réécrit le 2026-11-01** — lot fix `specs-design-abandonne`, O5 (bead
> `ha-sci-fi-zdw.5`). Cette section gelait douze lignes dont **aucune**
> n'existait dans le fichier de test qu'elle citait : `grep -c` dans
> `tests/cards/stove/sci-fi-stove.test.ts` rend 0 pour `bar-fill`,
> `sensor-tile`, `1500 W` et `2 / 10`, et les numéros de ligne gelés (L71 à
> L175) pointaient du code sans rapport. Un contrat gelé qui ne gèle rien
> autorise exactement ce qu'il prétend interdire.
>
> Les lignes de numéro ne sont pas réécrites : un numéro de ligne se périme au
> premier `it()` inséré au-dessus, et c'est ce qui a périmé la table
> précédente. Le contrat porte sur des **noms**, que le test nomme aussi.

> [!CAUTION]
> Les sélecteurs ci-dessous sont lus par `tests/cards/stove/sci-fi-stove.test.ts`.
> Les renommer casse le test, pas seulement le rendu.

| Sélecteur gelé | Ce que le test en lit | Cas |
|---|---|---|
| `.stove-status` | le libellé d'état, `textContent` | TC-STOVE-U-1103, TC-STOVE-U-1104, TC-STOVE-U-1114 |
| `.status` + sa classe de couleur (`off`, `amber`, `red`, `green`, `blue`) | la classe présente sur la ligne de statut | TC-STOVE-U-1103, TC-STOVE-U-1104 |
| `sf-icon[icon="sci:stove-heat"]` / `sf-icon[icon="sci:stove-off"]` | l'icône choisie par `STATUS_ICONS` | TC-STOVE-U-1101, TC-STOVE-U-1102 |
| `.header` | le `friendly_name`, ou son repli localisé | TC-STOVE-U-1105, TC-STOVE-U-1115 |
| `sf-stove-image`, `sf-circle-progress-bar`, `sf-stack-bar` | la présence des composants de la zone contenu | IT-STOVE-I-1102 |
| `sf-wheel.power-level` | la molette de puissance, ses `items`, `selectedId` et `disabled` | TC-SPL-U-1117, TC-SPL-U-1119, IT-SPL-I-1104, IT-SPL-I-1105 |
| `sf-wheel.fan-speed` | la molette de ventilation, ses `items`, `selectedId` et `disabled` | TC-SFS-U-1102, TC-SFS-U-1104, IT-SFS-I-1101, IT-SFS-I-1102 |
| `.diagnostics` | la zone `role="status"` `aria-live="polite"` des lignes | TC-SDG-U-04, IT-SDG-I-01 |
| `.diagnostic.door` / `.diagnostic.alert` / `.diagnostic.error`, `.diagnostic-text` | la ligne d'un diagnostic actif et son texte | TC-SDG-U-04, TC-SDG-U-05, TC-SDG-U-06, TC-SDG-U-07, IT-SDG-I-01 |
| `button.wear-toggle` | le bouton d'en-tête de la vue « Usure » (`aria-expanded`) | TC-SWC-U-04, IT-SWC-I-01, IT-SWC-I-04 |
| `div.wear-view` | la vue « Usure », rendue à la place de `.content` et `.bottom` | TC-SWC-U-04, IT-SWC-I-01 |
| `.wear-counter`, `.wear-label`, `.wear-value` | la ligne d'un compteur (seconde classe : la clé sans `sensor_`, ex. `heating_time`), son libellé et sa valeur | TC-SWC-U-04, TC-SWC-U-05, IT-SWC-I-02 |
| `div.pellet-cost`, `div.pellet-cost .text` | la cellule du coût des pellets dans `.quantities` et son texte | TC-SPC-U-01, TC-SPC-U-03, IT-SPC-I-01, IT-SPC-I-02, IT-SPC-I-03 |

Les quatre classes que cette table gelait autrefois — `.sensor-tile`,
`.sensor-tile.warn`, `.bar-fill.pellet`, `.bar-fill.storage` — ne sont pas
gelées : elles ont été supprimées le 2026-08-12 avec les lignes de test qui
les promettaient (bead `ha-sci-fi-9xf`), et aucun rendu ne les produit.

---

## Anti-Patterns

| # | Anti-Pattern | Violation | Correct Behavior |
|---|---|---|---|
| 1 | **Renommer `.stove-status` ou une classe de couleur de `.status`** | Renommer `.stove-status`, ou `.status.off|amber|red|green|blue` | Ces noms sont le contrat de § Test Selectors. Les quatre classes de tuiles que cette ligne gelait autrefois (`.sensor-tile`, `.sensor-tile.warn`, `.bar-fill.pellet`, `.bar-fill.storage`) ont été supprimées le 2026-08-12 avec les lignes de test qui les promettaient : les remettre serait du CSS mort |
| 2 | **Déplacer l'icône de statut hors de `renderStatus`** | Rendre l'icône du poêle ailleurs que dans `.status` | L'icône, le libellé et la couleur sont une seule unité : `STATUS_ICONS[status]` donne les deux, et la classe de couleur colore les deux |
| 3 | **Inline CSS in `sci-fi-stove.ts`** | Re-adding `css\`...\`` block inside the card file | All card CSS goes in `styles.ts` |
| 4 | **Remplacer un littéral de couleur d'état ou d'illustration par un jeton chaîné sur le thème** | Passer `#4caf50` (statut `eco`) ou une couleur de `sf-stove-image` en `var(--sf-primary)` | Les laisser. ADR-018 § Decision range le poêle parmi les illustrations à littéraux, et ses points 1 et 3 disent « No theme-chained token replaces a hardcoded colour » et « No substitution is performed ». `styles.ts` en porte 14 lignes hors repli, toutes légales. Ce qui reste interdit : un littéral là où un jeton **chaîné** existe déjà — cadre, accent primaire, texte |
| 5 | **Changing the icon binding to attribute** | `icon="${...}"` instead of `.icon="${...}"` | Must use Lit property binding `.icon=` (ADR in 'architecture.md' § sf-icon Binding Rule) |
| 6 | **Lier la molette de température par attribut, ou sans arrondi** | `selected-id="${t}"`, ou `.selectedId="${t}"` sur une température flottante | `.selectedId="${String(Math.round(t))}"` — une température à 20,5 ne correspond sinon à aucun item entier et la molette s'affiche vide (correction C10) |
| 7 | **Rendre un contrôle au-dessus d'une liste vide** | Rendre le bouton éco quand ni `switch_eco_mode` ni `preset_modes` n'est disponible | Ne rien rendre — § Mode éco, troisième branche. Un bouton qui n'ouvre rien est pire qu'un bouton absent |
| 8 | **Mutating config** | `this.config.entity = '...'` | Always immutable — read-only access only |
| 9 | **Désactiver la molette de puissance quand le poêle est à l'arrêt** | `disabled` calculé sur l'état `hvac` du `climate` | `disabled` ne dépend que de l'état de l'entité `number` (`unavailable`/`unknown`) — décision utilisateur 2026-11-05 |

---

## Test Case Specifications

| Test ID | Type | Description | Input | Expected Output |
|---|---|---|---|---|
| TC-STOVE-U-1101 | Unit | La ligne de statut rend `sf-icon` avec `sci:stove-heat` en combustion | `sensor_status: 'combustion'` | `sf-icon[icon="sci:stove-heat"]` présent |
| TC-STOVE-U-1102 | Unit | La ligne de statut rend `sf-icon` avec `sci:stove-off` à l'arrêt | `sensor_status: 'off'` | `sf-icon[icon="sci:stove-off"]` présent |
| TC-STOVE-U-1103 | Unit | La ligne de statut porte sa classe de couleur en combustion | `sensor_status: 'combustion'` | `.status.red` présent, `.stove-status` = `combustion` |
| TC-STOVE-U-1104 | Unit | La ligne de statut porte sa classe de couleur à l'arrêt | `sensor_status: 'off'` | `.status.off` présent, `.stove-status` = `off` |
| TC-STOVE-U-1105 | Unit | `friendly_name` appears in header info | `attributes.friendly_name: 'Poêle Salon'` | textContent includes `'Poêle Salon'` |
| TC-STOVE-U-1111 | Unit | Error message when entity not found; config without `entity` refused | `entity: 'climate.missing'`, hass empty; then `setConfig({ type })` without `entity` | textContent includes `'Entité poêle non trouvée'`; `setConfig({ type })` throws `'You need to define an entity'` (decision 2026-11-04) |
| TC-STOVE-U-1113 | Unit | `styles.ts` exports `stoveStyles` as a Lit CSSResult | Import check | `typeof stoveStyles === 'object'` with `cssText` property |
| TC-STOVE-U-1114 | Unit | Le repli de libellé d'un statut absent de `STATUS_LABELS` remplace **tous** les underscores | `sensor_status: 'some_unknown_state'` | `.stove-status` = `some unknown state` (et non `some unknown_state`) |
| TC-STOVE-U-1115 | Unit | Le repli d'en-tête d'une entité sans `friendly_name` est **localisé** — il suit la langue de HA, il n'est pas un littéral | Entité sans `friendly_name`, `hass.locale.language` = `fr` puis `en` | `.header` = « Poêle » sous `fr`, `Stove` sous `en` |
| IT-STOVE-I-1101 | Integration | `sci-fi-stove` registers correctly in `customElements` | Load 'sci-fi.min.js' | `customElements.get('sci-fi-stove')` returns the class |
| IT-STOVE-I-1102 | Integration | Rend l'en-tête, le panneau info et la ligne de statut depuis un hass réel | Mount `state: 'heat'`, `sensor_status: 'combustion'`, pellets + stock | `.header` porte le `friendly_name`, `.content .info`, `sf-stove-image`, `sf-circle-progress-bar`, `sf-stack-bar` et `.stove-status` présents |
| IT-STOVE-I-1103 | Integration | `styles.ts` imported — no inline `css\`\`` block remains in the card source (`sci-fi-stove.ts` and its zone modules) | Read the source files | none declares one |

> [!NOTE]
> **Révision du 2026-08-12** (bead `ha-sci-fi-9xf`). Cette table décrivait un *new header
> design* dont une partie n'a jamais été construite. Ce qui a changé :
>
> Les identifiants retirés ne sont pas réécrits ci-dessous : le contrôle de couverture P14
> lit tout ID présent dans une spec comme une promesse à tenir, y compris dans une note
> de suppression.
>
> - **Lignes unitaires 1101 à 1104** — reformulées. Le comportement décrit est réel, mais
>   il vit dans la ligne de statut (`renderStatus`), pas dans un en-tête, et les classes
>   sont `.status.<couleur>` (off / amber / red / green / blue), pas `.sf-state-on|off`.
> - **Lignes unitaires 1106 à 1109** — retirées. `.sensor-tile`, `.sensor-tile.warn`,
>   `.bar-fill.pellet` et `.bar-fill.storage` n'existaient qu'en CSS mort dans
>   `styles.ts`, sous le commentaire « required by tests — legacy compatibility », pour
>   des tests jamais écrits. Aucun rendu ne les produit : les jauges sont
>   `sf-circle-progress-bar` et `sf-stack-bar`. Le CSS a été supprimé avec les lignes.
> - **Ligne unitaire 1110** — retirée. `header_message` n'existe ni dans
>   `SciFiStoveConfig` ni dans la carte, et la classe `.sf-header` n'existe pas. À
>   réintroduire *avec* la fonctionnalité si on la veut, par cohérence avec les cartes
>   lights et climates.
> - **Ligne de régression 1112** — retirée. « Tous les tests existants passent » est une
>   porte de régression, pas un cas de test : lui donner un ID la rendait circulaire.
> - **Ligne d'intégration 1102** — reformulée sur les sélecteurs réels.

---

## Error Handling Matrix

| Error | Detection | Response | Fallback |
|---|---|---|---|
| Config without `entity` (key absent, or not a non-empty string) | `validateConfig()` override, called by `setConfig()` | Throws `Error('You need to define an entity')` — the standard HA refusal; Lovelace renders its own configuration-error card | None — user must fix config. Amended 2026-11-04 (user decision, fix lot stove-bridge O2, bead ha-sci-fi-bnf): the card no longer accepts the config to fail at render with « … : undefined » |
| Entity not found (`this.hass.states[this.config.entity]` undefined) | Guard at top of `renderCard()` | Return error `<ha-card>` with a localized message — « Entité poêle non trouvée : <entity> » under `fr`, `Stove entity not found: <entity>` in the source locale | None — user must fix config |
| Capteur absent de `hass` | Garde dans la fonction de zone qui le lit (`renderFuelZone`, `renderReadingsZone`, `renderPowersZone`) | La cellule rend son repli — `.nothing` pour une quantité, `.no-temp` pour une température | Rien de trompeur : l'absence se voit |
| Capteur présent mais `unavailable`, `unknown` ou non numérique | `readNumber` / `readWholeNumber` / `isUnusable` (`src/utils/entity-state.ts`) | Comme un capteur absent : températures et puissances `N/A`, stock, entretien, pression et ventilation non rendus | Jamais `NaN`, ni une barre de stock pleine |
| État du capteur de granulés non numérique | Garde `Number.isFinite` dans `renderPelletQuantity` | La jauge `sf-circle-progress-bar` n'est pas rendue | Zone vide plutôt qu'une jauge à `NaN%` |
| Capteur de granulés publié en ratio (0–1) | `normalizePelletPct` (`src/utils/pellet.ts`), partagé avec `sf-bridge-stove` | Une valeur ≤ 1 est un ratio (×100), au-delà un pourcentage ; bornée à 0–100 et arrondie | Amendé le 2026-11-04 (décision utilisateur, lot fix stove-bridge O1, bead ha-sci-fi-15v) : la carte et le bridge lisent la même entité de la même façon |
| Service `climate.*` ou `switch.toggle` en échec | `_callService` du socle | `sf-toast` en erreur, portant le message du service | L'état affiché reste celui de `hass` — rien n'est supposé appliqué |
| `number.set_value` / `input_number.set_value` en échec, ou entité `number_power_level` `unavailable` | `_callService` du socle ; état de l'entité lu au rendu | un `sf-toast` en erreur portant le message du service, rendu comme texte ; molette `disabled` si `unavailable`/`unknown`/non numérique | L'état affiché reste celui de `hass` |
| `set_value` de `number_fan_speed` en échec, ou entité `unavailable` | `_callService` du socle ; état lu au rendu | `sf-toast` en erreur, message rendu comme texte ; molette `disabled`, `title` « Ventilation indisponible » | L'état affiché reste celui de `hass` |
| Entité de diagnostic (`sensor_door`, `sensor_alert`, `sensor_error`) absente, `unavailable` ou `unknown` | Lecture de `hass.states` au rendu | Rien rendu — aucune ligne `.diagnostic` | La carte rend comme sans le champ |
| Entité de diagnostic d'un domaine inattendu (porte hors `binary_sensor.`, alerte/erreur hors `sensor.`) | Garde de préfixe au rendu | Rien rendu | Mauvaise saisie de l'éditeur sans effet visible |
| `hass.formatEntityState` absent, ou en échec (lève, non-chaîne, vide), ou `attributes.code` absent / vide / non fini | `try` et test de type au rendu | Texte : état brut, `_` → espaces ; erreur sans ` (<code>)` | Toujours un texte, rendu comme texte |
| Entité de compteur d'usure absente, `unavailable`, `unknown`, hors `sensor.` ou id mal formé | Lecture de `hass.states` au rendu, garde de forme et de préfixe | Ligne `.wear-counter` gardée, valeur « — » ; aucun compteur configuré → ni bouton ni vue | L'utilisateur voit le compteur mal configuré |
| Compteur d'usure : `hass.formatEntityState` absent ou en échec | `formattedState` (`state-label.ts`) | État brut suivi de `unit_of_measurement`, rendu comme texte | Toujours une valeur |
| No `hass` available | `SciFiBaseCard` base class guard before `renderCard()` is called | Base class returns empty template | Transparent empty card |
| Missing `friendly_name` attribute | Nullish coalescing on a localized fallback in the header | Show « Poêle » under `fr`, `Stove` in the source locale | Always renders something |

---

## Deep Links

| Reference | Location |
|---|---|
| Existing stove card implementation | [sci-fi-stove.ts](../../../src/cards/stove/sci-fi-stove.ts#L1) |
| Climate styles pattern to follow | [climates/styles.ts](../../../src/cards/climates/styles.ts#L1) |
| Light card CSS patterns | [sci-fi-lights.ts](../../../src/cards/lights/sci-fi-lights.ts#L1) |
| Common tokens source | [styles/common.ts](../../../src/styles/common.ts#L1) |
| Existing stove tests (frozen selectors) | [sci-fi-stove.test.ts](../../../tests/cards/stove/sci-fi-stove.test.ts#L1) |
| Config types contract | [Spec 05 § sci-fi-stove](../05_cards.md#sci-fi-stove) |
| sf-icon binding rule | [architecture.md § sf-icon Binding Rule](../../CODEMAPS/architecture.md#sf-icon-binding-rule) |
| ADR-018 palette fixed identity | [ADR-018](../../adr/ADR-018_palette-fixed-identity.md) |
| ADR-005 zero-breaking-change contract | [Spec 05 L6](../05_cards.md#L6) |


## Adversarial Fixes: Edge Cases

| # | Attendu | État |
|---|---|---|
| 1 | Quand `entity.state` vaut `unavailable` ou `unknown`, la carte désactive ses contrôles et rend un état visuel distinct (surcouche « Offline ») | ⬜ **non livré** — aucune branche de `sci-fi-stove.ts` ne lit `'unavailable'` ni `'unknown'` au niveau de la carte, et aucun cas ne l'exerce. Cette ligne était un MUST sans implémentation ni test : la laisser au présent de l'indicatif, c'était promettre un comportement que la carte n'a pas. Suivi par le bead `ha-sci-fi-zdw` |

Le repli réel aujourd'hui : un capteur absent ou non numérique n'est pas rendu
(§ Error Handling Matrix), et une entité `climate` absente de `hass` rend la
carte d'erreur. Un `unavailable` traverse donc l'affichage comme une valeur
d'état ordinaire — `STATUS_ICONS` ne le connaît pas, il tombe sur
`sci:stove-unknow` et la couleur `off`.
