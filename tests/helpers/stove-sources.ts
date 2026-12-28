import {readdirSync} from 'node:fs';
import {resolve} from 'node:path';

const STOVE_DIR = 'src/cards/stove';
const WHEEL_MODULE = `${STOVE_DIR}/number-wheel.ts`;

/** The source files that hold the stove card: what a guard on "the card's code" has to read. */
export const STOVE_CARD_SOURCES: readonly string[] = [
  'src/cards/stove/sci-fi-stove.ts',
  'src/cards/stove/stove-commands.ts',
  'src/cards/stove/stove-fuel.ts',
  'src/cards/stove/stove-powers.ts',
  'src/cards/stove/stove-readings.ts',
  'src/cards/stove/stove-status.ts',
];

/**
 * Every other module of the stove folder, a new one included: none of them may
 * hold a second copy of the wheel mechanism. Throws when the wheel module is not
 * where it is expected, rather than letting a guard pass on the wrong folder.
 */
export function stoveModulesBesideWheel(): string[] {
  const modules = readdirSync(resolve(__dirname, '../..', STOVE_DIR))
    .filter((name) => name.endsWith('.ts'))
    .map((name) => `${STOVE_DIR}/${name}`);
  const others = modules.filter((file) => file !== WHEEL_MODULE);
  if (others.length === 0 || others.length === modules.length)
    throw new Error(`${WHEEL_MODULE} and its neighbours were not found`);
  return others;
}
