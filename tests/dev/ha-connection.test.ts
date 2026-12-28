// @vitest-environment happy-dom
/** Which login the workbench takes when its page opens: the redirect back, the saved token, or the OAuth tokens. */
import {
  createConnection,
  getAuth,
  getConfig,
  getUser,
} from 'home-assistant-js-websocket';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import {
  disconnectHA,
  getHaAuth,
  getHaConnection,
  tryAutoReconnect,
} from '../../dev/modules/ha-connection.js';

vi.mock('home-assistant-js-websocket', () => ({
  ERR_HASS_HOST_REQUIRED: 4,
  createConnection: vi.fn(),
  getAuth: vi.fn(),
  getConfig: vi.fn(),
  getUser: vi.fn(),
  subscribeEntities: vi.fn(() => vi.fn()),
  subscribeServices: vi.fn(() => vi.fn()),
}));

const HOUSE = 'http://house.test:8123';
const OAUTH = {accessToken: 'from-oauth'};
const connection = {
  close: vi.fn(),
  sendMessagePromise: () => Promise.resolve([]),
};

/** Opens the page with `saved` in its storage, and waits past the delay of every login. */
async function openPage(saved: Record<string, string>): Promise<void> {
  for (const [key, value] of Object.entries(saved))
    localStorage.setItem(key, value);
  tryAutoReconnect(vi.fn());
  await vi.advanceTimersByTimeAsync(200);
}

const askedOAuthOf = () =>
  vi
    .mocked(getAuth)
    .mock.calls.map(([options]) => (options as {hassUrl: string}).hassUrl);

describe('workbench — login on page open', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    document.body.innerHTML = `
      <div id="connect-modal"></div>
      <input id="ha-url" /><input id="ha-token" />
      <span id="ha-dot"></span><span id="ha-status-text"></span>
      <span id="badge-mode"></span>
      <button id="btn-refresh"></button>
      <button id="btn-disconnect"></button>
      <button id="btn-connect-panel"></button>
      <button id="btn-connect-toolbar"></button>
      <h2></h2><div id="scenario-list"></div><div id="live-mode-note"></div>
    `;
    vi.mocked(createConnection).mockResolvedValue(connection as never);
    vi.mocked(getAuth).mockResolvedValue(OAUTH as never);
    vi.mocked(getUser).mockResolvedValue({name: 'Testeur'} as never);
    vi.mocked(getConfig).mockResolvedValue({} as never);
  });

  afterEach(() => {
    disconnectHA(vi.fn());
    vi.useRealTimers();
    vi.clearAllMocks();
    localStorage.clear();
    window.history.replaceState({}, '', '/');
    document.body.replaceChildren();
  });

  it('a saved long-lived token logs in with it, OAuth tokens or not', async () => {
    await openPage({hassUrl: HOUSE, hassToken: 'long-lived', hassTokens: '{}'});
    expect(getAuth).not.toHaveBeenCalled();
    expect(createConnection).toHaveBeenCalledOnce();
    expect(getHaAuth()).toMatchObject({
      accessToken: 'long-lived',
      data: {hassUrl: HOUSE},
    });
    expect(getHaConnection()).toBe(connection);
  });

  it('saved OAuth tokens alone log in through OAuth', async () => {
    await openPage({hassUrl: HOUSE, hassTokens: '{}'});
    expect(askedOAuthOf()).toEqual([HOUSE]);
    expect(createConnection).toHaveBeenCalledExactlyOnceWith({auth: OAUTH});
    expect(getHaAuth()).toBe(OAUTH);
    expect(getHaConnection()).toBe(connection);
  });

  it('a redirect back finishes its own login, on the house it names, and leaves a clean address', async () => {
    const state = btoa(JSON.stringify({hassUrl: HOUSE}));
    window.history.replaceState({}, '', `/?auth_callback=1&state=${state}`);
    await openPage({hassUrl: 'http://other.test', hassToken: 'long-lived'});
    expect(askedOAuthOf()).toEqual([HOUSE]);
    expect(getHaAuth()).toBe(OAUTH);
    expect(getHaConnection()).toBe(connection);
    expect(localStorage.getItem('hassUrl')).toBe(HOUSE);
    expect(window.location.search).toBe('');
  });

  it.each([
    ['nothing', {}],
    ['a house without credentials', {hassUrl: HOUSE}],
    ['credentials without a house', {hassToken: 'long-lived'}],
  ])('%s saved: no login is tried', async (_what, saved) => {
    await openPage(saved);
    expect(getAuth).not.toHaveBeenCalled();
    expect(createConnection).not.toHaveBeenCalled();
  });

  it('a refused OAuth login opens the connection dialog and connects to nothing', async () => {
    vi.mocked(getAuth).mockRejectedValue(new Error('expired'));
    await openPage({hassUrl: HOUSE, hassTokens: '{}'});
    expect(getHaConnection()).toBeNull();
    expect(
      document.getElementById('connect-modal')!.classList.contains('open')
    ).toBe(true);
  });
});
