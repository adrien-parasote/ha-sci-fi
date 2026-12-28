/** water-history-host — what the water history reads and writes, without a card around it. */
import {
  NO_HISTORY,
  type WaterHistoryHost,
} from '../../src/cards/water/water-history.js';

export const hostOf = (
  callWS: unknown,
  entityIds: string[]
): WaterHistoryHost => ({
  hass: {states: {}, callWS} as any,
  entityIds,
  isConnected: true,
  history: NO_HISTORY,
});
