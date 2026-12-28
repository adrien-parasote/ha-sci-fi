/**
 * <sci-fi-weather> — v1.0.0
 * Weather card with current conditions + hourly/daily forecast chart (Chart.js bundled).
 * Restored UI from legacy main branch.
 */
import {msg} from '@lit/localize';
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  type ChartDataset,
  type Element as ChartElement,
  Filler,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
} from 'chart.js';
import {
  type PropertyValues,
  type TemplateResult,
  html,
  nothing,
  render,
} from 'lit';
import {customElement, query, state} from 'lit/decorators.js';

import WEATHER_ICON_SET from '../../components/sf-icon/data/sf-weather-icons.js';
import {
  isWeatherIcon,
  weatherIcon,
} from '../../components/sf-icon/weather-icon.js';
import {sciFiCommonStyles} from '../../styles/common.js';
import {DOMAIN} from '../../types/domains.js';
import {ENTITY_ID} from '../../types/entity-ids.js';
import type {HassEntity} from '../../types/ha.js';
import {SciFiBaseCard} from '../../utils/base-card.js';
import type {SciFiWeatherConfig} from './config.js';
import {weatherStyles} from './styles.js';

Chart.register(
  LineController,
  BarController,
  LineElement,
  BarElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Filler,
  Tooltip
);

const TAG = 'sci-fi-weather';

const CHART_BG_COLOR = 'rgba(105, 211, 251, 0.5)';
const CHART_BORDER_COLOR = 'rgb(102, 156, 210)';

/** One hour or one day of a forecast, as Home Assistant sends it. */
interface Forecast {
  readonly datetime: string;
  readonly condition: string;
  readonly temperature: number;
  readonly templow?: number;
  readonly precipitation?: number;
  readonly wind_speed?: number;
}

type ForecastDataset = ChartDataset<'line' | 'bar', number[]> & {
  type: 'line' | 'bar';
  weather: string[];
};

/** The forecast figures the chart can draw. */
type ChartKind = 'temperature' | 'precipitation' | 'wind_speed';

interface ChartKindSettings {
  readonly dropdown: {readonly label: string; readonly icon: string};
  readonly chartTitle: {readonly label: string; readonly icon: string};
  /** The attribute of the weather entity, then the key of the unit system of the house. */
  readonly unit: {readonly attribute: string; readonly system: string};
  readonly chartDataKind: 'line' | 'bar';
  readonly chartDatafill: boolean;
  readonly chartOptionsScales: {
    y: {suggestedMin: number | undefined; suggestedMax: number};
  };
}

const SENSORS_MAP: Record<ChartKind, ChartKindSettings> = {
  temperature: {
    dropdown: {label: 'temp', icon: 'thermometer-glass'},
    chartTitle: {label: 'forecasted_temp', icon: 'thermometer'},
    unit: {attribute: 'temperature_unit', system: 'temperature'},
    chartDataKind: 'line',
    chartDatafill: true,
    chartOptionsScales: {y: {suggestedMin: undefined, suggestedMax: 30}},
  },
  precipitation: {
    dropdown: {label: 'precipitation', icon: 'raindrop-measure'},
    chartTitle: {label: 'forecasted_precipitation', icon: 'raindrops'},
    unit: {
      attribute: 'precipitation_unit',
      system: 'accumulated_precipitation',
    },
    chartDataKind: 'bar',
    chartDatafill: true,
    chartOptionsScales: {y: {suggestedMin: 0, suggestedMax: 10}},
  },
  wind_speed: {
    dropdown: {label: 'wind_speed', icon: 'windy-day'},
    chartTitle: {label: 'forecasted_wind_speed', icon: 'windsock'},
    unit: {attribute: 'wind_speed_unit', system: 'wind_speed'},
    chartDataKind: 'line',
    chartDatafill: false,
    chartOptionsScales: {y: {suggestedMin: 0, suggestedMax: 90}},
  },
};

const DEFAULT_CHART_KIND: ChartKind = 'temperature';

const FORECAST_RETRY_MS = 5000;

/** The figures of the day, each read from the sensor named after the weather entity. */
const TODAY_SENSORS = [
  'cloud_cover',
  'daily_precipitation',
  'rain_chance',
  'freeze_chance',
  'snow_chance',
] as const;

function todaySensorId(
  weatherEntityId: string,
  suffix: (typeof TODAY_SENSORS)[number]
): string {
  return `${DOMAIN.SENSOR}.${weatherEntityId.split('.')[1]}_${suffix}`;
}

/** Shown for a figure Home Assistant does not have. */
const NO_VALUE = '—';

function withUnit(value: unknown, unit: unknown): string {
  if (value === undefined || value === null || value === '') return NO_VALUE;
  return `${String(value)}${String(unit ?? '')}`;
}

/** The icons decoded for the canvas, by name, null when one cannot be: a chart draws them at every frame. */
const chartIcons = new Map<string, HTMLImageElement | null>();
const decodingIcons = new Map<string, Promise<void>>();

function decodeChartIcon(name: string): Promise<void> {
  const known = decodingIcons.get(name);
  if (known) return known;
  const icons = WEATHER_ICON_SET as Record<string, TemplateResult | undefined>;
  const svg = document.createElement('div');
  render(icons[name] ?? icons['cloudy-day'], svg);
  const decoding = new Promise<void>((resolve) => {
    const image = new Image();
    image.onload = () => {
      chartIcons.set(name, image);
      resolve();
    };
    image.onerror = () => {
      chartIcons.set(name, null);
      resolve();
    };
    image.src =
      'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.innerHTML);
  });
  decodingIcons.set(name, decoding);
  return decoding;
}

/**
 * The runtime keys of SENSORS_MAP are the HA forecast attribute names, so the
 * wind series is `wind_speed`. The YAML contract spells it `wind` (config.ts,
 * and what the visual editor has always written), while weather.md documents
 * `wind_speed`. Both spellings exist in saved dashboards, so both are read.
 */
const CHART_KIND_ALIASES: Record<string, string> = {
  wind: 'wind_speed',
};

/**
 * A kind no series answers would make SENSORS_MAP[kind] undefined and throw
 * through render, which the error boundary turns into the error card — the whole
 * card lost to one unknown field value. Fall back to the default instead.
 */
function normalizeChartKind(kind: string | undefined): ChartKind {
  if (!kind) return DEFAULT_CHART_KIND;
  // hasOwnProperty, not `in` and not a bare index: both walk the prototype
  // chain, so `chart_first_kind_to_render: 'toString'` would pass the guard and
  // hand back a function — the very error card this normalizer exists to avoid.
  const own = (map: object, k: string) =>
    Object.prototype.hasOwnProperty.call(map, k);
  const alias = own(CHART_KIND_ALIASES, kind)
    ? CHART_KIND_ALIASES[kind]
    : undefined;
  const key = alias ?? kind;
  return own(SENSORS_MAP, key) ? (key as ChartKind) : DEFAULT_CHART_KIND;
}

@customElement(TAG)
export class SciFiWeatherCard extends SciFiBaseCard {
  static override styles = [sciFiCommonStyles, weatherStyles];

  @query('#weather-chart') private _chartCanvas?: HTMLCanvasElement;
  private _chart?: Chart;

  @state() private _hourlyForecast: Forecast[] = [];
  @state() private _dailyForecast: Forecast[] = [];
  @state() private _date: Date = new Date();
  @state() private _day_selected: number = 0;
  @state() private _chartDataKind: ChartKind = DEFAULT_CHART_KIND;

  /** What releases the current subscriptions and their pending retries. */
  private _unsubscribers: Array<() => void | Promise<void>> = [];
  /** Changes when the subscriptions are released: an answer to a former one is stale. */
  private _subscriptionId = 0;
  private _subscribedEntity?: string;
  /** Whose forecasts are held: they outlive the subscription while the card is off the page. */
  private _forecastEntity?: string;
  private _clockInterval?: number;

  declare config: SciFiWeatherConfig;

  override connectedCallback(): void {
    super.connectedCallback();
    this._date = new Date();
    this._clockInterval = window.setInterval(() => this._tick(), 10000);
    if (this.hass && this.config) {
      this._chartDataKind = normalizeChartKind(
        this.config.chart_first_kind_to_render
      );
      this._subscribeForecasts();
    }
  }

  /** The clock shows minutes: the card repaints when the minute changes, not at every tick. */
  private _tick(): void {
    const now = new Date();
    if (
      Math.floor(now.getTime() / 60000) !==
      Math.floor(this._date.getTime() / 60000)
    )
      this._date = now;
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._unsubscribeForecasts();
    if (this._clockInterval) {
      window.clearInterval(this._clockInterval);
    }
    if (this._chart) {
      this._chart.destroy();
      this._chart = undefined;
    }
  }

  /** Configured ids only: `sun.sun` is infrastructure, never "missing". */
  protected override getConfiguredEntities(): string[] {
    return [this.config?.weather_entity, this.config?.alert?.entity_id].filter(
      (id): id is string => !!id
    );
  }

  protected override getRelevantEntities(): string[] {
    const entities = new Set<string>();
    entities.add(ENTITY_ID.SUN);

    if (this.config?.weather_entity) {
      entities.add(this.config.weather_entity);
      for (const suffix of TODAY_SENSORS)
        entities.add(todaySensorId(this.config.weather_entity, suffix));
    }
    if (this.config?.alert?.entity_id) {
      entities.add(this.config.alert.entity_id);
    }

    return Array.from(entities);
  }

  override willUpdate(changedProps: PropertyValues): void {
    super.willUpdate(changedProps);
    if (changedProps.has('config') || !this._subscribedEntity) {
      this._subscribeForecasts();
    }
  }

  override updated(changedProps: PropertyValues): void {
    super.updated(changedProps);
    // Off the page nothing would destroy a chart; the card draws it when it comes back.
    if (!this.isConnected) return;

    // The canvas is re-created when the card goes banner -> card: a chart bound to
    // the removed one must not be updated in place.
    if (
      this._chart &&
      this._chartCanvas &&
      this._chart.canvas !== this._chartCanvas
    ) {
      this._chart.destroy();
      this._chart = undefined;
    }

    const shouldRenderChart =
      !this._chart ||
      changedProps.has('_hourlyForecast') ||
      changedProps.has('_dailyForecast') ||
      changedProps.has('_chartDataKind') ||
      changedProps.has('_day_selected');

    if (shouldRenderChart && this._chartCanvas) {
      this._renderChart();
    }
  }

  /** Follows the forecasts of the configured entity, while the card is on the page. */
  private _subscribeForecasts(): void {
    const entityId = this.config?.weather_entity;
    if (!this.isConnected || !this.hass || this._subscribedEntity === entityId)
      return;
    this._unsubscribeForecasts();
    if (this._forecastEntity !== entityId) {
      this._hourlyForecast = [];
      this._dailyForecast = [];
      this._forecastEntity = entityId;
    }
    if (!entityId) return;
    this._subscribedEntity = entityId;
    void this._subscribeForecast(
      'hourly',
      entityId,
      this._subscriptionId,
      true
    );
    void this._subscribeForecast('daily', entityId, this._subscriptionId, true);
  }

  /** One forecast. What reaches it after `_unsubscribeForecasts()` is released or ignored. */
  private async _subscribeForecast(
    type: 'hourly' | 'daily',
    entityId: string,
    subscriptionId: number,
    retry: boolean
  ): Promise<void> {
    const isCurrent = (): boolean => subscriptionId === this._subscriptionId;
    const show = (forecast: unknown): void => {
      if (!isCurrent()) return;
      this[`_${type}Forecast`] = Array.isArray(forecast)
        ? (forecast as Forecast[])
        : [];
    };
    try {
      const unsubscribe = await this.hass.connection.subscribeMessage?.<{
        forecast?: unknown;
      }>((message) => show(message.forecast), {
        type: 'weather/subscribe_forecast',
        forecast_type: type,
        entity_id: entityId,
      });
      if (isCurrent()) this._unsubscribers.push(() => unsubscribe?.());
      else void unsubscribe?.();
    } catch (err) {
      if (!isCurrent()) return;
      console.warn(
        `[sci-fi-weather] ${type} forecast of ${entityId} unavailable:`,
        err
      );
      show(this.hass.states[entityId]?.attributes['forecast']);
      if (!retry) return;
      const timer = window.setTimeout(
        () =>
          void this._subscribeForecast(type, entityId, subscriptionId, false),
        FORECAST_RETRY_MS
      );
      this._unsubscribers.push(() => window.clearTimeout(timer));
    }
  }

  private _unsubscribeForecasts(): void {
    this._subscriptionId++;
    for (const unsubscribe of this._unsubscribers) void unsubscribe();
    this._unsubscribers = [];
    this._subscribedEntity = undefined;
  }

  // MARK: Data Helpers

  private _getlabels(key: string): string {
    const labels: Record<string, string> = {
      clear: msg('Clear sky'),
      'clear-night': msg('Clear night'),
      cloudy: msg('Cloudy'),
      exceptional: msg('Exceptional'),
      fog: msg('Fog'),
      hail: msg('Risk of hail'),
      lightning: msg('Thunderstorms'),
      'lightning-rainy': msg('Lightning rainy'),
      partlycloudy: msg('Sunshine'),
      pouring: msg('Heavy rain'),
      rainy: msg('Rain'),
      snowy: msg('Snow'),
      'snowy-rainy': msg('Freezing rain'),
      sunny: msg('Sunny'),
      windy: msg('Windy'),
      'windy-variant': msg('Variable winds'),
      temp: msg('Temperature'),
      forecasted_temp: msg('Forecasted temperatures'),
      precipitation: msg('Precipitation'),
      forecasted_precipitation: msg('Forecasted precipitation'),
      wind_speed: msg('Wind speeds'),
      forecasted_wind_speed: msg('Forecasted wind speeds'),
      cloud: msg('Cloud'),
      frozen: msg('Frozen'),
    };
    return labels[key] ?? key;
  }

  private _isDay(): boolean {
    if (!this.hass) return true;
    const sun = this.hass.states[ENTITY_ID.SUN];
    if (!sun) return true;
    return sun.state !== 'below_horizon';
  }

  private _getWeatherIcon(
    condition: string,
    day: boolean
  ): TemplateResult | typeof nothing {
    return weatherIcon(`${condition}-${day ? 'day' : 'night'}`, 'cloudy-day');
  }

  private _getIconForHourly(hourlyItem: Forecast): string {
    const dt = new Date(hourlyItem.datetime);
    const sun = this.hass?.states[ENTITY_ID.SUN];
    let state = 'day';

    if (sun) {
      // Basic approximation: 6 AM to 8 PM is day
      const h = dt.getHours();
      if (h < 6 || h > 20) state = 'night';
    }
    return `${hourlyItem.condition}-${state}`;
  }

  private _isSameDay(d1: Date, d2: Date): boolean {
    return (
      d1.getFullYear() === d2.getFullYear() &&
      d1.getMonth() === d2.getMonth() &&
      d1.getDate() === d2.getDate()
    );
  }

  private _getDailyForecasts(): Forecast[] {
    const limit = this.config.weather_daily_forecast_limit ?? 5;
    return this._dailyForecast.slice(0, limit);
  }

  private _getHourlyForSelectedDay(): Forecast[] {
    const daily = this._getDailyForecasts();
    if (daily.length === 0) return [];

    const selectedDate = new Date(
      daily[this._day_selected]?.datetime as string
    );
    if (isNaN(selectedDate.getTime())) return [];

    return this._hourlyForecast.filter((hour) => {
      const hd = new Date(hour.datetime);
      return this._isSameDay(hd, selectedDate);
    });
  }

  // MARK: Render Helpers

  private _renderHeader(weatherEntity: HassEntity) {
    const timeOptions: Intl.DateTimeFormatOptions = {timeStyle: 'short'};
    const dateOptions: Intl.DateTimeFormatOptions = {
      weekday: 'short',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    };
    const time = new Intl.DateTimeFormat(
      this.hass?.locale?.language || navigator.language,
      timeOptions
    ).format(this._date);
    const date = new Intl.DateTimeFormat(
      this.hass?.locale?.language || navigator.language,
      dateOptions
    ).format(this._date);

    const sunEntity = this.hass?.states[ENTITY_ID.SUN];
    const isDay = sunEntity ? sunEntity.state !== 'below_horizon' : true;
    const condition = weatherEntity.state;
    const temp = weatherEntity.attributes.temperature;

    return html`
      <div class="weather-icon">
        ${this._getWeatherIcon(condition, isDay)}
      </div>
      <div class="weather-clock">
        <div class="state">
          ${this._getlabels(condition)}, ${withUnit(temp, weatherEntity.attributes.temperature_unit ?? '°C')}
        </div>
        <div class="hour">${time}</div>
        <div class="date">${date}</div>
      </div>
    `;
  }

  private _renderAlerts() {
    if (!this.hass || !this.config.alert?.entity_id) return html``;
    const alertCfg = this.config.alert;
    const alertEntity = this.hass.states[alertCfg.entity_id];
    if (!alertEntity || alertEntity.state === alertCfg.state_green)
      return html``;

    const alertLevels: Record<string, string> = {
      [alertCfg.state_yellow ?? '']: 'yellow',
      [alertCfg.state_orange ?? '']: 'orange',
      [alertCfg.state_red ?? '']: 'red',
    };

    const activeAlerts = Object.keys(alertEntity.attributes)
      .filter((key) => alertLevels[alertEntity.attributes[key] as string])
      .map((key) => {
        const levelClass = alertLevels[alertEntity.attributes[key] as string];
        return html`
          <div class="alert ${levelClass}">
            <sf-icon icon="mdi:alert"></sf-icon>
            <div>${key}</div>
          </div>
        `;
      });

    return activeAlerts.length > 0 ? html`${activeAlerts}` : html``;
  }

  private _renderTodaySummary(weatherEntity: HassEntity) {
    // Look up extra sensors
    const getSensorVal = (suffix: (typeof TODAY_SENSORS)[number]) => {
      const s =
        this.hass?.states[todaySensorId(weatherEntity.entity_id, suffix)];
      if (!s || s.state === 'unavailable' || s.state === 'unknown')
        return NO_VALUE;
      return withUnit(s.state, s.attributes.unit_of_measurement);
    };

    const cloud = getSensorVal('cloud_cover');
    const precip = getSensorVal('daily_precipitation');
    const rain = getSensorVal('rain_chance');
    const freeze = getSensorVal('freeze_chance');
    const snow = getSensorVal('snow_chance');

    const renderSensor = (name: string, value: string) => html`
      <div class="sensor">
        <div class="label">${this._getlabels(name)}</div>
        <div class="label">${value}</div>
      </div>
    `;

    return html`
      ${renderSensor('cloud', cloud)}
      ${renderSensor('precipitation', precip)}
      ${renderSensor('rainy', rain)}
      ${renderSensor('frozen', freeze)}
      ${renderSensor('snowy', snow)}
    `;
  }

  private _toggleDropdown(e: Event) {
    e.preventDefault();
    e.stopPropagation();
    const content = this.shadowRoot?.querySelector('.dropdown-content');
    content?.classList.toggle('show');
  }

  private _selectChartDataKind(e: Event, key: ChartKind) {
    this._chartDataKind = key;
    this._toggleDropdown(e);
    if (this._chart) {
      const {datasets} = this._getChartData();
      this._chart.data.datasets = datasets;
      this._chart.options.scales =
        SENSORS_MAP[this._chartDataKind].chartOptionsScales;
      this._chart.update();
    }
    this.requestUpdate();
  }

  private _renderIcon(iconName: string) {
    if (isWeatherIcon(iconName)) return weatherIcon(iconName);
    return html`<sf-icon .icon=${'mdi:' + iconName}></sf-icon>`;
  }

  private _renderChartSection(weatherEntity: HassEntity) {
    const config = SENSORS_MAP[this._chartDataKind];
    const unit = (weatherEntity.attributes[config.unit.attribute] ??
      this.hass?.config?.unit_system?.[config.unit.system]) as
      string | undefined;

    return html`
      <div class="chart-header">
        <div class="title">
          <div class="title-icon">
             ${this._renderIcon(config.chartTitle.icon)}
          </div>
          <div class="label">
            ${this._getlabels(config.chartTitle.label)}${unit ? ` (${unit})` : nothing}
          </div>
        </div>
        
        <div class="dropdown">
          <button @click=${(e: Event) => this._toggleDropdown(e)} class="dropdow-button">
            <div class="btn-icon">
              ${this._renderIcon(config.dropdown.icon)}
            </div>
            <sf-icon icon="mdi:chevron-down"></sf-icon>
          </button>
          
          <div class="dropdown-content">
            ${(Object.keys(SENSORS_MAP) as ChartKind[]).map(
              (key) => html`
              <div class="dropdown-item" @click=${(e: Event) => this._selectChartDataKind(e, key)}>
                ${this._renderIcon(SENSORS_MAP[key].dropdown.icon)}
                <div class="dropdown-item-label">${this._getlabels(SENSORS_MAP[key].dropdown.label)}</div>
              </div>
            `
            )}
          </div>
        </div>
      </div>
      <div class="canvas-wrapper">
        <canvas id="weather-chart"></canvas>
      </div>
    `;
  }

  private _selectDay(idx: number) {
    if (idx !== this._day_selected) {
      this._day_selected = idx;
      if (this._chart) {
        const {labels, datasets} = this._getChartData();
        this._chart.data.labels = labels;
        this._chart.data.datasets = datasets;
        this._chart.update();
      }
      this.requestUpdate();
    }
  }

  private _renderDays(weatherEntity: HassEntity) {
    const daily = this._getDailyForecasts();
    if (daily.length === 0) return html``;
    const tempUnit = weatherEntity.attributes.temperature_unit ?? '°C';

    const getDayName = (dtStr: string) => {
      const dt = new Date(dtStr);
      return new Intl.DateTimeFormat(
        this.hass?.locale?.language || navigator.language,
        {weekday: 'short'}
      ).format(dt);
    };

    return html`
      <div class="content">
        ${daily.map(
          (d, idx) => html`
          <div class="weather ${this._day_selected === idx ? 'selected' : ''}" @click="${() => this._selectDay(idx)}">
            <div class="label">${getDayName(d.datetime)}</div>
            <div class="state">${this._getWeatherIcon(d.condition, true)}</div>
            <div class="temp">${withUnit(d.templow, tempUnit)}</div>
            <div class="temp ${d.temperature > 20 ? 'high' : 'low'}">${withUnit(d.temperature, tempUnit)}</div>
          </div>
        `
        )}
      </div>
    `;
  }

  protected override renderCard(): TemplateResult {
    if (!this.hass || !this.config?.weather_entity) return html``;
    const weatherEntity = this.hass.states[this.config.weather_entity];
    if (!weatherEntity)
      return html`<ha-card><div class="container">${msg('Weather entity not found')}</div></ha-card>`;

    return html`
      <ha-card>
        ${this.config.header_message ? html`<div class="sf-header">${this.config.header_message}</div>` : html``}
        <div class="container">
          <div class="header">${this._renderHeader(weatherEntity)}</div>
          <div class="alerts">${this._renderAlerts()}</div>
          <div class="today-summary">${this._renderTodaySummary(weatherEntity)}</div>
          <div class="chart-container">${this._renderChartSection(weatherEntity)}</div>
          <div class="days-forecast">${this._renderDays(weatherEntity)}</div>
        </div>
      </ha-card>
    `;
  }

  // MARK: Chart Logic

  private _getChartData(): {labels: string[]; datasets: ForecastDataset[]} {
    const config = SENSORS_MAP[this._chartDataKind];
    const hourly = this._getHourlyForSelectedDay();

    const labels = hourly.map((h) => {
      return new Intl.DateTimeFormat(
        this.hass?.locale?.language || navigator.language,
        {hour: '2-digit'}
      ).format(new Date(h.datetime));
    });

    const dataPoints = hourly.map((h) => {
      if (this._chartDataKind === 'temperature') return h.temperature;
      if (this._chartDataKind === 'precipitation') return h.precipitation;
      if (this._chartDataKind === 'wind_speed') return h.wind_speed;
      return 0;
    }) as number[]; // Chart.js leaves a gap where a figure is missing

    const icons = hourly.map((h) => this._getIconForHourly(h));

    const dataset = {
      data: dataPoints,
      weather: icons,
      fill: config.chartDatafill,
      backgroundColor: CHART_BG_COLOR,
      borderColor: CHART_BORDER_COLOR,
      tension: 0.1,
      type: config.chartDataKind,
      borderWidth: config.chartDataKind === 'bar' ? 2 : 3,
      borderRadius: config.chartDataKind === 'bar' ? 5 : 0,
    };

    return {labels, datasets: [dataset]};
  }

  private _getChartPlugins() {
    return {
      id: 'weatherIcon',
      afterDatasetsDraw: (chart: Chart) => {
        const {
          ctx,
          data,
          chartArea: {top},
        } = chart;
        const names = (data.datasets[0] as ForecastDataset).weather ?? [];
        // From ten hours on, one icon out of two: they would overlap.
        const step = names.length < 10 ? 1 : 2;
        const missing = new Set<string>();
        ctx.save();
        names.forEach((name, idx) => {
          if (idx % step !== 0) return;
          const image = chartIcons.get(name);
          if (image)
            ctx.drawImage(
              image,
              (chart.getDatasetMeta(0).data[idx] as ChartElement).x - 10,
              top - 25,
              20,
              20
            );
          else if (image === undefined) missing.add(name);
        });
        ctx.restore();
        if (missing.size === 0) return;
        void Promise.all([...missing].map(decodeChartIcon)).then(() => {
          // A destroyed chart has no context left.
          if (chart.ctx) chart.draw();
        });
      },
    };
  }

  private _renderChart(): void {
    if (!this._chartCanvas) return;

    if (!this._chart) {
      const {labels, datasets} = this._getChartData();

      try {
        this._chart = new Chart(this._chartCanvas, {
          data: {labels, datasets},
          options: {
            animation: false,
            responsive: true,
            maintainAspectRatio: false,
            scales: SENSORS_MAP[this._chartDataKind].chartOptionsScales,
            plugins: {
              legend: {display: false},
              tooltip: {enabled: false},
            },
            layout: {
              padding: {top: 30}, // Space for icons
            },
          },
          plugins: [this._getChartPlugins()],
        });
      } catch (err) {
        console.warn('Chart.js failed to init', err);
      }
    } else {
      const {labels, datasets} = this._getChartData();
      this._chart.data.labels = labels;
      this._chart.data.datasets = datasets;
      this._chart.options.scales =
        SENSORS_MAP[this._chartDataKind].chartOptionsScales;
      this._chart.update();
    }
  }

  override getCardSize(): number {
    return this.config ? 13 : 3;
  }

  static getConfigElement(): HTMLElement {
    return document.createElement(`${TAG}-editor`);
  }

  static getStubConfig(): SciFiWeatherConfig {
    return {type: `custom:${TAG}`, weather_entity: ENTITY_ID.STUB_WEATHER};
  }
}

declare global {
  interface HTMLElementTagNameMap {
    [TAG]: SciFiWeatherCard;
  }
}
