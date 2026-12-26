import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { installExtensionFetchRule } from '../lib/rules';
import { activeIdentity, signedFetch } from '../lib/ytAuth';
import { ytFetch } from '../lib/ytFetch';

vi.mock('../lib/rules', () => ({
  installExtensionFetchRule: vi.fn(async () => undefined),
}));

vi.mock('../lib/ytAuth', () => ({
  activeIdentity: vi.fn(async () => ({ authUser: '1', pageId: null })),
  signedFetch: vi.fn(async () => new Response('{"ok":true}', { headers: { 'content-type': 'application/json' } })),
  SignedOutError: class SignedOutError extends Error {
    readonly code = 'unauthenticated';
  },
}));

const signedFetchMock = vi.mocked(signedFetch);
const activeIdentityMock = vi.mocked(activeIdentity);
const ruleMock = vi.mocked(installExtensionFetchRule);

beforeEach(() => {
  signedFetchMock.mockClear();
  activeIdentityMock.mockClear();
  ruleMock.mockClear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('ytFetch bridge', () => {
  it('keeps signed history stats on GET and signs them for YouTube Music', async () => {
    const response = await ytFetch({
      url: 'https://s.youtube.com/api/stats/watchtime?docid=video',
      method: 'GET',
      auth: true,
      headers: { Cookie: 'leak', 'X-Goog-AuthUser': '9', 'X-Trace': 'keep' },
    });

    expect(response).toMatchObject({ status: 200, body: '{"ok":true}', bodyEncoding: 'text' });
    expect(activeIdentityMock).toHaveBeenCalled();
    const [url, init, identity, signAs] = signedFetchMock.mock.calls[0] as unknown as [
      string,
      { method?: string; headers?: Record<string, string> },
      { authUser: string; pageId: string | null },
      string | undefined,
    ];
    expect(url).toBe('https://s.youtube.com/api/stats/watchtime?docid=video');
    expect(init.method).toBe('GET');
    expect(init.headers).toEqual({ 'X-Trace': 'keep' });
    expect(identity).toEqual({ authUser: '1', pageId: null });
    expect(signAs).toBe('https://music.youtube.com');
  });

  it('rejects off-host requests and non-GET history stats', async () => {
    await expect(ytFetch({ url: 'https://example.com/youtubei/v1/browse', auth: true })).rejects.toMatchObject({
      code: 'forbidden',
    });
    await expect(
      ytFetch({ url: 'https://s.youtube.com/api/stats/watchtime', method: 'POST', auth: true }),
    ).rejects.toMatchObject({ code: 'forbidden' });
    await expect(ytFetch({ url: 'https://example.com/api/jnn/x' })).rejects.toMatchObject({ code: 'forbidden' });
    expect(signedFetchMock).not.toHaveBeenCalled();
  });

  it('keeps anonymous fetch limited to BotGuard and omits credentials', async () => {
    const fetchMock = vi.fn(async () => new Response('ok', { headers: { 'content-type': 'text/plain' } }));
    vi.stubGlobal('fetch', fetchMock);

    const response = await ytFetch({ url: 'https://www.youtube.com/api/jnn/v1/Create', method: 'POST', body: 'x' });
    expect(response).toMatchObject({ status: 200, body: 'ok', bodyEncoding: 'text' });
    expect(ruleMock).toHaveBeenCalled();
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(init.credentials).toBe('omit');
  });
});
