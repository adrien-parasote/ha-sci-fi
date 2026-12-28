import {describe, expect, it} from 'vitest';

import {
  CHART_BORDER_COLOR,
  HASS_PLUG_SERVICE,
} from '../../../src/cards/plugs/plug_const.js';

describe('plug constants', () => {
  it('defines correct service and style mapping', () => {
    expect(HASS_PLUG_SERVICE).toBe('switch');
    expect(CHART_BORDER_COLOR).toBe('rgb(102, 156, 210)');
  });
});
