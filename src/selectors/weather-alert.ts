/**
 * Domain selectors — weather alert
 * What a weather alert entity says, read the same way by every card that shows it.
 * Pure functions. No mutation.
 *
 * The state of the entity is its highest level (e.g. "Jaune"). Each phenomenon is
 * an attribute: its name is the key (e.g. "canicule"), its level the value.
 */
import type {HassEntity} from '../types/ha.js';

/** The levels that are worth showing. */
export type ActiveAlertLevel = 'yellow' | 'orange' | 'red';
export type AlertLevel = 'green' | ActiveAlertLevel;

/** What the entity says for each level, as the user configured it. */
export interface AlertStates {
  readonly state_green?: string;
  readonly state_yellow?: string;
  readonly state_orange?: string;
  readonly state_red?: string;
}

export interface AlertItem {
  readonly label: string;
  readonly level: ActiveAlertLevel;
}

export interface WeatherAlert {
  readonly level: ActiveAlertLevel;
  /** The phenomena above green; the state of the entity when it names none. */
  readonly items: readonly AlertItem[];
}

const normalize = (value: unknown): string =>
  String(value).toLowerCase().trim();

/** The level a text stands for, case and outer spaces aside; green when it stands for none. */
function levelOf(value: unknown, states: AlertStates): AlertLevel {
  const read = normalize(value);
  if (read === normalize(states.state_green || 'vert')) return 'green';
  if (read === normalize(states.state_yellow || 'jaune')) return 'yellow';
  if (read === normalize(states.state_orange || 'orange')) return 'orange';
  if (read === normalize(states.state_red || 'rouge')) return 'red';
  return 'green';
}

/** The alert in progress, or `undefined` when there is none to show. */
export function readWeatherAlert(
  entity: HassEntity | undefined,
  states: AlertStates
): WeatherAlert | undefined {
  if (!entity) return undefined;
  const level = levelOf(entity.state, states);
  if (level === 'green') return undefined;
  const phenomena = Object.entries(entity.attributes).flatMap(
    ([label, value]): AlertItem[] => {
      const own = levelOf(value, states);
      return own === 'green' ? [] : [{label, level: own}];
    }
  );
  return {
    level,
    items: phenomena.length > 0 ? phenomena : [{label: entity.state, level}],
  };
}
