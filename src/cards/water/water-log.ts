/**
 * water-log.ts — the runtime log of one accordion of the water card: which rows
 * it shows, and how. Spec: docs/specs/cards/water_history.md.
 */
import {msg} from '@lit/localize';
import {type TemplateResult, html, nothing} from 'lit';

import {getLocale} from '../../locales/localization.js';
import {DOMAIN} from '../../types/domains.js';
import type {HomeAssistantExt} from '../../types/ha.js';
import type {HistoryState, RuntimeLog} from './water-history.js';

export type LogFilter = 'all' | 'alerts';
type LogStatus = 'success' | 'running' | 'warning';

export interface WaterLogView {
  readonly hass: HomeAssistantExt;
  readonly history: HistoryState;
  /** The entities of the accordion: the log shows no other. */
  readonly entityIds: readonly string[];
  readonly filter: LogFilter;
  readonly onFilter: (filter: LogFilter) => void;
}

/** The limit applies after the filter: an old alert is never hidden by recent normal rows. */
const MAX_ROWS = 50;
const ALERT_STATES: readonly string[] = ['unavailable', 'unknown', 'problem'];
const RUNNING_STATES: readonly string[] = ['on', 'active', 'open'];
const BADGES: Readonly<Record<LogStatus, string>> = {
  warning: 'WARN',
  running: 'RUN',
  success: 'OK',
};

function isAlert(log: RuntimeLog, hass: HomeAssistantExt): boolean {
  if (ALERT_STATES.includes(log.state)) return true;
  const deviceClass =
    hass.states[log.entity_id]?.attributes?.device_class || log.device_class;
  const canLeak =
    log.entity_id.startsWith(`${DOMAIN.BINARY_SENSOR}.`) ||
    log.entity_id.startsWith(`${DOMAIN.SENSOR}.`);
  return canLeak && deviceClass === 'moisture' && log.state === 'on';
}

function statusOf(log: RuntimeLog, hass: HomeAssistantExt): LogStatus {
  if (isAlert(log, hass)) return 'warning';
  return RUNNING_STATES.includes(log.state) ? 'running' : 'success';
}

/** The one place the log contract lives: its entities, its filter, its limit, in the order of the history. */
export function visibleLogs({
  hass,
  history,
  entityIds,
  filter,
}: Omit<WaterLogView, 'onFilter'>): readonly RuntimeLog[] {
  const ids = new Set(entityIds);
  return history.logs
    .filter((log) => ids.has(log.entity_id))
    .filter((log) => filter !== 'alerts' || isAlert(log, hass))
    .slice(0, MAX_ROWS);
}

/** `DD/MM HH:MM`, in the local time of the browser. */
export function formatTimestamp(when: string): string {
  const date = new Date(when);
  // An unreadable date does not throw: its getters return NaN.
  if (Number.isNaN(date.getTime())) return '00/00 00:00';
  const dd = String(date.getDate()).padStart(2, '0');
  const mo = String(date.getMonth() + 1).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${dd}/${mo} ${hh}:${mm}`;
}

/** `[ OFFLINE · HH:MM ]`, or `[ OFFLINE ]` with no success yet. */
function offlineLabel(cachedAt: number | null): string {
  if (cachedAt === null) return `[ ${msg('OFFLINE')} ]`;
  const time = new Date(cachedAt).toLocaleTimeString(getLocale(), {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return `[ ${msg('OFFLINE')} · ${time} ]`;
}

export function renderWaterLog(view: WaterLogView): TemplateResult {
  const {history, filter, onFilter} = view;
  return html`
      <div class="log-console ${history.offline ? 'offline' : ''}">
        <div class="log-header">
          <span class="log-title">${msg('RUNTIME LOGS')}</span>
          ${history.offline ? html`<span class="log-offline" role="status">${offlineLabel(history.cachedAt)}</span>` : nothing}
          <div class="log-filters">
            <button class="log-filter-btn ${filter === 'all' ? 'active' : ''}" @click="${() => onFilter('all')}">${msg('All')}</button>
            <button class="log-filter-btn ${filter === 'alerts' ? 'active' : ''}" @click="${() => onFilter('alerts')}">${msg('Alerts')}</button>
          </div>
        </div>
        
        ${renderBody(view)}
      </div>
    `;
}

function renderBody(view: WaterLogView): TemplateResult {
  const {hass, history} = view;
  if (history.loading)
    return html`
          <div class="log-scanner">
            <div class="scanner-bar"></div>
            <span>${msg('SYSTEM SCANNING...')}</span>
          </div>
        `;
  const logs = visibleLogs(view);
  if (logs.length === 0)
    return html`
          <div class="empty-log">${history.offline ? msg('History unavailable') : msg('No events recorded.')}</div>
        `;
  return html`
          <div class="log-timeline">
            ${logs.map((log) => renderEntry(log, statusOf(log, hass)))}
          </div>
        `;
}

function renderEntry(log: RuntimeLog, status: LogStatus): TemplateResult {
  return html`
                <div class="log-entry" data-status="${status}">
                  <div class="log-meta">
                    <span class="log-time">[${formatTimestamp(log.when)}]</span>
                    <span class="log-badge">${BADGES[status]}</span>
                  </div>
                  <div class="log-content">
                    <span class="log-text">${log.name} -> ${log.state.toUpperCase()}</span>
                  </div>
                </div>
              `;
}
