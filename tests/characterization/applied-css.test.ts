// @vitest-environment happy-dom
/**
 * The rules of the tv card, the water card and the action input that can apply to something they draw: the ones whose
 * selectors name a tag or a class their templates write. A rule that names anything else applies to nothing, and is
 * left out.
 */
import {readFileSync, readdirSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {describe, expect, it} from 'vitest';

import {SfEditorAction} from '../../src/components/editor-inputs/sf-editor-action.js';
import {blankComments} from '../helpers/blank-comments.js';
import {flattenStyles, foldCss} from '../styles/css-equivalence.js';

import '../../src/cards/tv/sci-fi-tv.js';
import '../../src/cards/water/sci-fi-water-management.js';

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'src');

/** The code of the files, without their `css` blocks and their comments. */
const code = (files: string[]): string =>
  files
    .map((file) => readFileSync(join(SRC, file), 'utf8'))
    .map((text) => blankComments(text).replace(/\bcss`[^`]*`/g, ''))
    .join('\n');
const folder = (dir: string): string[] =>
  readdirSync(join(SRC, dir))
    .filter((file) => file.endsWith('.ts') && !file.endsWith('-editor.ts'))
    .map((file) => join(dir, file));

/** The tags and the classes a selector names, its pseudo-classes and attributes set aside. */
function named(selector: string): {tags: string[]; classes: string[]} {
  const plain = selector
    .replace(/\[[^\]]*\]/g, '')
    .replace(/::?[-\w]+(\([^)]*\))?/g, '');
  return {
    classes: [...plain.matchAll(/\.([-\w]+)/g)].map((m) => m[1]!),
    tags: [...plain.matchAll(/(?<![-.\w])[a-z][-\w]*/g)].map((m) => m[0]),
  };
}

/** The templates every card draws besides its own: the base card's, and the floor navigation's. */
const SHARED = ['utils/base-card.ts', 'components/nav-hexa.ts'];

const holds = (text: string, name: string): boolean =>
  new RegExp(`(?<![-\\w])${name}(?![-\\w])`).test(text);

/** Each rule with its declarations, in the order of the sheet: between two rules that both match, the last one wins. */
function appliedRules(styles: unknown, text: string): [string, unknown][] {
  return Object.entries(foldCss(flattenStyles(styles))).filter(([rule]) => {
    if (rule.startsWith('@keyframes')) return true;
    const {tags, classes} = named(rule.split(' :: ').pop()!);
    return (
      tags.every((tag) => text.includes(`<${tag}`)) &&
      classes.every((name) => holds(text, name))
    );
  });
}

const stylesOf = (tag: string): unknown =>
  (customElements.get(tag) as unknown as {styles: unknown}).styles;

describe('the CSS that applies to what is drawn', () => {
  it.each([
    ['the tv card', stylesOf('sci-fi-tv'), [...folder('cards/tv'), ...SHARED]],
    [
      'the water card',
      stylesOf('sci-fi-water-management'),
      [...folder('cards/water'), ...SHARED],
    ],
    [
      'the action input',
      SfEditorAction.styles,
      ['components/editor-inputs/sf-editor-action.ts'],
    ],
  ])('%s', (_name, styles, files) => {
    expect(appliedRules(styles, code(files))).toMatchSnapshot();
  });
});
