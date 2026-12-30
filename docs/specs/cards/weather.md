> Document Type: Reference
> YAML contract — Full implementation spec in [05_cards.md](../05_cards.md#sci-fi-weather)
> Depends on: [Spec 02](../02_domain_selectors.md#blueprint-coverage), [Spec 03](../03_base_classes.md#blueprint-coverage)

# sci-fi-weather Schema

### sci-fi-weather

```typescript
// src/types/config.ts
interface SciFiWeatherAlertConfig {
  readonly entity_id: string;
  readonly state_green?: string;
  readonly state_yellow?: string;
  readonly state_orange?: string;
  readonly state_red?: string;
}

interface SciFiWeatherConfig {
  readonly weather_entity: string;                          // ← "weather_entity" (NOT weather_entity_id)
  readonly weather_daily_forecast_limit?: number;           // range [0, 15], default: 10
  readonly chart_first_kind_to_render?: 'temperature' | 'precipitation' | 'wind' | 'wind_speed';
                                                            // ← 'wind' is the v0.9.6 spelling the editor
                                                            //   writes; 'wind_speed' is the runtime series
                                                            //   key. Both are read (ADR-005), and an
                                                            //   unknown value falls back to 'temperature'
                                                            //   rather than throwing through render.
  readonly alert?: SciFiWeatherAlertConfig;                 // ← DO NOT REMOVE
}
```

**Exemple :**
```yaml
type: custom:sci-fi-weather
weather_entity: weather.la_chapelle_sur_erdre
weather_daily_forecast_limit: 10
alert:
  entity_id: sensor.44_weather_alert
  state_green: Vert
  state_yellow: Jaune
  state_orange: Orange
  state_red: Rouge
```


# 08 — Sci-Fi Weather Card UI Restoration

> Document Type: Implementation

## 1. Description & Goal
The `sci-fi-weather` component has lost its original, complex UI during the migration to Lit and TypeScript. The goal is to strictly restore the original design, functionality, and styling from the legacy codebase while respecting the new architecture.

## Deep Links
- **Source Component**: [sci-fi-weather.ts](../../../src/cards/weather/sci-fi-weather.ts#L1)
- **Base Class**: [base-card.ts](../../../src/utils/base-card.ts#L1)
- **Types**: [config.ts `SciFiWeatherConfig`](../../../src/cards/weather/config.ts#L18)

## Assumptions

| ID | Assumption | Risk | Validation |
|---|---|---|---|
| 1 | Chart.js version 4.x is compatible with old logic | Medium | Verified via `grep chart.js package.json` — version ^4 confirmed |
| 2 | Extracted SVGs from sf-weather-icons match layout | Low | Verified via `grep -r sci-fi-weather-icon src/` — component already used |
| 3 | Old logic maps perfectly to Lit | High | Validated via Lit lifecycle review — private @state() properties replace old JS class fields |

## 3. Implementation Details

### Data Models
- **Sun State**: Calculate `isDay()` using `sun.sun` attributes (next_dawn, next_dusk, etc.).
- **Weather State**: Fetch basic weather attributes and custom extra sensors (`daily_precipitation`, `freeze_chance`, `rain_chance`, `snow_chance`, `cloud_cover`).
- **Date/Time**: The clock is read every 10 seconds via `setInterval`; the card repaints when the displayed minute changes.

### UI Layout
- **Header**: Contains the main animated weather icon and a clock (hour + date) aligned to the right.
- **Alerts**: one badge per phenomenon above green, each at its own level, read by `readWeatherAlert()` as in [hexa-tiles](hexa-tiles.md#weather-alert-banner): case and outer spaces are ignored, and the levels default to `Vert`, `Jaune`, `Orange`, `Rouge`. Nothing shows when the state of the entity is green or stands for no level. When no phenomenon matches, a single badge shows the state itself.
- **Today Summary**: Renders 5 key metrics (`cloud`, `precipitation`, `rainy`, `frozen`, `snowy`) using `<sci-fi-weather-icon>`.
- **Missing figures**: a sensor that is absent, `unavailable` or `unknown`, and a temperature the entity or the forecast does not carry, read `—`: never `0`, never `undefined`.
- **Chart**: 
  - Integrated with 'Chart.js'.
  - Top dropdown to switch chart data type (`temperature`, `precipitation`, `wind_speed`).
  - The unit in the title is the one of the weather entity (`temperature_unit`, `precipitation_unit`, `wind_speed_unit`), else the one of `hass.config.unit_system`; with neither, the title carries no unit.
  - Implements a custom Chart.js plugin `afterDatasetsDraw` to render weather SVG icons at data points directly on the canvas.
- **Daily Forecast (Footer)**: 
  - Horizontal scrolling list of daily forecasts.
  - Interactive: Clicking a day updates `_day_selected` and automatically redraws the Chart to show hourly data for that specific day.

### Styling
- The full CSS from 'old_weather_style.js' must be ported to the Lit `styles` getter.
- Use CSS variables (`--primary-bg-color`, `--secondary-light-color`) as defined in the global design system.

## Cross-Spec Contracts

 ### Produces
| Path / Identifier | Format | Schema location | Consumers |
|---|---|---|---|
| `sci-fi-weather` | Custom Element | This spec | HA Lovelace Dashboard |

 ### Consumes
| Path / Identifier | Format | Schema location | Producer |
|---|---|---|---|
| `SciFiBaseCard` | Abstract class | `src/utils/base-card.ts` | Spec 03 |
| `sciFiCommonStyles` | Lit CSS | `src/styles/common.ts` | Spec 03 |
| `SciFiWeatherConfig`, `SciFiWeatherAlertConfig` | TS interfaces | Spec 05 § sci-fi-weather | `src/types/config.ts` |
| 'sci-fi-weather-icons.js' | JS icon map | `src/components/sf-icon/` | Spec 04 |
| Chart.js | External lib | `package.json` | `chart.js@^4` |
| `getStubConfig` / `getConfigElement` | Abstract methods | Spec 05 | `src/utils/base-card.ts` |

 ### Public Interface
| Element | Signature | Description |
|---|---|---|
| `sci-fi-weather` | Custom Element | HA Lovelace weather card (unchanged tag) |
| `setConfig(config)` | `(config: SciFiWeatherConfig) => void` | Called by HA to configure the card |
| `getCardSize()` | `() => number` | Returns layout size hint to Lovelace |

 ### External Invocations
| Service | Action | Params | When |
|---|---|---|---|
| `hass.connection.subscribeMessage(…, { type: 'weather/subscribe_forecast' })` | Subscribe to the `hourly` and the `daily` forecast | `entity_id`, `forecast_type` | When the card is on the page and its entity is known. Released when the card leaves the page or the entity changes; what a released subscription still answers is ignored |

 ### Tracked Concepts
| Concept | Shared with | Description |
|---|---|---|
| Weather alert level detection | hexa-tiles.md | Same `state_green/yellow/orange/red` config pattern, read by the same `readWeatherAlert()` (`src/selectors/weather-alert.ts`) |
| `weather_alert_entity` attribute keys as phenomenon names | hexa-tiles.md | Both cards read phenomenon names from alert entity attribute keys |


## Anti-Patterns

| # | Anti-Pattern | Violation | Correct Behavior |
|---|---|---|---|
| 1 | Creating many helpers files | Module fragmentation for simple UI state | Embed utility logic inside 'sci-fi-weather.ts' as private methods. |
| 2 | DOM element creation via JS | Violates Lit framework patterns | Declare `<canvas>` in HTML template and use `@query`. |
| 3 | Unmanaged Chart.js instances | Memory leaks and rendering artifacts | Call `this._chart.update()` or `this._chart.destroy()` when updating. |
| 4 | Duplicating SVG icons | Wasted bundle size | Import from 'sci-fi-weather-icons.js' as in original |
| 5 | Polluting Home Assistant entity | Anti-pattern to add props to Hass objects | Create local wrapper or mapping dictionary |
| 6 | Decoding an icon in the draw hook | `afterDatasetsDraw` runs at every frame | Each icon is decoded once into a shared image, the chart is drawn again when it is ready, and the chart has `animation: false` |

## Error Handling

| Error | Detection | Response | Fallback |
|---|---|---|---|
| Missing `this.hass` or config | Null check in `render()` | Return `nothing` | Blank render |
| A forecast subscription fails | `subscribeMessage` rejects | `console.warn`, then one retry after 5 s | The `forecast` attribute of the entity when it has one, else an empty chart |
| Missing weather entity | `hass.states[config.weather_entity]` is undefined | Skip rendering sensor data | Empty state icons / N/A text |

## Test Case Specifications

| ID | Description | Preconditions | Action | Expected Result |
|---|---|---|---|---|
| TC-WEATHER-U-001 | Header rendering | Valid config | Render component | Header shows correct icon and time |
| TC-WEATHER-U-002 | Alerts rendering | Alert entity has state | Render component | Alerts section displays correctly |
| TC-WEATHER-U-003 | Today summary rendering | Weather entity has sensors | Render component | 5 sensors displayed |
| TC-WEATHER-U-004 | Chart rendering | Chart instance created | Render component | Chart.js canvas rendered with data |
| TC-WEATHER-U-005 | Days list rendering | Daily forecast exists | Render component | List of days is rendered |
| IT-WEATHER-I-001 | Chart Interaction | Component rendered | Click dropdown menu | `_chartDataKind` updates, chart type changes |
| IT-WEATHER-I-002 | Day Selection | Component rendered | Click a day in footer | `_day_selected` updates, chart updates hourly data |
| IT-WEATHER-I-003 | Clock Update | Component rendered | Wait 60 seconds | Header time updates |
| IT-WEATHER-I-004 | weatherIcon plugin | Chart plugin from _getChartPlugins() | Call afterDatasetsDraw with a datum carrying a weather icon name (Image load mocked); then make Chart.js construction throw and render the chart | drawImage is called for the datum; the failure calls console.warn with "Chart.js failed to init" and the error, and does not throw |
