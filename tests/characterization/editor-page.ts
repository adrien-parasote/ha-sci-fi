/**
 * An editor opened on the page, its fields and buttons played in turn, and the configs it sends told
 * as differences.
 *
 * Every field receives a text, then an empty text; every button is pressed. A button that writes nothing
 * and opens other fields is followed, so the panels behind it are covered too.
 */
import {buildMockHass} from '../../dev/modules/mock-hass.js';
import {type Card, type Workbench, settle} from './workbench-page.js';

export type Config = Record<string, unknown>;
type Control = HTMLElement & Record<string, unknown>;

export const FIELDS =
  'sf-editor-input, sf-editor-slider, sf-editor-color-picker, sf-editor-dropdown, sf-editor-dropdown-entity, ' +
  'sf-editor-dropdown-icon, sf-editor-multi-entity, sf-editor-chips, sf-editor-source-list, sf-editor-action';
const BUTTONS = 'button, sf-button, sf-toggle-switch, sf-editor-accordion';
const MAX_DEPTH = 2;

/** The value with every list cut to its first two entries. */
export function cut(value: unknown): unknown {
  if (Array.isArray(value)) return value.slice(0, 2).map(cut);
  if (typeof value !== 'object' || value === null) return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, inner]) => [key, cut(inner)])
  );
}

export const short = (value: unknown): string => {
  const text = JSON.stringify(value) ?? 'undefined';
  return text.length > 160 ? `${text.slice(0, 120)}… (${text.length})` : text;
};

/** `path: before → after` for each place where the two configs differ. */
function differences(before: unknown, after: unknown, path = ''): string[] {
  if (JSON.stringify(before) === JSON.stringify(after)) return [];
  const both = [before, after];
  if (
    both.every((v) => typeof v === 'object' && v !== null) &&
    Array.isArray(before) === Array.isArray(after)
  ) {
    const [a, b] = both as Config[];
    const keys = [...new Set([...Object.keys(a!), ...Object.keys(b!)])];
    return keys.flatMap((key) =>
      differences(a![key], b![key], path === '' ? key : `${path}.${key}`)
    );
  }
  return [`${path}: ${short(before)} → ${short(after)}`];
}

function describeControl(el: Control): string {
  const items = Array.isArray(el.items)
    ? ` items=${el.items.length}:${short(el.items[0])}`
    : '';
  const value =
    el.value === undefined || typeof el.value === 'function'
      ? ''
      : ` value=${short(el.value)}`;
  const label = typeof el.label === 'string' ? ` "${el.label}"` : '';
  const attributes = [...el.attributes]
    .filter(({name}) => !['style', 'label', 'value'].includes(name))
    .map(({name, value: text}) => (text === '' ? name : `${name}=${text}`));
  const text =
    el.localName === 'button'
      ? ` "${(el.textContent ?? '').replace(/\s+/g, ' ').trim()}"`
      : '';
  return `${[el.localName, ...attributes].join(' ')}${label}${text}${value}${items}`;
}

export const controls = (editor: Card, selector: string): Control[] => [
  ...editor.shadowRoot!.querySelectorAll<Control>(selector),
];
const shown = (editor: Card): string[] =>
  controls(editor, `${FIELDS}, ${BUTTONS}`).map(describeControl);

/** The configs the editor sends while `act` runs. */
export async function sentWhile(
  editor: Card,
  act: () => void
): Promise<Config[]> {
  const sent: Config[] = [];
  const listen = (event: Event): void =>
    void sent.push((event as CustomEvent<{config: Config}>).detail.config);
  editor.addEventListener('config-changed', listen);
  act();
  await settle();
  editor.removeEventListener('config-changed', listen);
  return sent;
}

export function fill(field: Control, value: unknown): void {
  const detail = {
    id: field.getAttribute('element-id') ?? field.elementId,
    kind: field.getAttribute('kind') ?? field.kind,
    value,
  };
  field.dispatchEvent(
    new CustomEvent('input-update', {bubbles: true, composed: true, detail})
  );
}

function press(button: Control): void {
  if (button.localName === 'sf-button') {
    button.dispatchEvent(
      new CustomEvent('button-click', {
        bubbles: true,
        composed: true,
        detail: {element: button},
      })
    );
  } else if (button.localName === 'sf-toggle-switch') {
    button.dispatchEvent(
      new CustomEvent('sf-toggle-change', {
        bubbles: true,
        composed: true,
        detail: {checked: button.checked !== true},
      })
    );
  } else if (button.localName === 'sf-editor-accordion') {
    const detail = {id: button.elementId, type: 'remove'};
    button.dispatchEvent(
      new CustomEvent('input-update', {bubbles: true, composed: true, detail})
    );
  } else {
    button.click();
  }
}

const valuesFor = (field: Control): unknown[] => {
  if (field.localName === 'sf-editor-source-list')
    return [[{name: 'New', action: 'navigate'}], []];
  if (field.localName === 'sf-editor-action')
    return [
      {action: 'navigate', navigation_path: '/new'},
      {action: 'none'},
      undefined,
    ];
  return ['7', ''];
};

/** Opens the editor afresh, then presses the buttons of `path`, one after the other. */
export async function open(
  card: Workbench,
  config: Config,
  path: readonly number[]
): Promise<Card> {
  document.body.replaceChildren();
  const editor = document.createElement(`${card.tag}-editor`) as Card;
  editor.setConfig(structuredClone(config));
  editor.hass = buildMockHass(Object.values(card.scenarios)[0]!, 'en');
  document.body.appendChild(editor);
  await settle();
  for (const index of path) {
    press(controls(editor, BUTTONS)[index]!);
    await settle();
  }
  return editor;
}

export const told = (config: Config, sent: readonly Config[]): string =>
  sent
    .map((after) => differences(config, after).join('; ') || 'the same config')
    .join(' | ') || 'nothing sent';

/** Gives the editor its config back, as Home Assistant does when a change is refused. */
export async function restore(editor: Card, config: Config): Promise<void> {
  editor.setConfig(structuredClone(config));
  await settle();
}

async function walk(
  card: Workbench,
  config: Config,
  path: readonly number[],
  seen: Set<string>,
  known: Set<string>
): Promise<string[]> {
  let editor = await open(card, config, path);
  const before = shown(editor).join('\n');
  const lines = [
    `== ${path.join(' > ') || 'opened'}`,
    ...before.split('\n').filter((line) => !known.has(line)),
  ];
  before.split('\n').forEach((line) => known.add(line));
  for (const [i, field] of controls(editor, FIELDS).entries()) {
    for (const value of valuesFor(field)) {
      const sent = await sentWhile(editor, () =>
        fill(controls(editor, FIELDS)[i]!, value)
      );
      lines.push(`field ${i} <- ${short(value)}: ${told(config, sent)}`);
      await restore(editor, config);
      if (shown(editor).join('\n') !== before)
        editor = await open(card, config, path);
    }
  }
  const buttons = controls(editor, BUTTONS).length;
  for (let i = 0; i < buttons; i++) {
    const sent = await sentWhile(editor, () =>
      press(controls(editor, BUTTONS)[i]!)
    );
    const after = shown(editor).join('\n');
    lines.push(
      `press ${i}: ${told(config, sent)}${before === after ? '' : ', other fields'}`
    );
    if (sent.length === 0 && !seen.has(after) && path.length < MAX_DEPTH) {
      seen.add(after);
      lines.push(...(await walk(card, config, [...path, i], seen, known)));
    }
    if (editor.isConnected) await restore(editor, config);
    if (!editor.isConnected || shown(editor).join('\n') !== before)
      editor = await open(card, config, path);
  }
  return lines;
}

export async function everyChange(
  card: Workbench,
  config: Config
): Promise<string> {
  const first = shown(await open(card, config, [])).join('\n');
  return (await walk(card, config, [], new Set([first]), new Set())).join('\n');
}
