import {makeMockEntity} from '../../fixtures/mock-hass.js';

export const entity = (
  id: string,
  state: string,
  attributes: Record<string, unknown> = {}
): any => makeMockEntity({entity_id: id, state, attributes} as any);

/** Creates the element, sets its properties (`cardConfig` through setConfig) and waits for it. */
export async function mount(
  tag: string,
  props: Record<string, unknown>,
  cardConfig?: unknown
): Promise<any> {
  const el: any = document.createElement(tag);
  if (cardConfig) el.setConfig(cardConfig);
  Object.assign(el, props);
  document.body.appendChild(el);
  await el.updateComplete;
  return el;
}
