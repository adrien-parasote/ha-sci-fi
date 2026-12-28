// @vitest-environment happy-dom
/** What the weather card repaints, and what its chart decodes. */
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import '../../../src/cards/weather/sci-fi-weather.js';

import {makeMockEntity, makeMockHass} from '../../fixtures/mock-hass.js';

const charts: any[] = [];
vi.mock('chart.js', () => {
  class Part {}
  return {
    Chart: class {
      static register() {}
      data: any;
      options: any;
      update = vi.fn();
      destroy = vi.fn();
      constructor(
        readonly canvas: any,
        config: any
      ) {
        this.data = config.data;
        this.options = config.options;
        charts.push(this);
      }
    },
    LineController: Part,
    BarController: Part,
    LineElement: Part,
    BarElement: Part,
    PointElement: Part,
    LinearScale: Part,
    CategoryScale: Part,
    Filler: Part,
    Tooltip: Part,
  };
});

let el: any;
const settle = async () => {
  await vi.advanceTimersByTimeAsync(0);
  await el.updateComplete;
};

describe('weather card', () => {
  beforeEach(async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 27, 14, 32, 5));
    charts.length = 0;
    el = document.createElement('sci-fi-weather');
    el.setConfig({
      type: 'custom:sci-fi-weather',
      weather_entity: 'weather.home',
    });
    el.hass = makeMockHass({
      states: {
        'weather.home': makeMockEntity({
          entity_id: 'weather.home',
          state: 'sunny',
        }),
      },
    });
    document.body.appendChild(el);
    await settle();
  });

  afterEach(() => {
    el.remove();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('repaints when the minute changes, not at every reading of the clock', async () => {
    const render = vi.spyOn(el, 'renderCard');
    await vi.advanceTimersByTimeAsync(50000);
    await el.updateComplete;
    expect(render).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(10000);
    await el.updateComplete;
    expect(render).toHaveBeenCalledTimes(1);
    expect(el.shadowRoot.querySelector('.hour').textContent).toBe('14:33');
  });

  it('draws its chart again and sets its clock when it comes back', async () => {
    el.remove();
    expect(charts[0].destroy).toHaveBeenCalledTimes(1);
    vi.setSystemTime(new Date(2026, 11, 27, 16, 0, 0));
    document.body.appendChild(el);
    await settle();
    expect(charts).toHaveLength(2);
    expect(el.shadowRoot.querySelector('.hour').textContent).toBe('16:00');
  });

  const withState = (entity_id: string, state: string) => {
    el.hass = {
      ...el.hass,
      states: {
        ...el.hass.states,
        [entity_id]: makeMockEntity({entity_id, state}),
      },
    };
  };

  it.each(['before', 'after'])(
    'draws no chart for an update given just %s its removal',
    async (when) => {
      if (when === 'before') withState('weather.home', 'rainy');
      el.remove();
      if (when === 'after') withState('weather.home', 'rainy');
      await settle();
      expect(charts).toHaveLength(1);
      expect(charts[0].destroy).toHaveBeenCalledTimes(1);
    }
  );

  it.each([
    'cloud_cover',
    'daily_precipitation',
    'rain_chance',
    'freeze_chance',
    'snow_chance',
  ])('shows a new %s at once', async (suffix) => {
    withState(`sensor.home_${suffix}`, '73');
    await el.updateComplete;
    const values = [
      ...el.shadowRoot.querySelectorAll('.sensor .label:last-child'),
    ].map((v) => v.textContent);
    expect(values).toHaveLength(5);
    expect(values.filter((v) => v === '73')).toHaveLength(1);
  });

  it('does not animate its chart', () => {
    expect(charts[0].options.animation).toBe(false);
  });

  describe('icons of the chart', () => {
    let images: any[];

    /** A chart as the plugin reads it; `draw` runs the plugin again, as Chart.js does. */
    const chartWith = (weather: string[]) => {
      const plugin = el._getChartPlugins();
      const chart: any = {
        ctx: {save: vi.fn(), restore: vi.fn(), drawImage: vi.fn()},
        data: {datasets: [{weather}]},
        chartArea: {top: 30},
        getDatasetMeta: () => ({data: weather.map((_, i) => ({x: i * 100}))}),
        draw: vi.fn(() => plugin.afterDatasetsDraw(chart)),
      };
      return chart;
    };
    const decode = async (outcome: 'onload' | 'onerror') => {
      images.forEach((i) => i[outcome]());
      await settle();
    };

    beforeEach(() => {
      images = [];
      vi.stubGlobal(
        'Image',
        class {
          onload = null;
          onerror = null;
          src = '';
          constructor() {
            images.push(this);
          }
        }
      );
    });

    it('decodes each icon once, whatever the frames, the hours and the charts', async () => {
      const chart = chartWith(['sunny-day', 'rainy-day', 'sunny-day']);
      chart.draw();
      chart.draw();
      expect(images).toHaveLength(2);
      expect(images[0].src).toContain('data:image/svg+xml');
      expect(chart.ctx.drawImage).not.toHaveBeenCalled();
      await decode('onload');
      chart.ctx.drawImage.mockClear();
      chart.draw();
      expect(chart.ctx.drawImage.mock.calls).toEqual([
        [images[0], -10, 5, 20, 20],
        [images[1], 90, 5, 20, 20],
        [images[0], 190, 5, 20, 20],
      ]);
      const other = chartWith(['rainy-day']);
      other.draw();
      expect(other.ctx.drawImage).toHaveBeenCalledTimes(1);
      expect(images).toHaveLength(2);
    });

    it('draws the chart again by itself once its icons are ready', async () => {
      const chart = chartWith(['snowy-day']);
      el._getChartPlugins().afterDatasetsDraw(chart);
      await decode('onload');
      expect(chart.draw).toHaveBeenCalledTimes(1);
      expect(chart.ctx.drawImage).toHaveBeenCalledTimes(1);
    });

    it('leaves out an icon that cannot be decoded, without trying again', async () => {
      const chart = chartWith(['fog-day']);
      chart.draw();
      await decode('onerror');
      expect(chart.draw).toHaveBeenCalledTimes(2);
      expect(chart.ctx.drawImage).not.toHaveBeenCalled();
      expect(images).toHaveLength(1);
    });

    it('draws the cloud of the day for a condition that has no icon', async () => {
      chartWith(['no-such-condition']).draw();
      chartWith(['cloudy-day']).draw();
      expect(images).toHaveLength(2);
      expect(images[0].src.length).toBeGreaterThan(100);
      expect(images[0].src).toBe(images[1].src);
    });

    it('does not draw a chart destroyed meanwhile', async () => {
      const chart = chartWith(['hail-day']);
      el._getChartPlugins().afterDatasetsDraw(chart);
      chart.ctx = null;
      await decode('onload');
      expect(chart.draw).not.toHaveBeenCalled();
    });

    it('draws one icon out of two from ten hours on', async () => {
      const chart = chartWith(Array(10).fill('windy-day'));
      chart.draw();
      await decode('onload');
      expect(chart.ctx.drawImage.mock.calls.map((c: number[]) => c[1])).toEqual(
        [-10, 190, 390, 590, 790]
      );
    });
  });
});
