/**
 * Every name the workbench's files use exists: declared, given by the page, or imported from a file that exports it.
 * No type checker reads dev/, and a browser refuses to load a page that imports a name its source does not export.
 */
import {Linter, type SourceCode} from 'eslint';
import {Window} from 'happy-dom';
import {readFileSync, readdirSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {describe, expect, it} from 'vitest';

type Program = SourceCode['ast'];

const DEV = join(dirname(fileURLToPath(import.meta.url)), '../../dev');

/** Names of Node that happy-dom's window carries and a browser's does not. */
const NODE_ONLY = ['Buffer', 'global'];
/** The page's own names (happy-dom's window has no `alert`), and js-yaml's, which workbench.html loads from a CDN. */
const given = Object.fromEntries(
  [...Object.getOwnPropertyNames(new Window()), 'alert', 'jsyaml']
    .filter((name) => !NODE_ONLY.includes(name))
    .map((name) => [name, 'readonly' as const])
);

function lint(code: string): {problems: string[]; ast: Program} {
  const linter = new Linter();
  const problems = linter
    .verify(code, {
      languageOptions: {globals: given},
      rules: {'no-undef': 'error'},
    })
    .map(({line, message}) => `${line}: ${message}`);
  return {problems, ast: linter.getSourceCode().ast};
}

const nameOf = (node: object) => ('name' in node ? String(node.name) : '');

/** The names a file declares and exports. A re-export or a destructured export is not read: an import of one is reported. */
function exportsOf({body}: Program): string[] {
  return body.flatMap((node) => {
    if (node.type === 'ExportDefaultDeclaration') return ['default'];
    if (node.type !== 'ExportNamedDeclaration') return [];
    const {declaration, source, specifiers} = node;
    if (source) return [];
    if (!declaration) return specifiers.map(({exported}) => nameOf(exported));
    return declaration.type === 'VariableDeclaration'
      ? declaration.declarations.map(({id}) => nameOf(id))
      : [nameOf(declaration.id)];
  });
}

/** What `source`, as `file` imports it, exports: a file of dev/ is read, a package is loaded. */
async function exportedBy(source: string, file: string): Promise<string[]> {
  if (!source.startsWith('.')) return Object.keys(await import(source));
  const path = join(dirname(file), source);
  return exportsOf(lint(readFileSync(path, 'utf8')).ast);
}

/** One line per name `file` imports that its source does not export. */
async function missingExports(ast: Program, file: string): Promise<string[]> {
  const imports = ast.body.filter((node) => node.type === 'ImportDeclaration');
  const missing = await Promise.all(
    imports.map(async ({source, specifiers}) => {
      const from = String(source.value);
      const exported = await exportedBy(from, file);
      return specifiers
        .filter((specifier) => specifier.type !== 'ImportNamespaceSpecifier')
        .map((specifier) =>
          specifier.type === 'ImportSpecifier'
            ? nameOf(specifier.imported)
            : 'default'
        )
        .filter((name) => !exported.includes(name))
        .map((name) => `${from} does not export ${name}`);
    })
  );
  return missing.flat();
}

describe('the names the workbench modules use', () => {
  const files = ['modules', 'cards'].flatMap((folder) =>
    readdirSync(join(DEV, folder))
      .filter((name) => name.endsWith('.js'))
      .map((name) => join(folder, name))
  );

  it.each(files)('%s', async (name) => {
    const file = join(DEV, name);
    const {problems, ast} = lint(readFileSync(file, 'utf8'));
    expect([...problems, ...(await missingExports(ast, file))]).toEqual([]);
  });

  it.each(['process', 'describe', 'Buffer', 'global'])(
    'reports %s, which the page does not give',
    (name) => {
      expect(lint(`${name};`).problems).toEqual([
        `1: '${name}' is not defined.`,
      ]);
    }
  );
});
