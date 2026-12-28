/**
 * bridge-size.ts — the height the bridge card draws in one column, estimated in pixels
 * from what each section repeats. Spec: docs/specs/cards/bridge.md § Hauteur annoncée.
 */
import type {SciFiBridgeConfig} from './config.js';

const CARD_PX = 34;
const TITLE_PX = 41;
/** Header, padding and gap of any section. */
const SECTION_PX = 72;

const rows = (count: number, perRow: number): number =>
  Math.ceil(count / perRow);

export function bridgeHeightPx(config: SciFiBridgeConfig): number {
  const {
    persons,
    alerts,
    access,
    automations,
    appliances,
    stove,
    vehicle,
    actions,
  } = config;
  const sections: number[] = [];

  if (persons?.length) sections.push(50 * rows(persons.length, 5));
  if (alerts) {
    sections.push(
      23 * (alerts.smoke?.length ?? 0) +
        40 * (alerts.toggles?.length ?? 0) +
        (alerts.smoke_switch ? 35 : 0) +
        (alerts.occupancy ? 27 : 0)
    );
  }
  if (automations?.items?.length) {
    const sliders = automations.items.filter(
      (item) => item.type === 'slider'
    ).length;
    sections.push(37 * automations.items.length + 24 * sliders);
  }
  if (access?.items?.length) sections.push(55 * access.items.length);
  if (appliances) {
    sections.push(
      121 * rows(appliances.cycles?.length ?? 0, 3) +
        (appliances.consumables?.length ? 20 : 0)
    );
  }
  if (stove) sections.push(137);
  if (vehicle) sections.push(47);
  if (actions?.items?.length) sections.push(75 * rows(actions.items.length, 3));

  return sections.reduce(
    (sum, px) => sum + SECTION_PX + px,
    CARD_PX + (config.title ? TITLE_PX : 0)
  );
}
