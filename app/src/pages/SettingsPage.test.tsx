// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { mockOpenExternal, mockDesktop, mockUseConnect } = vi.hoisted(() => {
  const openExternal = vi.fn();
  const desktop = {
    platform: 'win32',
    openExternal: (...args: unknown[]) => openExternal(...args),
  };
  const useConnect = vi.fn(
    (selector: (s: { snapshot: { enabled: boolean; devices: unknown[] }; remote: null }) => unknown) =>
      selector({ snapshot: { enabled: true, devices: [] }, remote: null }),
  );
  return { mockOpenExternal: openExternal, mockDesktop: desktop, mockUseConnect: useConnect };
});

vi.mock('@/desktop', () => ({
  desktop: mockDesktop,
}));

vi.mock('@/config', () => ({
  config: { desktop: true },
}));

vi.mock('@/connect/session', () => ({
  useConnect: mockUseConnect,
}));

vi.mock('@/shell/softwareUpdate', () => ({
  useSoftwareUpdate: () => ({ currentVersion: '1.11.0' }),
}));

vi.mock('@/addons/store', () => ({
  ensureAddonsLoaded: vi.fn().mockResolvedValue(undefined),
  useAddons: (selector: (s: { sources: unknown[]; loaded: boolean }) => unknown) =>
    selector({ sources: [], loaded: true }),
}));

vi.mock('@/party/useParty', () => ({
  useParty: () => ({ code: null }),
}));

import SettingsPage from './SettingsPage';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  mockOpenExternal.mockClear();
  mockUseConnect.mockClear();
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.restoreAllMocks();
});

describe('SettingsPage colophon', () => {
  it('renders Chordly Desktop with its version in the footer, and hides it during search', () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    act(() => {
      root.render(
        <QueryClientProvider client={queryClient}>
          <MemoryRouter>
            <SettingsPage />
          </MemoryRouter>
        </QueryClientProvider>,
      );
    });

    const footer = host.querySelector('footer');
    expect(footer).not.toBeNull();
    expect(footer!.textContent).toContain('Chordly Desktop v1.11.0');
    expect(footer!.textContent).toContain('GitHub');
    expect(footer!.textContent).not.toContain('Developer');
    expect(footer!.textContent).not.toContain('Discord');
    expect(footer!.textContent).not.toContain('Website');
    expect(footer!.textContent).toContain('~YouTube Music & Listen Together Backend');

    const links = Array.from(footer!.querySelectorAll('a'));
    expect(links.map((a) => a.textContent)).toEqual(['GitHub']);
    act(() => links[0]!.click());
    expect(mockOpenExternal).toHaveBeenCalledWith('https://github.com/Callmerev95/Chordly-Desktop');

    const input = host.querySelector('input[aria-label="Search settings"]') as HTMLInputElement;
    act(() => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
      setter.call(input, 'downloads');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(host.querySelector('footer')).toBeNull();
  });

  it('does not show or match Connect to Phone when desktop Connect is disabled', () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    act(() => {
      root.render(
        <QueryClientProvider client={queryClient}>
          <MemoryRouter>
            <SettingsPage />
          </MemoryRouter>
        </QueryClientProvider>,
      );
    });

    expect(host.textContent).not.toContain('Connect to Phone');
    expect(host.querySelector('a[href="/settings/connect"]')).toBeNull();
    expect(mockUseConnect).not.toHaveBeenCalled();

    const input = host.querySelector('input[aria-label="Search settings"]') as HTMLInputElement;
    act(() => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
      setter.call(input, 'connect');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(host.textContent).toContain('No settings match');
    expect(host.textContent).not.toContain('Connect to Phone');
  });
});
