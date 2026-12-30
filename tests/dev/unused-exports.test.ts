import {readFileSync, readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {expect, it} from 'vitest';

const read = (path: string): string =>
  readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8');

it('every function of the Home Assistant connection serves another module of the workbench', () => {
  const exported = [
    ...read('../../dev/modules/ha-connection.js').matchAll(
      /^export (?:async )?function (\w+)/gm
    ),
  ].map((found) => found[1]!);
  expect(exported.length).toBeGreaterThan(5);
  const others = readdirSync(new URL('../../dev/modules', import.meta.url))
    .filter((file) => file.endsWith('.js') && file !== 'ha-connection.js')
    .map((file) => read(`../../dev/modules/${file}`))
    .join('\n');
  expect(
    exported.filter((name) => !new RegExp(`\\b${name}\\b`).test(others))
  ).toEqual([]);
});
