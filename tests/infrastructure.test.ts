/**
 * Tests — build & CI pipeline invariants
 * Spec: docs/specs/01_infrastructure.md
 *
 * These spec rows promise that a gate RUNS ("npm run typecheck exits 0", "CI runs the
 * complete checks"). Re-running the whole toolchain from inside the unit suite would be
 * slow and would only re-prove what CI already proves on every push. What the suite CAN
 * prove — and what actually rots — is that the gate is still wired: the script still
 * exists, the workflow still calls it, the dev build still emits sourcemaps. These tests
 * read the real config files and fail the moment a step is dropped.
 */
import * as fs from 'fs';
import {spawnSync} from 'node:child_process';
import * as path from 'path';
import {describe, expect, it} from 'vitest';

import {blankComments} from './helpers/blank-comments.js';
import {listSourceFiles} from './i18n/french-literals.js';

const root = path.resolve(__dirname, '..');
const read = (rel: string) => fs.readFileSync(path.join(root, rel), 'utf8');
/** The names a source declares under a Lit decorator, which registers them as strings. */
const decoratedNames = (source: string): string[] =>
  [
    ...source.matchAll(
      /@(?:state|property|query\w*)\((?:[^()]|\([^()]*\))*\)\s+(?:(?:private|protected|public|override|readonly|accessor)\s+)*(\w+)/g
    ),
  ].map((m) => m[1]!);
/** The files of a folder that git tracks. */
const trackedUnder = (dir: string): string[] =>
  spawnSync('git', ['ls-files', dir], {cwd: root, encoding: 'utf8'})
    .stdout.split('\n')
    .filter(Boolean);
const filesUnder = (dir: string, extension: string): string[] =>
  fs
    .readdirSync(path.join(root, dir), {recursive: true, encoding: 'utf8'})
    .filter((file) => file.endsWith(extension))
    .map((file) => path.join(dir, file));
/** The test file a stored snapshot file belongs to. */
const testFileOf = (snap: string): string =>
  path.join(root, path.dirname(snap), '..', path.basename(snap, '.snap'));
const pkg = JSON.parse(read('package.json')) as {
  scripts: Record<string, string>;
  overrides: Record<string, unknown>;
};
const lockedPackages = (
  JSON.parse(read('package-lock.json')) as {
    packages: Record<
      string,
      {
        version: string;
        engines: {node: string};
        peerDependencies: {rollup: string};
      }
    >;
  }
).packages;
const WORKFLOWS = filesUnder('.github/workflows', '.yml');
/** Every value a workflow gives to a key, comments left out. */
const workflowValues = (workflow: string, key: string): string[] =>
  [
    ...workflow.matchAll(new RegExp(`^[ -]*${key}: *['"]?([^\\s'"#]+)`, 'gm')),
  ].map((m) => m[1]!);
/** Whether a major version is in a range made of `^x.y.z` and `>=x.y.z` parts. */
const acceptsMajor = (range: string, major: number): boolean =>
  range.split('||').some((part) => {
    const [, operator, from] = /^(\^|>=)(\d+)/.exec(part.trim()) ?? [];
    return operator === '^'
      ? major === Number(from)
      : operator === '>=' && major >= Number(from);
  });
const isPinned = (action: string): boolean => /@[0-9a-f]{40}$/.test(action);

describe('build pipeline', () => {
  it('TC-101: a production build script is declared and targets the rollup config', () => {
    expect(pkg.scripts.build).toBe(
      'rollup -c --environment NODE_ENV:production'
    );
    const rollup = read('rollup.config.mjs');
    expect(rollup).toContain('sci-fi.min.js');
  });

  it('TC-102: the dev build emits sourcemaps and the production build does not', () => {
    const rollup = read('rollup.config.mjs');
    // `const dev = process.env.NODE_ENV !== 'production'` then `sourcemap: dev`
    expect(rollup).toMatch(
      /const\s+dev\s*=\s*process\.env\.NODE_ENV\s*!==\s*'production'/
    );
    expect(rollup).toMatch(/sourcemap:\s*dev/);
    expect(pkg.scripts['build:dev']).toBe(
      'rollup -c --environment NODE_ENV:development'
    );
  });

  it('TC-103: a strict typecheck script is declared', () => {
    expect(pkg.scripts.typecheck).toBe('tsc --noEmit');
    // tsconfig.json carries // comments (JSONC) — match the text, not a JSON.parse.
    const tsconfig = read('tsconfig.json');
    for (const flag of [
      'strict',
      'noImplicitAny',
      'strictNullChecks',
      'strictFunctionTypes',
    ]) {
      expect(tsconfig, `${flag} must stay on`).toMatch(
        new RegExp(`"${flag}"\\s*:\\s*true`)
      );
    }
  });

  it('TC-104: the lint script covers both src and tests', () => {
    expect(pkg.scripts.lint).toContain('eslint');
    expect(pkg.scripts.lint).toContain('src/**/*.ts');
    expect(pkg.scripts.lint).toContain('tests/**/*.ts');
  });

  it('reads the decorated names of a source, whatever their options and modifiers', () => {
    const source =
      '@state()\n  private __open = false;\n  @property({ type: Array, hasChanged: () => true })\n  override items = [];';
    expect(decoratedNames(source)).toEqual(['__open', 'items']);
  });

  it('gives no decorated property a name that the production build shortens', () => {
    // The build renames each `__name`, but not the string the decorator registers: such a
    // property would change without the component being drawn again, in production only.
    expect(read('rollup.config.mjs')).toContain('properties: {regex: /^__/}');
    const names = listSourceFiles(`${root}/`).flatMap((file) =>
      decoratedNames(blankComments(read(file))).map(
        (name) => `${file}: ${name}`
      )
    );
    expect(names.length).toBeGreaterThan(100);
    expect(names.filter((n) => n.includes(': __'))).toEqual([]);
  });
});

describe('what the repository holds', () => {
  // Without the bundle, the main branch cannot be installed: HACS must offer the releases alone.
  it('hands the bundle to HACS with each release, and keeps it out of git', () => {
    expect(trackedUnder('src')).toContain('src/sci-fi.ts');
    expect(trackedUnder('dist')).toEqual([]);
    expect(read('.gitignore')).toMatch(/^dist\/$/m);
    expect(JSON.parse(read('hacs.json'))).toMatchObject({
      filename: 'sci-fi.min.js',
      hide_default_branch: true,
    });
    expect(read('.github/workflows/release.yml')).toMatch(
      /gh release create .*\n\s+dist\/sci-fi\.min\.js /
    );
  });

  it('keeps the documents that describe the project, not the papers of finished work', () => {
    const kept = trackedUnder('docs').map((file) => file.split('/')[1]);
    expect([...new Set(kept)].sort()).toEqual([
      'CODEMAPS',
      'MASTER.md',
      'adr',
      'cards',
      'guidelines.md',
      'research',
      'specs',
      'strategic',
    ]);
  });
});

describe('locked dependencies', () => {
  // From 8.4, Vite refuses the decorated fields of the sources a test runs from an older commit.
  // Any update of Vitest moves Vite along unless package.json holds it.
  it('holds Vite at the version the lock file installs', () => {
    expect(pkg.overrides.vite).toBe('8.3.8');
    expect(lockedPackages['node_modules/vite']!.version).toBe('8.3.8');
  });

  it('builds with Rollup 5, which every Rollup plugin accepts', () => {
    const major = parseInt(lockedPackages['node_modules/rollup']!.version, 10);
    expect(major).toBe(5);
    const plugins = Object.keys(lockedPackages).filter((name) =>
      name.startsWith('node_modules/@rollup/plugin-')
    );
    expect(plugins).toHaveLength(4);
    expect(
      plugins.filter(
        (name) =>
          !acceptsMajor(lockedPackages[name]!.peerDependencies.rollup, major)
      )
    ).toEqual([]);
  });
});

describe('continuous integration', () => {
  it('IT-101: the CI workflow runs typecheck, lint, tests and build', () => {
    const ci = read('.github/workflows/ci.yml');
    for (const step of [
      'npm ci',
      'npm run typecheck',
      'npm run lint',
      'npm test',
      'npm run build',
    ]) {
      expect(ci, `ci.yml must still run "${step}"`).toContain(step);
    }
  });

  it('tells whether a Node major is in the range a package accepts', () => {
    const range = '^22.12.0 || ^24.0.0 || >=26.0.0';
    expect(
      [20, 22, 23, 24, 25, 26, 27].filter((major) => acceptsMajor(range, major))
    ).toEqual([22, 24, 26, 27]);
  });

  // Under an older Node, the tests fail on what it lacks, and Vitest cannot even print why.
  it('runs every workflow that tests on a Node that Vitest accepts', () => {
    const range = lockedPackages['node_modules/vitest']!.engines.node;
    const versions = WORKFLOWS.flatMap((file) =>
      workflowValues(read(file), 'node-version').map((version) => ({
        file,
        version,
      }))
    );
    expect(versions).toHaveLength(2);
    expect(
      versions.filter(({version}) => !acceptsMajor(range, Number(version)))
    ).toEqual([]);
  });

  it('pins every action to a commit, which nobody can move', () => {
    expect(
      ['actions/checkout@v4', 'hacs/action@main'].filter(isPinned)
    ).toEqual([]);
    const actions = WORKFLOWS.flatMap((file) =>
      workflowValues(read(file), 'uses')
    );
    expect(actions.length).toBeGreaterThan(5);
    expect(actions.filter((action) => !isPinned(action))).toEqual([]);
  });

  it('gives the CI workflow no more than the right to read the code', () => {
    expect(read('.github/workflows/ci.yml')).toMatch(
      /^permissions:\n {2}contents: read\n\n/m
    );
  });

  it('has Dependabot follow the packages and the actions', () => {
    expect(
      workflowValues(read('.github/dependabot.yml'), 'package-ecosystem')
    ).toEqual(['npm', 'github-actions']);
  });

  it('fails a local run on a stored snapshot entry that no test asserts, as CI does', () => {
    expect(blankComments(read('vitest.config.ts'))).toContain("update: 'none'");
  });

  // Run apart, and without CI: Vitest tells an entry nobody asserts by failing the file, never a test.
  it('asserts each stored snapshot entry in a local run', () => {
    const testFiles = filesUnder('tests', '.snap').map(testFileOf);
    expect(testFiles).not.toHaveLength(0);
    const run = spawnSync(
      'npx',
      ['--no', '--', 'vitest', 'run', '--testTimeout=60000', ...testFiles],
      {
        cwd: root,
        encoding: 'utf8',
        env: {...process.env, CI: ''},
      }
    );
    expect(run.status, run.stdout + run.stderr).toBe(0);
  }, 60_000);

  // Vitest reads a snapshot file only through its test file: once that one is gone, nothing tells.
  it('keeps no stored snapshot file whose test file is gone', () => {
    const stored = filesUnder('tests', '.snap');
    expect(stored).not.toHaveLength(0);
    expect(stored.filter((snap) => !fs.existsSync(testFileOf(snap)))).toEqual(
      []
    );
  });

  it('names in the specs only snapshot files that are stored', () => {
    const named = filesUnder('docs/specs', '.md').flatMap((spec) =>
      [...read(spec).matchAll(/tests\/[\w./-]+\.snap\b/g)].map(([snap]) => ({
        spec,
        snap,
      }))
    );
    expect(named).not.toHaveLength(0);
    expect(
      named.filter(({snap}) => !fs.existsSync(path.join(root, snap)))
    ).toEqual([]);
  });
});
