import { describe, it, expect } from 'vitest';
import { THEME_STORAGE_KEY, loadSavedTheme, oppositeTheme, parseTheme, resolveTheme, saveTheme } from './theme';

function fakeStorage(initial: Record<string, string> = {}) {
  const data: Record<string, string> = { ...initial };
  return {
    data,
    getItem: (key: string) => data[key] ?? null,
    setItem: (key: string, value: string) => {
      data[key] = value;
    },
  };
}

const throwingStorage = {
  getItem: (): string | null => {
    throw new Error('SecurityError');
  },
  setItem: () => {
    throw new Error('QuotaExceededError');
  },
};

describe('parseTheme', () => {
  it.each(['light', 'dark'])('accepts %s', (value) => {
    expect(parseTheme(value)).toBe(value);
  });

  it.each(['Dark', 'system', '', null, 1])('rejects %j', (value) => {
    expect(parseTheme(value)).toBeNull();
  });
});

describe('resolveTheme', () => {
  it('follows the system when nothing is saved', () => {
    expect(resolveTheme(null, true)).toBe('dark');
    expect(resolveTheme(null, false)).toBe('light');
  });

  it('prefers the saved choice over the system', () => {
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
  });
});

describe('oppositeTheme', () => {
  it('switches between light and dark', () => {
    expect(oppositeTheme('light')).toBe('dark');
    expect(oppositeTheme('dark')).toBe('light');
  });
});

describe('loadSavedTheme', () => {
  it('reads a saved theme', () => {
    expect(loadSavedTheme(fakeStorage({ [THEME_STORAGE_KEY]: 'dark' }))).toBe('dark');
  });

  it('ignores a missing or unknown value', () => {
    expect(loadSavedTheme(fakeStorage())).toBeNull();
    expect(loadSavedTheme(fakeStorage({ [THEME_STORAGE_KEY]: 'purple' }))).toBeNull();
  });

  it('returns null when storage is unavailable or throws', () => {
    expect(loadSavedTheme(null)).toBeNull();
    expect(loadSavedTheme(throwingStorage)).toBeNull();
  });
});

describe('saveTheme', () => {
  it('writes the theme so it can be read back', () => {
    const storage = fakeStorage();

    saveTheme(storage, 'dark');

    expect(loadSavedTheme(storage)).toBe('dark');
  });

  it('does not throw when storage is unavailable or full', () => {
    expect(() => saveTheme(null, 'dark')).not.toThrow();
    expect(() => saveTheme(throwingStorage, 'dark')).not.toThrow();
  });
});
