import { describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  handle: vi.fn(),
  constructed: vi.fn(),
  started: vi.fn(),
}));

vi.mock('electron', () => ({
  ipcMain: { handle: mocks.handle },
}));

vi.mock('./manager', () => ({
  ConnectManager: class {
    constructor() {
      mocks.constructed();
    }
    start() {
      mocks.started();
    }
  },
}));

const { serveConnect } = await import('./ipc');

describe('Connect IPC when Connect is disabled', () => {
  it('registers no handlers and does not start the manager', () => {
    const manager = serveConnect(() => null, () => true);
    expect(manager).toBeNull();
    expect(mocks.constructed).not.toHaveBeenCalled();
    expect(mocks.started).not.toHaveBeenCalled();
    expect(mocks.handle).not.toHaveBeenCalled();
  });
});
