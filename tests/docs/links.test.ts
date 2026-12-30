import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {dirname, join, normalize} from 'node:path';
import {fileURLToPath} from 'node:url';
import {describe, expect, it} from 'vitest';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const read = (file: string): string => readFileSync(join(ROOT, file), 'utf8');
const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], {
  cwd: ROOT,
  encoding: 'utf8',
})
  .split('\n')
  .filter(Boolean);
/** What a link may lead to: every file git holds, and each folder above one. */
const targets = new Set(['.']);
for (const file of files)
  for (let path = file; path !== '.'; path = dirname(path)) targets.add(path);

const withoutCode = (markdown: string): string =>
  markdown
    .replace(/^( *)(`{3,}).*\n[\s\S]*?^ *\2`*$/gm, '')
    .replace(/`[^`\n]*`/g, '');
/** The links of a page that lead to no file of the repository; a web address is not looked at. */
const deadLinks = (page: string, markdown: string): string[] =>
  [...withoutCode(markdown).matchAll(/\]\(([^)\s]+)/g)]
    .map((link) => link[1]!)
    .filter((link) => !/^(https?:|mailto:|#)/.test(link))
    .filter((link) => {
      const path = decodeURI(link.split('#')[0]!);
      return !targets.has(
        normalize(join(dirname(page), path)).replace(/\/$/, '')
      );
    });

describe('the links of the documentation', () => {
  it('lead to a file of the repository', () => {
    const pages = files.filter((file) => file.endsWith('.md'));
    expect(pages.length).toBeGreaterThan(50);
    expect(
      pages.flatMap((page) =>
        deadLinks(page, read(page)).map((link) => `${page}: ${link}`)
      )
    ).toEqual([]);
  });

  it('are dead when they go up too few folders, name a lost file or a folder of one machine', () => {
    const dead = ['./specs/01.md', '../lost.md', 'file:///home/README.md'];
    const alive = ['../README.md#top', '../src/', './adr', 'https://a.b/c'];
    const page = [...dead, ...alive].map((link) => `[a](${link})`).join('\n');
    expect(deadLinks('docs/MASTER.md', page)).toEqual(dead);
    expect(
      deadLinks('docs/MASTER.md', '`[a](b.md)`\n```md\n[a](b.md)\n```\n')
    ).toEqual([]);
  });

  it('give a spec the number its title has', () => {
    const labelled = files
      .filter((file) => file.startsWith('docs/') && file.endsWith('.md'))
      .flatMap((page) =>
        [
          ...withoutCode(read(page)).matchAll(/\[Spec (\d+)\]\(([^)\s#]+)/g),
        ].map(([label, number, path]) => ({
          link: `${page}: ${label}`,
          number: Number(number),
          title: /^# .*?Spec (\d+)/m.exec(
            read(join(dirname(page), path!))
          )?.[1],
        }))
      );
    expect(labelled.length).toBeGreaterThan(10);
    expect(
      labelled.filter(({number, title}) => Number(title) !== number)
    ).toEqual([]);
  });
});
