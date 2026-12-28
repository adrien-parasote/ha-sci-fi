/**
 * The changes the bridge editor writes: each takes a config and gives the next one, the first left as it was.
 */
import type {
  BridgeAccessEntry,
  BridgeActionItem,
  BridgeAutomationEntry,
  BridgeConsumableEntry,
  BridgeCycleEntry,
  BridgeSmokeEntry,
  BridgeToggleEntry,
  SciFiBridgeConfig,
} from '../config.js';

/** The sections that hold keys of their own. */
export type SettingsKey =
  | 'alerts'
  | 'access'
  | 'automations'
  | 'appliances'
  | 'stove'
  | 'vehicle'
  | 'actions';
/** What the editor enables and disables: these, and the crew, a bare list. */
export type SectionKey = 'persons' | SettingsKey;

/** What an entry of each list holds, by section. */
interface EntryTypes {
  alerts: {smoke: BridgeSmokeEntry; toggles: BridgeToggleEntry};
  access: {items: BridgeAccessEntry};
  automations: {items: BridgeAutomationEntry};
  appliances: {cycles: BridgeCycleEntry; consumables: BridgeConsumableEntry};
  actions: {items: BridgeActionItem};
}
type ListSection = keyof EntryTypes;
type ListKey<S extends ListSection> = keyof EntryTypes[S] & string;
type Entry<S extends ListSection, L extends ListKey<S>> = EntryTypes[S][L];

/** The optional lists: emptied, they are given up, where the others stay as an empty list. */
const OPTIONAL_LISTS: readonly string[] = ['smoke', 'toggles', 'consumables'];

function entriesOf<S extends ListSection, L extends ListKey<S>>(
  config: SciFiBridgeConfig,
  section: S,
  list: L
): Entry<S, L>[] {
  const held = config[section] as Partial<Record<L, Entry<S, L>[]>> | undefined;
  return held?.[list] ?? [];
}

export function enableSection<K extends SectionKey>(
  config: SciFiBridgeConfig,
  section: K,
  value: NonNullable<SciFiBridgeConfig[K]>
): SciFiBridgeConfig {
  return {...config, [section]: value};
}

export function disableSection(
  config: SciFiBridgeConfig,
  section: SectionKey
): SciFiBridgeConfig {
  const next = {...config};
  delete next[section];
  return next;
}

/** The section with `keys` over the ones it holds; made of them alone when the config has none. */
function withKeys(
  config: SciFiBridgeConfig,
  section: SettingsKey,
  keys: object
): SciFiBridgeConfig {
  return {...config, [section]: {...config[section], ...keys}};
}

export function patchSection<K extends SettingsKey>(
  config: SciFiBridgeConfig,
  section: K,
  patch: Partial<NonNullable<SciFiBridgeConfig[K]>>
): SciFiBridgeConfig {
  return withKeys(config, section, patch);
}

export function addEntry<S extends ListSection, L extends ListKey<S>>(
  config: SciFiBridgeConfig,
  section: S,
  list: L,
  entry: Entry<S, L>
): SciFiBridgeConfig {
  const entries = [...entriesOf(config, section, list), entry];
  return withKeys(config, section, {[list]: entries});
}

export function removeEntry<S extends ListSection, L extends ListKey<S>>(
  config: SciFiBridgeConfig,
  section: S,
  list: L,
  index: number
): SciFiBridgeConfig {
  const entries = entriesOf(config, section, list).filter(
    (_, i) => i !== index
  );
  const givenUp = entries.length === 0 && OPTIONAL_LISTS.includes(list);
  return withKeys(config, section, {[list]: givenUp ? undefined : entries});
}

/** Puts what `change` makes of an entry in its place. */
export function changeEntry<S extends ListSection, L extends ListKey<S>>(
  config: SciFiBridgeConfig,
  section: S,
  list: L,
  index: number,
  change: (entry: Entry<S, L>) => Entry<S, L>
): SciFiBridgeConfig {
  const entries = entriesOf(config, section, list).map((entry, i) =>
    i === index ? change(entry) : entry
  );
  return withKeys(config, section, {[list]: entries});
}

export function patchEntry<S extends ListSection, L extends ListKey<S>>(
  config: SciFiBridgeConfig,
  section: S,
  list: L,
  index: number,
  patch: Partial<Entry<S, L>>
): SciFiBridgeConfig {
  return changeEntry(config, section, list, index, (entry) => ({
    ...entry,
    ...patch,
  }));
}
