import {readFileSync, readdirSync} from 'node:fs';
import {resolve} from 'node:path';

const PLUGS_DIR = resolve(__dirname, '../../src/cards/plugs');
const CARD = 'sci-fi-plugs.ts';
const STYLES = 'styles.ts';

/**
 * The code of the plugs folder in one piece, a new module included and its style
 * sheet left out: what a guard on "the card's code" has to read. Throws when the
 * card is not there, rather than letting a guard pass on the wrong folder.
 */
export function plugsSource(): string {
  const modules = readdirSync(PLUGS_DIR).filter(
    (name) => name.endsWith('.ts') && name !== STYLES
  );
  if (!modules.includes(CARD)) throw new Error(`${CARD} was not found`);
  return modules
    .map((name) => readFileSync(resolve(PLUGS_DIR, name), 'utf8'))
    .join('\n');
}
