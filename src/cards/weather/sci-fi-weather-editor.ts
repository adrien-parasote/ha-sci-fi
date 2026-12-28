/**
 * <sci-fi-weather-editor> — Graphical editor for the sci-fi-weather card.
 *
 * Sections:
 *   1. Weather  — entity picker (required)
 *   2. Technical — forecast day limit slider
 *   3. Chart    — first chart kind dropdown
 *   4. Alert    — alert entity + 4 state inputs
 *
 * Spec 10 § sci-fi-weather-editor
 */
import {msg} from '@lit/localize';
import {type TemplateResult, html} from 'lit';
import {customElement, state} from 'lit/decorators.js';

import type {EditorHassEntity} from '../../components/editor-inputs/sf-editor-dropdown-entity.js';
import type {InputUpdateDetail} from '../../components/editor-inputs/sf-editor-input.js';
import {sciFiEditorCommonStyles} from '../../styles/editor-common.js';
import type {HomeAssistantExt} from '../../types/ha.js';
import {SciFiBaseEditor} from '../../utils/base-editor.js';
import {withKey} from '../../utils/with-key.js';
import type {SciFiWeatherConfig} from './config.js';

import '../../components/editor-inputs/sf-editor-input.js';
import '../../components/editor-inputs/sf-editor-dropdown-entity.js';
import '../../components/editor-inputs/sf-editor-slider.js';
import '../../components/editor-inputs/sf-editor-dropdown.js';

import {DOMAIN} from '../../types/domains.js';
import {weatherLabels, weatherSectionIcons} from './labels.js';

/** The label of each series the dropdown offers, in the language of the moment. */
function chartKindLabels(): Record<
  'temperature' | 'precipitation' | 'wind',
  string
> {
  return {
    temperature: msg('Temperature'),
    precipitation: msg('Precipitation'),
    wind: msg('Wind Speed'),
  };
}

/** A dashboard written by hand carries the spelling weather.md documents, `wind_speed`. */
function chartKindLabel(kind: string | undefined): string {
  const key = kind === 'wind_speed' ? 'wind' : kind;
  return (
    Object.entries(chartKindLabels()).find(([known]) => known === key)?.[1] ??
    ''
  );
}

function chartKindOf(label: string): string {
  return (
    Object.entries(chartKindLabels()).find(([, text]) => text === label)?.[0] ??
    label
  );
}

@customElement('sci-fi-weather-editor')
export class SciFiWeatherEditor extends SciFiBaseEditor {
  protected override get cardLabels(): Record<string, string> {
    return weatherLabels();
  }

  protected override get cardSectionIcons(): Record<string, string> {
    return weatherSectionIcons();
  }

  @state() private _weatherEntities: EditorHassEntity[] = [];

  static override styles = [sciFiEditorCommonStyles];

  protected override onHass(hass: HomeAssistantExt): void {
    if (this._weatherEntities.length > 0) return;
    this._weatherEntities = Object.values(hass.states)
      .filter((e) => e.entity_id.startsWith(`${DOMAIN.WEATHER}.`))
      .map((e) => ({
        entity_id: e.entity_id,
        attributes: {
          friendly_name: e.attributes['friendly_name'],
          icon: e.attributes['icon'],
        },
      }));
  }

  private _update(e: CustomEvent<InputUpdateDetail>): void {
    const newConfig = this._getNewConfig<SciFiWeatherConfig>();
    const {id, kind, value} = e.detail;

    if (kind === 'alert') {
      this._dispatchChange({
        ...newConfig,
        alert: withKey(newConfig.alert, id, value),
      } as SciFiWeatherConfig);
      return;
    }
    const [key, stored] =
      kind === 'chart'
        ? ['chart_first_kind_to_render', chartKindOf(value)]
        : [id, value];
    this._dispatchChange(withKey(newConfig, key, stored));
  }

  protected override renderEditor(): TemplateResult {
    const config = this.config as SciFiWeatherConfig;
    return html`
      <div class="card" @input-update="${this._update}">
        <div class="container">

          <!-- 1. Weather entity (required) -->
          <section>
            <h1>${this.getSectionTitle('section-title-weather')}</h1>
            <sf-editor-dropdown-entity
              element-id="weather_entity"
              kind="weather_entity"
              required
              label="${this.getLabel('input-weather-entity')}"
              icon="mdi:city"
              .value="${config.weather_entity ?? ''}"
              .items="${this._weatherEntities}"
            ></sf-editor-dropdown-entity>
          </section>

          <!-- 2. Technical — forecast limit -->
          <section>
            <h1>${this.getSectionTitle('section-title-technical')} <span style="font-size:0.75rem">${this.getLabel('text-optional')}</span></h1>
            <sf-editor-slider
              element-id="weather_daily_forecast_limit"
              kind="weather_daily_forecast_limit"
              label="${this.getLabel('input-daily-forecast-number')}"
              icon="mdi:counter"
              min="1"
              max="15"
              step="1"
              .value="${String(config.weather_daily_forecast_limit ?? 5)}"
            ></sf-editor-slider>
          </section>

          <!-- 3. Chart kind -->
          <section>
            <h1>${this.getSectionTitle('section-title-chart')} <span style="font-size:0.75rem">${this.getLabel('text-optional')}</span></h1>
            <sf-editor-dropdown
              element-id="chart_first_kind_to_render"
              kind="chart"
              label="${this.getLabel('input-chart-first-focus-data')}"
              .value="${chartKindLabel(config.chart_first_kind_to_render)}"
              .items="${Object.values(chartKindLabels())}"
            ></sf-editor-dropdown>
          </section>

          <!-- 4. Alert entity -->
          <section>
            <h1>${this.getSectionTitle('section-title-alert')} <span style="font-size:0.75rem">${this.getLabel('text-optional')}</span></h1>
            <sf-editor-input
              element-id="entity_id"
              kind="alert"
              label="${this.getLabel('input-weather-alert-entity-id')}"
              icon="mdi:weather-sunny-alert"
              .value="${config.alert?.entity_id ?? ''}"
            ></sf-editor-input>
            <sf-editor-input
              element-id="state_green"
              kind="alert"
              label="${this.getLabel('input-alert-green')}"
              icon="mdi:state-machine"
              .value="${config.alert?.state_green ?? ''}"
            ></sf-editor-input>
            <sf-editor-input
              element-id="state_yellow"
              kind="alert"
              label="${this.getLabel('input-alert-yellow')}"
              icon="mdi:state-machine"
              .value="${config.alert?.state_yellow ?? ''}"
            ></sf-editor-input>
            <sf-editor-input
              element-id="state_orange"
              kind="alert"
              label="${this.getLabel('input-alert-orange')}"
              icon="mdi:state-machine"
              .value="${config.alert?.state_orange ?? ''}"
            ></sf-editor-input>
            <sf-editor-input
              element-id="state_red"
              kind="alert"
              label="${this.getLabel('input-alert-red')}"
              icon="mdi:state-machine"
              .value="${config.alert?.state_red ?? ''}"
            ></sf-editor-input>
          </section>

        </div>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sci-fi-weather-editor': SciFiWeatherEditor;
  }
}
