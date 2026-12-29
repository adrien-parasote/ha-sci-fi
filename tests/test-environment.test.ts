/**
 * What the suite must not depend on: the git repository its caller stands in, and the speed of
 * the machine it runs on.
 */
import {execFileSync, spawnSync} from 'node:child_process';
import {mkdtempSync, readFileSync, readdirSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {describe, expect, it} from 'vitest';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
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
          '--testTimeout=60000',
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
  }, 60_000);

  it('O2: no test times the code with a stopwatch', () => {
    const files = readdirSync(join(ROOT, 'tests'), {
      recursive: true,
      encoding: 'utf8',
    }).filter((file) => file.endsWith('.ts'));
    expect(files.length).toBeGreaterThan(100);
    expect(
      files.filter((file) =>
        STOPWATCH.test(readFileSync(join(ROOT, 'tests', file), 'utf8'))
      )
    ).toEqual([]);
    // positive controls, in pieces for this file not to match itself: the pattern sees each stopwatch
    for (const [clock, read] of [
      ['performance', '.now()'],
      ['process', '.hrtime.bigint()'],
      ['const t0 = Date', '.now();'],
    ] as const) {
      expect(STOPWATCH.test(clock + read), clock).toBe(true);
    }
  });
});
