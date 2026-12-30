// @vitest-environment happy-dom
import {afterEach, beforeEach, expect, it, vi} from 'vitest';

import {now, setUpPage, settle} from './workbench-page.js';

beforeEach(setUpPage);
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

it.each([
  ['settle', settle],
  ['now', now],
])(
  '%s stops a test that is over once the page of the next one is set up',
  async (_name, wait) => {
    const over = wait();
    await setUpPage();
    await expect(over).rejects.toThrow('This test is over');
    await wait();
  }
);
