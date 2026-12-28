/**
 * stove-status.ts — what the stove card shows of the stove's status.
 * Spec: docs/specs/cards/stove.md § Vocabulaire de statut.
 */
import {type TemplateResult, html} from 'lit';

import '../../components/sf-icon/sf-icon.js';

// The 14 values of the core `fumis` integration's sensor.*_detailed_stove_status.
// The first seven are also what the HACS integration's binary_sensor wrote.
// The sci:stove-unknow fallback stays for a value a future release would add.
// Spec: docs/specs/cards/stove.md § Contrat d'intégration Fumis (bead ha-sci-fi-nib).
const STATUS_ICONS: Record<string, {icon: string; color: string}> = {
  off: {icon: 'sci:stove-off', color: 'off'},
  pre_heating: {icon: 'sci:stove-heat', color: 'amber'},
  ignition: {icon: 'sci:stove-heat', color: 'amber'},
  pre_combustion: {icon: 'sci:stove-heat', color: 'red'},
  combustion: {icon: 'sci:stove-heat', color: 'red'},
  eco: {icon: 'sci:stove-eco', color: 'green'},
  cooling: {icon: 'sci:stove-cool', color: 'blue'},
  // core only — cold start, hybrid and wood phases
  cold_start: {icon: 'sci:stove-heat', color: 'amber'},
  cold_start_off: {icon: 'sci:stove-off', color: 'off'},
  hybrid_init: {icon: 'sci:stove-heat', color: 'amber'},
  hybrid_start: {icon: 'sci:stove-heat', color: 'red'},
  wood_start: {icon: 'sci:stove-heat', color: 'amber'},
  wood_combustion: {icon: 'sci:stove-heat', color: 'red'},
  wood_burning_off: {icon: 'sci:stove-cool', color: 'blue'},
};

const STATUS_LABELS: Record<string, string> = {
  off: 'off',
  pre_heating: 'pre-heating',
  ignition: 'ignition',
  combustion: 'combustion',
  pre_combustion: 'pre-combustion',
  eco: 'eco',
  cooling: 'cooling',
  cold_start: 'cold start',
  cold_start_off: 'cold start off',
  hybrid_init: 'hybrid init',
  hybrid_start: 'hybrid start',
  wood_start: 'wood start',
  wood_combustion: 'wood combustion',
  wood_burning_off: 'wood burning off',
  unknown: 'unknown',
};

/** The status row: icon, colour and label chosen together; a status not in the tables keeps its own words. */
export function renderStatus(
  text: string,
  status: string | undefined
): TemplateResult {
  const resolved = status ?? 'N/A';
  const meta = STATUS_ICONS[resolved] ?? {
    icon: 'sci:stove-unknow',
    color: 'off',
  };
  const label = STATUS_LABELS[resolved] ?? resolved.replaceAll('_', ' ');
  return html`
    <div class="status ${meta.color}">
      <sf-icon icon="${meta.icon}"></sf-icon>
      <div class="label">${text}:</div>
      <div class="stove-status">${label}</div>
    </div>
  `;
}
