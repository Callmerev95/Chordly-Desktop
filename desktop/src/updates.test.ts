import { beforeEach, describe, expect, it, vi } from 'vitest';

const netFetch = vi.hoisted(() => vi.fn());

vi.mock('electron', () => ({
  app: {
    getVersion: () => '1.9.8',
    getPath: () => '/tmp/chordly-test',
    isPackaged: false,
  },
  BrowserWindow: class {},
  ipcMain: { handle: () => {}, on: () => {} },
  net: { fetch: netFetch },
  session: { defaultSession: {} },
  shell: { openPath: vi.fn(), showItemInFolder: vi.fn() },
}));

const { checkForUpdate } = await import('./updates');
const { LATEST_RELEASE_API } = await import('./updateRelease');

describe('update check when the repository has no release', () => {
  beforeEach(() => {
    netFetch.mockReset();
  });

  it('handles the GitHub 404 without throwing or retrying', async () => {
    netFetch.mockResolvedValue(new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 }));

    await expect(checkForUpdate()).resolves.toBeUndefined();
    expect(netFetch).toHaveBeenCalledTimes(1);
    expect(netFetch).toHaveBeenCalledWith(
      LATEST_RELEASE_API,
      expect.objectContaining({ cache: 'no-store' }),
    );
  });
});
