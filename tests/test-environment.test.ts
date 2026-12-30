/**
 * What the suite must not depend on: the git repository its caller stands in, and the speed of
 * the machine it runs on.
 */
import {execFileSync, spawnSync} from 'node:child_process';
import {mkdtempSync, readFileSync, readdirSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {afterAll, describe, expect, it, vi} from 'vitest';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const testSources = (): string[] =>
  readdirSync(join(ROOT, 'tests'), {recursive: true, encoding: 'utf8'}).filter(
    (file) => file.endsWith('.ts')
  );
const sourceOf = (file: string): string =>
  readFileSync(join(ROOT, 'tests', file), 'utf8');
/** The calls that make a folder anywhere but in the temporary folder of the system, or in one made there. */
const foldersElsewhere = (source: string): string[] => {
  const temporary = new Set([
    'tmpdir',
    ...[
      ...source.matchAll(
        /const (\w+) = (?:realpathSync\(\s*)?mkdtempSync\(\s*join\(tmpdir\(/g
      ),
    ].map((made) => made[1]!),
  ]);
  return [
    ...source.matchAll(/\bmkd(?:ir|temp)(?:Sync)?\(\s*(?:join\(\s*)?(\w*)/g),
  ]
    .filter((call) => !temporary.has(call[1]!))
    .map((call) => call[0]);
};
/** A stopwatch: a clock made for it, or the date stored as it is to be compared later. */
const STOPWATCH = /performance\.now\(|process\.hrtime|=\s*Date\.now\(\)\s*;/;

describe('test environment', () => {
  // Run apart: the variables must be there before the suite starts, as a git hook sets them.
  it('O1: git commands of the tests leave alone the repository GIT_DIR names', () => {
    const caller = mkdtempSync(join(tmpdir(), 'caller-repo-'));
    try {
      execFileSync('git', ['init', '-q'], {cwd: caller});
      const gitDir = join(caller, '.git');
      const config = () => readFileSync(join(gitDir, 'config'), 'utf8');
      const configBefore = config();
      const files = () => readdirSync(gitDir, {recursive: true}).sort();
      const filesBefore = files();

      const run = spawnSync(
        'npx',
        [
          '--no',
          '--',
          'vitest',
          'run',
          'tests/i18n/no-hardcoded-literals.test.ts',
          '-t',
          'TC-I18N-U-16',
        ],
        {
          cwd: ROOT,
          encoding: 'utf8',
          env: {
            ...process.env,
            GIT_DIR: gitDir,
            GIT_WORK_TREE: caller,
            GIT_INDEX_FILE: join(gitDir, 'index'),
            GIT_COMMON_DIR: gitDir,
            GIT_OBJECT_DIRECTORY: join(gitDir, 'objects'),
            // The count below is read in the printed text, which colours would cut.
            NO_COLOR: '1',
            FORCE_COLOR: undefined,
          },
        }
      );

      expect(config()).toBe(configBefore);
      expect(files()).toEqual(filesBefore);
      expect(run.status, run.stdout + run.stderr).toBe(0);
      expect(run.stdout).toMatch(/Tests\s+1 passed/);
    } finally {
      rmSync(caller, {recursive: true, force: true});
    }
  });

  it('O2: no test times the code with a stopwatch', () => {
    const files = testSources();
    expect(files.length).toBeGreaterThan(100);
    expect(files.filter((file) => STOPWATCH.test(sourceOf(file)))).toEqual([]);
    // positive controls, in pieces for this file not to match itself: the pattern sees each stopwatch
    for (const [clock, read] of [
      ['performance', '.now()'],
      ['process', '.hrtime.bigint()'],
      ['const t0 = Date', '.now();'],
    ] as const) {
      expect(STOPWATCH.test(clock + read), clock).toBe(true);
    }
  });

  // Other tests read the repository meanwhile: a folder that comes and goes under them makes them fail.
  it('a test that makes folders makes them out of the repository', () => {
    expect(
      testSources().flatMap((file) =>
        foldersElsewhere(sourceOf(file)).map((call) => `${file}: ${call}`)
      )
    ).toEqual([]);
    // positive controls, in pieces for this file not to match itself
    const made = 'const dir = mkdtemp' + "Sync(join(tmpdir(), 'a-'));\n";
    expect(
      foldersElsewhere(`${made}mkdir${"Sync(join(dir, 'src'));"}`)
    ).toEqual([]);
    for (const call of ["Sync(join(ROOT, 'tests'", 'Sync(ROOT', '(`tests/a`'])
      expect(foldersElsewhere(`${made}mkdir${call});`), call).toHaveLength(1);
  });

  it('a test has a minute, for a loaded machine to finish it', ({task}) => {
    expect(task.timeout).toBeGreaterThanOrEqual(60_000);
  });
});

describe('a test that goes on after its end', () => {
  let goingOn: Promise<void>;
  afterAll(() => {
    vi.useRealTimers();
  });

  it('moves the clock', () => {
    vi.useFakeTimers();
    goingOn = (async () => {
      for (let i = 0; i < 1000; i++) await vi.advanceTimersByTimeAsync(1);
    })();
    goingOn.catch(() => {});
  });

  it('stops there once the next one starts', async () => {
    await expect(goingOn).rejects.toThrow('This test is over');
    await vi.advanceTimersByTimeAsync(1);
  });

  it('runs none of its timers once its clock is gone', async () => {
    vi.useFakeTimers();
    const late = vi.fn();
    setTimeout(late, 5);
    const move = vi.advanceTimersByTimeAsync(10);
    vi.useRealTimers();
    await move;
    expect(late).not.toHaveBeenCalled();
  });
});
