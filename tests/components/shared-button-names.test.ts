/** Every shared button written in a template says its name, the one way that reaches the button itself. */
import {readFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {describe, expect, it} from 'vitest';

import {templates} from '../../src/locales/locales/fr.js';
import {blankComments} from '../helpers/blank-comments.js';
import {listSourceFiles} from '../i18n/french-literals.js';

const ROOT = `${resolve(__dirname, '../..')}/`;

interface Tag {
  place: string;
  name: string;
  attributes: string[];
}

/** The opening tags of the shared buttons in a source, with the names of their attributes. */
function sharedButtons(file: string, source: string): Tag[] {
  return [
    ...source.matchAll(/<(sf-button(?:-card-select|-card)?)(?=[\s>])/g),
  ].map((match) => {
    // An expression may hold any character, `>` included: it is skipped whole.
    let depth = 0;
    let at = match.index + match[0].length;
    let own = '';
    for (; at < source.length && (depth > 0 || source[at] !== '>'); at++) {
      if (source[at] === '{') depth++;
      if (depth === 0) own += source[at];
      if (source[at] === '}') depth--;
    }
    return {
      place: `${file}:${source.slice(0, match.index).split('\n').length}`,
      name: match[1]!,
      attributes: own
        .replace(/"[^"]*"/g, '""')
        .split(/\s+/)
        .map((a) => a.split('=')[0]!)
        .filter(Boolean),
    };
  });
}

const TAGS = listSourceFiles(ROOT).flatMap((file) =>
  sharedButtons(file, blankComments(readFileSync(join(ROOT, file), 'utf8')))
);
const places = (tags: Tag[]) => tags.map((t) => t.place);
const buttons = TAGS.filter((t) => t.name === 'sf-button');
const cardButtons = TAGS.filter((t) => t.name !== 'sf-button');

describe('the shared buttons written in the templates', () => {
  it('reads the attributes of a tag whatever its expressions hold', () => {
    const source =
      "<sf-button icon=\"${a > b ? 'x' : 'y'}\" label=${msg('Next')} @button-click=\"${() => { go(); }}\"></sf-button>";
    expect(sharedButtons('a.ts', source)).toEqual([
      {
        place: 'a.ts:1',
        name: 'sf-button',
        attributes: ['icon', 'label', '@button-click'],
      },
    ]);
  });

  it('gives every icon button a label, and nothing on the host that would name it instead', () => {
    expect(buttons.length).toBeGreaterThanOrEqual(26);
    expect(
      places(
        buttons.filter(
          (t) => !t.attributes.some((a) => a === 'label' || a === '.label')
        )
      )
    ).toEqual([]);
    expect(
      places(
        buttons.filter(
          (t) =>
            t.attributes.includes('aria-label') ||
            t.attributes.includes('title')
        )
      )
    ).toEqual([]);
  });

  it('names every card button by its drawn title or its label', () => {
    expect(cardButtons.length).toBeGreaterThanOrEqual(9);
    expect(
      places(cardButtons.filter((t) => t.attributes.includes('aria-label')))
    ).toEqual([]);
    expect(
      places(
        cardButtons.filter(
          (t) =>
            !t.attributes.includes('title') && !t.attributes.includes('label')
        )
      )
    ).toEqual([]);
    expect(
      cardButtons.filter((t) => t.attributes.includes('title'))
    ).toHaveLength(7);
  });
});

describe('the words of the buttons', () => {
  const xliff = readFileSync(join(ROOT, 'xliff/fr.xlf'), 'utf8');
  const units = new Map(
    [
      ...xliff.matchAll(
        /<trans-unit id="([^"]+)">\s*<source>([\s\S]*?)<\/source>\s*(?:<target>([\s\S]*?)<\/target>)?/g
      ),
    ].map(([, id, source, target]) => [
      source!.replace(/<x [^>]*\/>/g, '…'),
      {id: id!, target: (target ?? '').replace(/<x [^>]*\/>/g, '…')},
    ])
  );

  it.each([
    ['Previous', 'Précédent'],
    ['Next', 'Suivant'],
    ['Retry', 'Réessayer'],
    ['Start', 'Démarrer'],
    ['Pause', 'Pause'],
    ['Stop', 'Arrêter'],
    ['Return to base', 'Retour à la base'],
    ['Shortcut …', 'Raccourci …'],
    ['Open in maps', 'Ouvrir dans les cartes'],
    ['Increase', 'Augmenter'],
    ['Decrease', 'Diminuer'],
    ['Temperature', 'Température'],
    ['Delete', 'Supprimer'],
    ['Back', 'Retour'],
    ['Delete shortcut', 'Supprimer le raccourci'],
    ['Delete vacuum', 'Supprimer l’aspirateur'],
    ['Remove', 'Retirer'],
    ['Remove … from the viewers', 'Retirer … de la liste des personnes'],
    ['Add … to the viewers', 'Ajouter … à la liste des personnes'],
    ['Hide …', 'Masquer …'],
    ['Show …', 'Afficher …'],
  ])('« %s » is « %s » in the French dictionary', (source, french) => {
    const unit = units.get(source);
    expect(unit?.target).toBe(french);
    expect(Object.keys(templates)).toContain(unit!.id);
  });
});
