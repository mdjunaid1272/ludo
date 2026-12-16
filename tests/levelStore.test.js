import { describe, expect, it } from 'vitest';
import { createLevelStore } from '../src/config/levelStore.js';

const memory = (start = {}) => {
  const data = { ...start };
  return { getItem: (k) => data[k] ?? null, setItem: (k, v) => (data[k] = String(v)) };
};

describe('the player level', () => {
  it('starts at 1 and goes up one for every win', () => {
    const store = createLevelStore(() => memory());
    expect(store.level()).toBe(1);
  });

  it('is remembered on the device', () => {
    const storage = memory();
    const first = createLevelStore(() => storage);
    expect(first.addWin()).toBe(2);
    expect(first.addWin()).toBe(3);
    expect(createLevelStore(() => storage).level()).toBe(3);
  });

  it('ignores a broken saved value, and works without storage', () => {
    for (const text of ['nonsense', '{"wins":-4}', '{"wins":"9"}']) {
      expect(createLevelStore(() => memory({ 'ludo.level.v1': text })).level()).toBe(1);
    }
    const none = createLevelStore(() => {
      throw new Error('blocked');
    });
    expect(none.addWin()).toBe(2);
    expect(none.level()).toBe(2);
  });
});
