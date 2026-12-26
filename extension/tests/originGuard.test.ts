import { describe, expect, it } from 'vitest';
import { createOriginGuard, originOf } from '../lib/originGuard';

const own = 'chrome-extension://chordly-ext';
const guard = createOriginGuard(
  ['https://web-player.chordly.my.id', 'http://localhost:5173'],
  own,
  'chordly-ext',
);

describe('content-script origin guard', () => {
  it('accepts only chordly and localhost dev origins', () => {
    expect(guard({ origin: 'https://web-player.chordly.my.id' })).toBe(true);
    expect(guard({ url: 'https://web-player.chordly.my.id/library' })).toBe(true);
    expect(guard({ origin: 'http://localhost:5173' })).toBe(true);
    expect(guard({ url: 'http://localhost:5173/player' })).toBe(true);
    expect(guard({ origin: 'https://example.com' })).toBe(false);
    expect(guard({ origin: 'http://localhost:5174' })).toBe(false);
    expect(guard({})).toBe(false);
  });

  it('accepts its own extension page only with the matching extension id', () => {
    expect(guard({ origin: own, id: 'chordly-ext' })).toBe(true);
    expect(guard({ origin: own, id: 'other' })).toBe(false);
    expect(guard({ origin: own })).toBe(false);
  });

  it('falls back from origin to url safely', () => {
    expect(originOf({ origin: 'https://web-player.chordly.my.id' })).toBe('https://web-player.chordly.my.id');
    expect(originOf({ url: 'https://web-player.chordly.my.id/x' })).toBe('https://web-player.chordly.my.id');
    expect(originOf({ url: 'not a url' })).toBeNull();
  });
});
