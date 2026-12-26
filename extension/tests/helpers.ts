import { vi } from 'vitest';

export interface BrowserOptions {
  version?: string;
  extensionId?: string;
  cookies?: Record<string, string>;
  storage?: Record<string, unknown>;
  grantedOrigins?: string[];
}

export function installBrowser(options: BrowserOptions = {}) {
  const extensionId = options.extensionId ?? 'chordly-test';
  const cookies = new Map(Object.entries(options.cookies ?? {}));
  const data = new Map<string, unknown>(Object.entries(options.storage ?? {}));
  const granted = new Set(options.grantedOrigins ?? []);

  const get = vi.fn(async (keys?: string | string[] | Record<string, unknown> | null) => {
    if (keys == null) return Object.fromEntries(data);
    if (typeof keys === 'string') return data.has(keys) ? { [keys]: data.get(keys) } : {};
    if (Array.isArray(keys)) {
      return Object.fromEntries(keys.filter((key) => data.has(key)).map((key) => [key, data.get(key)]));
    }
    return Object.fromEntries(Object.keys(keys).map((key) => [key, data.has(key) ? data.get(key) : keys[key]]));
  });

  const browser = {
    runtime: {
      id: extensionId,
      getURL: (path: string) => `chrome-extension://${extensionId}${path.startsWith('/') ? '' : '/'}${path}`,
      getManifest: () => ({ version: options.version ?? '0.4.4' }),
    },
    cookies: {
      get: vi.fn(async ({ name }: { name?: string }) => {
        if (name) {
          const value = cookies.get(name);
          return value === undefined ? null : { name, value, domain: '.youtube.com' };
        }
        return [...cookies.entries()].map(([key, value]) => ({ name: key, value, domain: '.youtube.com' }));
      }),
      onChanged: { addListener: vi.fn(), removeListener: vi.fn() },
    },
    storage: {
      local: {
        get,
        set: vi.fn(async (items: Record<string, unknown>) => {
          for (const [key, value] of Object.entries(items)) data.set(key, value);
        }),
        remove: vi.fn(async (keys: string | string[]) => {
          for (const key of Array.isArray(keys) ? keys : [keys]) data.delete(key);
        }),
        clear: vi.fn(async () => data.clear()),
      },
      onChanged: { addListener: vi.fn(), removeListener: vi.fn() },
    },
    declarativeNetRequest: {
      updateDynamicRules: vi.fn(async () => undefined),
      updateSessionRules: vi.fn(async () => undefined),
    },
    permissions: {
      contains: vi.fn(async ({ origins }: { origins: string[] }) =>
        origins.every((pattern) => granted.has(pattern.replace(/\/\*$/, ''))),
      ),
      request: vi.fn(async () => true),
    },
    tabs: {
      create: vi.fn(async ({ url }: { url: string }) => ({ id: 1, url })),
      query: vi.fn(async () => []),
      remove: vi.fn(async () => undefined),
    },
    scripting: {
      executeScript: vi.fn(async () => [{ result: '' }]),
    },
  };

  vi.stubGlobal('browser', browser);
  return { browser, data, cookies, granted, extensionId };
}
