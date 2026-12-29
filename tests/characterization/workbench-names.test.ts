// @vitest-environment happy-dom
/** Every name the workbench's modules use exists: imported, declared, or given by the page. No type checker reads dev/. */
import {Linter} from 'eslint';
import {readFileSync, readdirSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {describe, expect, it} from 'vitest';

const MODULES = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../dev/modules'
);
/** The page's own names, and js-yaml's, which workbench.html loads from a CDN. */
const given = Object.fromEntries(
  [...Object.getOwnPropertyNames(globalThis), 'jsyaml'].map((name) => [
    name,
    'readonly' as const,
  ])
);

describe('the names the workbench modules use', () => {
  it.each(readdirSync(MODULES).filter((file) => file.endsWith('.js')))(
    '%s',
    (file) => {
      const problems = new Linter().verify(
        readFileSync(join(MODULES, file), 'utf8'),
        {languageOptions: {globals: given}, rules: {'no-undef': 'error'}}
      );
      expect(problems.map(({line, message}) => `${line}: ${message}`)).toEqual(
        []
      );
    }
  );
});
