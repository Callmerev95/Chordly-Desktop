import { describe, expect, it, vi } from 'vitest';

const exposed = vi.hoisted(() => [] as { name: string; api: Record<string, unknown> }[]);

vi.mock('electron', () => ({
  contextBridge: {
    exposeInMainWorld: vi.fn((name: string, api: Record<string, unknown>) => exposed.push({ name, api })),
  },
  ipcRenderer: {
    invoke: vi.fn(),
    on: vi.fn(),
    removeListener: vi.fn(),
  },
}));

(globalThis as { window?: unknown }).window = { addEventListener: vi.fn() };
(globalThis as { location?: unknown }).location = { origin: 'app://bitchord' };

await import('./preload');

describe('desktop preload when Connect is disabled', () => {
  it('does not expose the Connect API to the renderer', () => {
    const bridge = exposed.find((entry) => entry.name === 'bitchordDesktop');
    expect(bridge).toBeDefined();
    expect('connect' in bridge!.api).toBe(false);
  });
});
