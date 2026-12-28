/**
 * Event wiring — a template may only listen on an `sf-*` component to an event that component
 * emits: any other listener is a control that does nothing, and nothing else reports it.
 */
import {globSync, readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';

interface Component {
  source: string;
  parent: string | undefined;
}
interface Listener {
  tag: string;
  event: string;
  line: number;
}

const SOURCES = new Map(
  globSync('src/**/*.ts').map((file) => [file, readFileSync(file, 'utf8')])
);

const byTag = new Map<string, Component>();
const byClass = new Map<string, Component>();
for (const source of SOURCES.values()) {
  for (const [, tag, name, parent] of source.matchAll(
    /@customElement\(('sf-[\w-]+'|TAG)\)\s*export class (\w+)(?:<[^>]*>)? extends (\w+)/g
  )) {
    const component = {source, parent};
    const literal =
      tag === 'TAG' ? /const TAG = ('[\w-]+')/.exec(source)![1]! : tag!;
    byTag.set(literal.slice(1, -1), component);
    byClass.set(name!, component);
  }
}

/** The component's source, then each `sf-*` class it extends. */
function lineage(tag: string): string[] {
  const chain: string[] = [];
  for (
    let c = byTag.get(tag);
    c;
    c = c.parent ? byClass.get(c.parent) : undefined
  )
    chain.push(c.source);
  return chain;
}

/** Whether a listener on `tag` can ever run: the component emits the event, or lets the browser's through. */
function reaches(tag: string, event: string): boolean {
  const chain = lineage(tag);
  if (chain.length === 0) return false;
  const emitted = chain.flatMap((source) =>
    [...source.matchAll(/new CustomEvent(?:<[^(]*>)?\(([^,]*),/g)].flatMap(
      ([, name]) =>
        [...name!.matchAll(/'([\w-]+)'/g)].map(([, literal]) => literal)
    )
  );
  if (emitted.includes(event)) return true;
  // The browser's own, that cross the shadow root and no component stops
  if (event === 'focusout' || event === 'keydown') return true;
  return (
    event === 'click' &&
    !chain.some((source) => source.includes('stopPropagation'))
  );
}

/** Every `@event` of the `sf-*` tags in a source; `${…}` holes are skipped, whatever they hold. */
function listeners(source: string): Listener[] {
  const found: Listener[] = [];
  for (const match of source.matchAll(/<(sf-[\w-]+)(?=[\s>])/g)) {
    let attributes = '';
    let depth = 0;
    for (let i = match.index + match[0].length; i < source.length; i++) {
      const char = source[i]!;
      if (depth === 0 && char === '>') break;
      if (char === '{') depth++;
      else if (char === '}') depth--;
      else if (depth === 0) attributes += char;
    }
    const line = source.slice(0, match.index).split('\n').length;
    for (const [, event] of attributes.matchAll(/@([\w-]+)=/g))
      found.push({tag: match[1]!, event: event!, line});
  }
  return found;
}

const dead = (source: string): Listener[] =>
  listeners(source).filter(({tag, event}) => !reaches(tag, event));

describe('event wiring of the sf-* components', () => {
  it('knows every component, however its tag is declared', () => {
    const declared = [...SOURCES.values()]
      .join('\n')
      .match(/^@customElement\((?:'sf-[\w-]+'|TAG)\)/gm)!.length;
    expect(byTag.size).toBe(declared);
    expect(byTag.has('sf-landspeeder')).toBe(true);
  });

  it('every listener of the templates is on an event its component emits', () => {
    const all = [...SOURCES].flatMap(([file, source]) =>
      listeners(source).map((l) => ({file, ...l}))
    );
    expect(all.length).toBeGreaterThan(100);
    const unreachable = all.filter(({tag, event}) => !reaches(tag, event));
    expect(
      unreachable.map((l) => `${l.file}:${l.line} <${l.tag} @${l.event}>`)
    ).toEqual([]);
  });

  it.each([
    ['a native click its component stops', '<sf-button @click="${this.a}">'],
    [
      'the same through inheritance',
      '<sf-button-card icon="${a > 1 ? "x" : "y"}" @click="${this.a}">',
    ],
    ['a tag no component defines', '<sf-buton @click="${this.a}">'],
    [
      'an event of another library',
      '<sf-editor-input .value=${v} @value-changed=${this.a}>',
    ],
  ])('reports %s', (_label, template) => {
    expect(dead(template)).toHaveLength(1);
  });

  it.each([
    '<sf-button @button-click="${() => { this.a = 1; }}">',
    '<sf-button-card @button-click="${this.a}">',
    '<sf-editor-dropdown-icon @input-update="${this.a}">',
    '<sf-wheel @wheel-change="${this.a}">',
    '<sf-hexa-tile @click="${this.a}">',
  ])('accepts %s', (template) => {
    expect(listeners(template)).toHaveLength(1);
    expect(dead(template)).toEqual([]);
  });
});
