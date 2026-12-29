/**
 * power-chart.ts — the foot of the plugs card: what it says of the power
 * history, and the bars Chart.js draws of it.
 * Spec: docs/specs/plugs-history-states/spec.md, docs/specs/cards/plugs.md.
 */
import {msg} from '@lit/localize';
import Chart from 'chart.js/auto';
import {type TemplateResult, html, nothing} from 'lit';

import '../../components/buttons/sf-button.js';

import {prefersReducedMotion} from '../../styles/reduced-motion.js';
import type {HistoryStatus, PowerReading} from './power-history.js';

/**
 * FR-4/FR-6/FR-8, B-4: one state per status, mutually exclusive; the
 * `.chart-container` stays in the DOM (FR-2 reads it) and shows only when
 * loaded. `.chart-section` persists across states so it can hold focus (FR-16).
 */
export function renderPowerSection(
  status: HistoryStatus | undefined,
  onRetry: () => void
): TemplateResult {
  return html`
    <div class="chart-bottom chart-section" tabindex="-1">
      ${
        status === 'loading'
          ? html`<div class="history-loading" role="status">${msg('Loading history…')}</div>`
          : nothing
      }
      ${
        status === 'error'
          ? html`<div class="history-error" role="alert">
              <span>${msg('Power history unavailable')}</span>
              <sf-button
                class="history-retry"
                icon="mdi:refresh"
                label="${msg('Retry')}"
                @button-click="${onRetry}"
              ></sf-button>
            </div>`
          : nothing
      }
      <div class="msg-container">${status === 'empty' ? msg('No power data to display') : ''}</div>
      <div class="chart-container" style="display: ${status === 'loaded' ? 'block' : 'none'}"></div>
    </div>
  `;
}

/** The chart on the page, at most one. */
export class PowerChart {
  private _chart: Chart | null = null;
  /** The reading `_chart` draws; a different one means redraw. */
  private _drawn: PowerReading | null = null;

  /** Draws this reading in the container, unless it is the one already drawn. */
  show(container: Element, reading: PowerReading): void {
    if (this._chart && this._drawn === reading) return;
    this.destroy();
    this._chart = drawBars(container, reading);
    this._drawn = reading;
  }

  destroy(): void {
    this._chart?.destroy();
    this._chart = null;
    this._drawn = null;
  }
}

function drawBars(
  container: Element,
  {datasets, labels}: PowerReading
): Chart | null {
  // The canvas of the chart before is used again, so that they never stack up.
  let canvas = container.querySelector('canvas');
  if (!canvas) {
    canvas = document.createElement('canvas');
    container.appendChild(canvas);
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  return new Chart(ctx, {
    type: 'bar',
    data: {labels, datasets},
    options: {
      animation: !prefersReducedMotion() && {
        delay: (context) => {
          if (context.type === 'data' && context.mode === 'default') {
            return context.dataIndex * 10 + context.datasetIndex * 10;
          }
          return 0;
        },
      },
      scales: {
        y: {display: false, suggestedMin: 0},
        x: {
          ticks: {
            align: 'start',
            callback: function (val, index) {
              // `max` is the index of the last bar: below 3, a third of it is no step.
              const step = Math.max(1, Math.floor(this.max / 3));
              return index % step === 0
                ? this.getLabelForValue(val as number)
                : null;
            },
            color: 'rgb(102, 156, 210)',
            font: {size: 10},
          },
        },
      },
      plugins: {
        title: {display: false},
        legend: {display: false},
        tooltip: {
          enabled: true,
          callbacks: {
            title: (items) => `${msg('Power')} (${items[0]?.label ?? ''})`,
            label: (context) => String(context.raw),
          },
        },
      },
    },
  });
}
