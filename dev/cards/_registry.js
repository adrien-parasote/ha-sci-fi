import bridge from './bridge.js';
import climates from './climates.js';
import hexa from './hexa.js';
import icons from './icons.js';
import lights from './lights.js';
import plugs from './plugs.js';
import stove from './stove.js';
import tv from './tv.js';
import vacuum from './vacuum.js';
import vehicles from './vehicles.js';
import water from './water.js';
import weather from './weather.js';

export const CARDS = {
  [hexa.id]: hexa,
  [weather.id]: weather,
  [stove.id]: stove,
  [vacuum.id]: vacuum,
  [vehicles.id]: vehicles,
  [climates.id]: climates,
  [plugs.id]: plugs,
  [lights.id]: lights,
  [water.id]: water,
  [tv.id]: tv,
  [bridge.id]: bridge,
  [icons.id]: icons,
};
