import {msg, updateWhenLocaleChanges} from '@lit/localize';
import {LitElement, type TemplateResult, css, html, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';

import {sciFiCommonStyles} from '../../styles/common.js';

import '../../components/sf-wheel.js';
import '../../components/buttons/sf-button-card-select.js';

import {ownValue} from '../../components/sf-icon/icon-names.js';
import type {ClimateEntity} from '../../types/ha.js';
import {DEFAULT_STATE_COLORS, DEFAULT_STATE_ICONS} from './config.js';
import {RADIATOR_SVG} from './radiator-svg.js';
import {temperatureChoices} from './temperature-wheel.js';

/** What `change-hvac-mode` and `change-preset-mode` carry: the radiator and the mode picked for it. */
export interface ModeChange {
  readonly id: string;
  readonly mode: string;
}

/** What `change-temperature` carries. */
export interface TemperatureChange {
  readonly id: string;
  readonly temperature: number;
}

/** What a list or the wheel of the radiator offers, and what picking it changes. */
type RadiatorChoice = {
  readonly id: string;
  readonly text: string;
  readonly color?: string;
  readonly icon?: string;
} & (
  | {readonly action: 'mode' | 'preset'}
  | {readonly action: 'temperature'; readonly value: number}
  | {readonly action?: undefined}
);

/** The icons and the colours of a card configuration, by state and by mode. */
type ConfiguredStyles = Readonly<Record<string, string>>;
interface RadiatorStyles {
  readonly mode?: {
    readonly colors?: ConfiguredStyles;
    readonly icons?: ConfiguredStyles;
  };
  readonly state?: {
    readonly colors?: ConfiguredStyles;
    readonly icons?: ConfiguredStyles;
  };
}

const STATE_CLIMATE_HEAT = 'heat';
const STATE_CLIMATE_COOL = 'cool';
const STATE_CLIMATE_OFF = 'off';
const STATE_CLIMATE_AUTO = 'auto';

const HASS_CLIMATE_PRESET_MODE_FROST_PROTECTION = 'frost_protection';
const HASS_CLIMATE_PRESET_MODE_FROST = 'frost';
const HASS_CLIMATE_PRESET_MODE_ECO = 'eco';
const HASS_CLIMATE_PRESET_MODE_COMFORT = 'comfort';
const HASS_CLIMATE_PRESET_MODE_COMFORT_1 = 'comfort_1';
const HASS_CLIMATE_PRESET_MODE_COMFORT_2 = 'comfort_2';
const HASS_CLIMATE_PRESET_MODE_BOOST = 'boost';
const HASS_CLIMATE_PRESET_MODE_NONE = 'none';
const HASS_CLIMATE_PRESET_MODE_EXTERNAL = 'external';
const HASS_CLIMATE_PRESET_MODE_PROG = 'prog';
const HASS_CLIMATE_PRESET_MODE_AUTO = 'auto';

/**
 * Home Assistant reports preset modes with underscores (`comfort_1`), while the
 * YAML contract — and the editor's MODE_KEYS — spell the two comfort levels
 * with a hyphen (`comfort-1`). Looking up the raw HA key therefore missed every
 * icon and colour a user had configured for those two modes: the config was
 * writable, saved, and unreadable.
 *
 * `frost` / `frost_protection` are the same story: the icon was already aliased
 * one way by hand, the colour was not.
 */
const PRESET_STYLE_KEYS: Record<string, readonly string[]> = {
  comfort_1: ['comfort-1', 'comfort_1'],
  'comfort-1': ['comfort-1', 'comfort_1'],
  comfort_2: ['comfort-2', 'comfort_2'],
  'comfort-2': ['comfort-2', 'comfort_2'],
  [HASS_CLIMATE_PRESET_MODE_FROST]: [
    HASS_CLIMATE_PRESET_MODE_FROST,
    HASS_CLIMATE_PRESET_MODE_FROST_PROTECTION,
  ],
  [HASS_CLIMATE_PRESET_MODE_FROST_PROTECTION]: [
    HASS_CLIMATE_PRESET_MODE_FROST_PROTECTION,
    HASS_CLIMATE_PRESET_MODE_FROST,
  ],
};

/** The configured value for a mode, under any spelling the contract accepts. */
function lookupModeStyle(
  map: ConfiguredStyles | undefined,
  mode: string
): string | undefined {
  if (!map) return undefined;
  // hasOwnProperty, not a bare index: `PRESET_STYLE_KEYS['toString']` resolves
  // up the prototype chain to a function, and `for … of` a function throws
  // "not iterable" — a preset mode named like an Object member would crash the
  // tile instead of falling back.
  const aliases = Object.prototype.hasOwnProperty.call(PRESET_STYLE_KEYS, mode)
    ? PRESET_STYLE_KEYS[mode]
    : undefined;
  for (const key of aliases ?? [mode]) {
    if (Object.prototype.hasOwnProperty.call(map, key) && map[key])
      return map[key];
  }
  return undefined;
}

/** The configured value of a state, its default, else those of `off`. */
function stateStyle(
  configured: ConfiguredStyles | undefined,
  defaults: ConfiguredStyles,
  state: string
): string {
  const own = (key: string) =>
    ownValue(configured ?? {}, key) || ownValue(defaults, key);
  return own(state) || own(STATE_CLIMATE_OFF)!;
}

@customElement('sf-radiator')
export class SciFiRadiator extends LitElement {
  constructor() {
    super();
    updateWhenLocaleChanges(this);
  }

  static override styles = [
    sciFiCommonStyles,
    css`
      :host {
        display: flex;
        flex-direction: row;
        height: 100%;
        width: 368px;
        position: relative;
      }
      .name {
        position: absolute;
        top: 25px;
        left: 0;
        color: rgba(255, 255, 255, 0.4);
      }
      .img {
        display: flex;
        height: 100%;
        align-items: end;
      }
      .content {
        flex: 1;
        display: flex;
        flex-direction: row;
      }
      .content .right {
        padding: 25px 10px;
        display: flex;
        flex-direction: column;
        justify-content: center;
        align-items: center;
        row-gap: 60px;
        max-width: 120px;
        overflow: visible;
      }
      .content .right sf-button-card-select {
        --title-color: rgba(255, 255, 255, 0.4);
        --btn-padding: 5px 5px 5px 10px;
        --min-width: 80px;
      }
      .content .left {
        flex: 1;
        display: flex;
        align-items: flex-start;
        flex-direction: column;
        justify-content: flex-start;
        position: relative;
      }
      .content .left .select-temperature {
        position: absolute;
        bottom: 197px;
        left: 0;
        padding-left: 10px;
        transform: translateY(50%);
      }
      .content .left .select-temperature .display {
        position: absolute;
        display: flex;
        flex-direction: row;
        right: calc(100% - 10px);
        top: 50%;
        transform: translateY(-50%);
        align-items: center;
      }
      .content .left .select-temperature .display .h-path,
      .content .left .temperature .temperature-label .display .h-path {
        border-top: 1px solid var(--sf-primary);
        width: 20px;
      }
      .content .left .select-temperature .display .circle {
        background-color: var(--sf-primary);
        width: 6px;
        height: 6px;
        border-radius: 50%;
        border: none;
      }
      .content .left .select-temperature sf-wheel {
        --item-font-size: var(--sf-text-sm, 12px);
        --wheel-item-color: var(--sf-primary);
        --text-font-color: rgba(255, 255, 255, 0.6);
        --sf-disabled-icon-color: rgba(255, 255, 255, 0.4);
        --padding: 5px;
        --border: 1px solid var(--sf-primary);
      }
      .content .left .temperature {
        display: flex;
        flex: 1;
        width: 100%;
        align-items: center;
      }
      .content .left .temperature .temperature-label {
        display: flex;
        position: relative;
        flex-direction: row;
        font-size: 40px;
        justify-content: center;
        color: var(--sf-primary);
        text-shadow: 0px 0px 5px var(--sf-primary);
        width: 100%;
        height: fit-content;
        padding-bottom: 4px;
        margin-right: 10px;
      }
      .content .left .temperature .temperature-label .radical {
        align-self: center;
      }
      .content .left .temperature .temperature-label .decimal {
        display: flex;
        flex-direction: column;
        font-size: 15px;
        justify-content: center;
      }
      /* The display is positioned at bottom-left and includes boule + full-width line */
      .content .left .temperature .temperature-label .display {
        position: absolute;
        display: flex;
        flex-direction: row;
        align-items: center;
        left: -45px;
        bottom: -1px;
        right: 0;
      }
      .content .left .temperature .temperature-label .display .h-path {
        flex: 1;
      }
    `,
  ];

  @property({type: Object})
  climateEntity = {} as ClimateEntity;

  @property({type: Object})
  cardStyles: RadiatorStyles = {
    mode: {colors: {}, icons: {}},
    state: {colors: {}, icons: {}},
  };

  @property({type: String})
  unit = '°C';

  @property({type: Array, attribute: 'excluded-modes'})
  excludedModes = [
    HASS_CLIMATE_PRESET_MODE_NONE,
    HASS_CLIMATE_PRESET_MODE_EXTERNAL,
    HASS_CLIMATE_PRESET_MODE_PROG,
    HASS_CLIMATE_PRESET_MODE_AUTO,
  ];

  @property({type: Array, attribute: 'excluded-hvac'})
  excludeHvac = [STATE_CLIMATE_OFF];

  protected override render(): TemplateResult | typeof nothing {
    if (!this.climateEntity || !this.climateEntity.attributes) return nothing;
    return html`
      <div class="name">${this.climateEntity.attributes.friendly_name || msg('Radiator')}</div>
      <div class="img">${this.__displayImage()}</div>
      <div class="content">
        <div class="left">${this.__displayleft()}</div>
        <div class="right">${this.__displayRight()}</div>
      </div>
    `;
  }

  private __displayImage(): TemplateResult {
    return RADIATOR_SVG;
  }

  private __displayleft(): TemplateResult {
    const choices = temperatureChoices(this.climateEntity.attributes);
    return html`
      <div class="select-temperature">
        <div class="display">
          <div class="circle"></div>
          <div class="h-path"></div>
        </div>
        <sf-wheel
          label=${msg('Temperature')}
          .items=${this.__getTemperatureItems(choices)}
          selected-id="${String(Number(this.climateEntity.attributes.temperature))}"
          @wheel-change="${this.__select}"
          ?disabled=${
            choices.length === 0 ||
            [STATE_CLIMATE_AUTO, STATE_CLIMATE_OFF].includes(
              this.climateEntity.state
            )
          }
          in-line
          no-wrap
        ></sf-wheel>
      </div>
      ${this.__getCurrentTemperature()}
    `;
  }

  private __getCurrentTemperature(): TemplateResult | typeof nothing {
    if (!this.climateEntity.attributes.current_temperature) return nothing;
    const currTemp =
      this.climateEntity.attributes.current_temperature.toFixed(1);
    const parts = currTemp.split('.');

    return html` <div class="temperature">
      <div class="temperature-label">
        <div class="display">
          <div class="circle" style="width: 6px; height: 6px; border-radius: 50%; background-color: var(--sf-primary); border: none;"></div>
          <div class="h-path"></div>
        </div>
        <div class="radical">
          ${parts[0]}
        </div>
        <div class="decimal">
          <div>${this.unit}</div>
          <div>
            .${parts[1]}
          </div>
        </div>
      </div>
    </div>`;
  }

  private __getLabel(key: string): string {
    const labels: Record<string, string> = {
      [STATE_CLIMATE_HEAT]: msg('heat'),
      [STATE_CLIMATE_COOL]: msg('cool'),
      [STATE_CLIMATE_OFF]: msg('off'),
      [STATE_CLIMATE_AUTO]: msg('auto'),
      [HASS_CLIMATE_PRESET_MODE_FROST_PROTECTION]: msg('frost protection'),
      [HASS_CLIMATE_PRESET_MODE_FROST]: msg('frost protection'),
      [HASS_CLIMATE_PRESET_MODE_ECO]: msg('eco'),
      [HASS_CLIMATE_PRESET_MODE_COMFORT]: msg('comfort'),
      [HASS_CLIMATE_PRESET_MODE_COMFORT_1]: msg('comfort-1'),
      [HASS_CLIMATE_PRESET_MODE_COMFORT_2]: msg('comfort-2'),
      [HASS_CLIMATE_PRESET_MODE_BOOST]: msg('boost'),
      [HASS_CLIMATE_PRESET_MODE_NONE]: msg('none'),
      [HASS_CLIMATE_PRESET_MODE_EXTERNAL]: msg('external'),
      [HASS_CLIMATE_PRESET_MODE_PROG]: msg('prog'),
    };
    return labels[key] || key;
  }

  /**
   * 05_cards.md §8 and climates.md TC-CLIMATES-U-005: a mode absent from `mode_icons` /
   * `mode_colors`, like a state with neither value nor default, shows the `off` STATE icon
   * and colour — not a generic placeholder.
   */
  private __modeIcon(mode: string): string {
    return (
      lookupModeStyle(this.cardStyles?.mode?.icons, mode) ??
      this.__stateIcon(STATE_CLIMATE_OFF)
    );
  }

  private __modeColor(mode: string): string {
    return (
      lookupModeStyle(this.cardStyles?.mode?.colors, mode) ??
      this.__stateColor(STATE_CLIMATE_OFF)
    );
  }

  private __stateIcon(state: string): string {
    return stateStyle(
      this.cardStyles?.state?.icons,
      DEFAULT_STATE_ICONS,
      state
    );
  }

  private __stateColor(state: string): string {
    return stateStyle(
      this.cardStyles?.state?.colors,
      DEFAULT_STATE_COLORS,
      state
    );
  }

  private __displayRight(): TemplateResult {
    const presetMode = this.climateEntity.attributes.preset_mode as string;
    const hvacMode = this.climateEntity.state;
    const preset_color = this.__modeColor(presetMode) + ';';
    const hvac_color = this.__stateColor(hvacMode) + ';';
    const preset_icon = this.__modeIcon(presetMode);
    const hvac_icon = this.__stateIcon(hvacMode);

    return html`
      <sf-button-card-select
        position="bottom"
        .icon=${preset_icon}
        title="${msg('Preset')}"
        text="${this.__getLabel(presetMode)}"
        .items=${this.__getPresetOptions()}
        @button-select="${this.__select}"
        style="--sf-primary-icon-color:${preset_color} --label-color: ${preset_color}"
      ></sf-button-card-select>
      <sf-button-card-select
        position="bottom"
        .icon=${hvac_icon}
        title="${msg('Mode')}"
        text="${this.__getLabel(hvacMode)}"
        .items=${this.__getHvacOptions()}
        @button-select="${this.__select}"
        style="--sf-primary-icon-color:${hvac_color} --label-color: ${hvac_color}"
      ></sf-button-card-select>
    `;
  }

  private __getPresetOptions(): RadiatorChoice[] {
    const presetModes = this.climateEntity.attributes.preset_modes || [];
    return presetModes
      .filter((m) => {
        if (this.climateEntity.state === STATE_CLIMATE_AUTO) {
          if (
            ![
              HASS_CLIMATE_PRESET_MODE_FROST,
              HASS_CLIMATE_PRESET_MODE_FROST_PROTECTION,
            ].includes(this.climateEntity.attributes.preset_mode as string)
          ) {
            return m === HASS_CLIMATE_PRESET_MODE_FROST_PROTECTION;
          }
          return [
            HASS_CLIMATE_PRESET_MODE_ECO,
            HASS_CLIMATE_PRESET_MODE_COMFORT,
          ].includes(m);
        }
        return (
          !this.excludedModes.includes(m) &&
          m !== this.climateEntity.attributes.preset_mode
        );
      })
      .map((mode) => {
        // The hand-rolled frost→frost_protection alias that used to live here
        // is one entry of PRESET_STYLE_KEYS now, and it covers the colour too.
        return {
          id: mode,
          action: 'preset',
          color: this.__modeColor(mode),
          icon: this.__modeIcon(mode),
          text: this.__getLabel(mode),
        };
      });
  }

  private __getHvacOptions(): RadiatorChoice[] {
    const hvacModes = this.climateEntity.attributes.hvac_modes || [];
    return hvacModes
      .filter((m) => !this.excludeHvac.includes(m))
      .map((hvac_mode) => {
        return {
          id: hvac_mode,
          action: 'mode',
          color: this.__stateColor(hvac_mode),
          icon: this.__stateIcon(hvac_mode),
          text: this.__getLabel(hvac_mode),
        };
      });
  }

  private __getTemperatureItems(choices: readonly number[]): RadiatorChoice[] {
    if (choices.length === 0) return [{id: 'none', text: '--'}];
    return choices.map((value) => ({
      id: String(value),
      action: 'temperature',
      text: `${value}${this.unit}`,
      value,
    }));
  }

  private __select(e: CustomEvent<RadiatorChoice>): void {
    e.preventDefault();
    e.stopPropagation();
    let event;

    if (
      e.detail.action === 'mode' &&
      e.detail.id !== this.climateEntity.state
    ) {
      event = new CustomEvent<ModeChange>('change-hvac-mode', {
        bubbles: true,
        composed: true,
        detail: {
          id: this.climateEntity.entity_id,
          mode: e.detail.id,
        },
      });
    }

    if (
      e.detail.action === 'preset' &&
      e.detail.id !== this.climateEntity.attributes.preset_mode
    ) {
      event = new CustomEvent<ModeChange>('change-preset-mode', {
        bubbles: true,
        composed: true,
        detail: {
          id: this.climateEntity.entity_id,
          mode: e.detail.id,
        },
      });
    }

    if (e.detail.action === 'temperature') {
      event = new CustomEvent<TemperatureChange>('change-temperature', {
        bubbles: true,
        composed: true,
        detail: {
          id: this.climateEntity.entity_id,
          temperature: e.detail.value,
        },
      });
    }

    if (event) {
      this.dispatchEvent(event);
    }
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sf-radiator': SciFiRadiator;
  }
}
