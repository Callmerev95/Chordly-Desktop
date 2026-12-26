// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({
  snapshot: vi.fn(async () => null),
  set: vi.fn(async () => null),
  pair: vi.fn(async () => {}),
  cancelPairing: vi.fn(async () => {}),
  forget: vi.fn(async () => {}),
  rescan: vi.fn(async () => {}),
  send: vi.fn(async () => false),
  onEvent: vi.fn(() => () => {}),
}));

vi.mock('@/desktop', () => ({
  desktop: { platform: 'win32', connect: api },
}));

vi.mock('@/addons/store', () => ({
  addonName: (s: { label: string }) => s.label,
  addonsEditor: { update: vi.fn() },
  duplicateOf: () => false,
  ensureAddonsLoaded: vi.fn(async () => {}),
  identifyAddon: vi.fn(),
  useAddons: (selector: (s: { sources: unknown[] }) => unknown) => selector({ sources: [] }),
}));

vi.mock('@/data/music/queries', () => ({
  applyRemoteLike: vi.fn(),
  onLocalLike: () => () => {},
  prefetchPageData: vi.fn(),
}));

vi.mock('@/lyrics/repository', () => ({
  setPeerLyrics: vi.fn(),
  sharedResult: vi.fn(),
}));

vi.mock('@/skeletons/PageSkeletons', () => ({
  AlbumSkeleton: () => null,
  ArtistSkeleton: () => null,
  HomeSkeleton: () => null,
  NewSkeleton: () => null,
  PlainSkeleton: () => null,
  PlaylistSkeleton: () => null,
  SearchSkeleton: () => null,
}));

vi.mock('@/pages/IntegrationSettings', () => ({
  Toggle: () => null,
}));

const {
  connectAvailable,
  pairWith,
  rescan,
  setConnect,
  startConnect,
  useConnect,
} = await import('./session');
const { DevicesButton } = await import('./DevicesButton');
const { default: ConnectSettingsPage } = await import('@/pages/ConnectSettingsPage');
const { pages } = await import('@/pageRegistry');

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  vi.clearAllMocks();
  useConnect.setState({
    snapshot: { enabled: true, name: 'Desktop', form: 'desktop', devices: [], pairing: null },
    remote: null,
  });
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  useConnect.setState({ snapshot: null, remote: null });
});

describe('Connect disabled on desktop', () => {
  it('does not call the Connect API or start the renderer session', async () => {
    expect(connectAvailable()).toBe(false);

    const stop = startConnect();
    await setConnect({ enabled: true });
    await pairWith('phone-1');
    await rescan();

    expect(api.snapshot).not.toHaveBeenCalled();
    expect(api.onEvent).not.toHaveBeenCalled();
    expect(api.set).not.toHaveBeenCalled();
    expect(api.pair).not.toHaveBeenCalled();
    expect(api.rescan).not.toHaveBeenCalled();
    stop();
  });

  it('hides the player devices button even if a snapshot says enabled', () => {
    act(() => {
      root.render(<DevicesButton className="test" />);
    });
    expect(host.innerHTML).toBe('');
  });

  it('does not register the Connect settings route', () => {
    expect(pages.some((page) => page.path === '/settings/connect')).toBe(false);
    expect(pages.some((page) => page.path === '/settings')).toBe(true);
  });

  it('redirects a direct Connect settings page visit back to settings', () => {
    act(() => {
      root.render(
        <MemoryRouter initialEntries={['/settings/connect']}>
          <Routes>
            <Route path="/settings/connect" element={<ConnectSettingsPage />} />
            <Route path="/settings" element={<div id="settings-target">Settings</div>} />
          </Routes>
        </MemoryRouter>,
      );
    });

    expect(host.querySelector('#settings-target')).not.toBeNull();
    expect(api.rescan).not.toHaveBeenCalled();
    expect(api.snapshot).not.toHaveBeenCalled();
  });
});
