import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { applyTheme, getInitialTheme, persistTheme } from '../utils/theme';

function createMockRoot() {
  const classes = new Set<string>();
  return {
    classList: {
      toggle: (name: string, force?: boolean) => {
        const shouldAdd = force ?? !classes.has(name);
        if (shouldAdd) classes.add(name);
        else classes.delete(name);
        return shouldAdd;
      },
      contains: (name: string) => classes.has(name),
    },
    dataset: {} as Record<string, string>,
    style: { colorScheme: '' },
  };
}

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: vi.fn((key: string) => store.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => {
      store.set(key, value);
    }),
    clear: () => store.clear(),
  };
}

describe('theme utilities', () => {
  const originalWindow = globalThis.window;
  const originalDocument = globalThis.document;
  let mockRoot: ReturnType<typeof createMockRoot>;
  let mockStorage: ReturnType<typeof createMemoryStorage>;

  beforeEach(() => {
    mockRoot = createMockRoot();
    mockStorage = createMemoryStorage();

    vi.stubGlobal('document', { documentElement: mockRoot });
    vi.stubGlobal('window', {
      localStorage: mockStorage,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      vi.stubGlobal('window', originalWindow);
    }
    if (originalDocument === undefined) {
      delete (globalThis as { document?: unknown }).document;
    } else {
      vi.stubGlobal('document', originalDocument);
    }
  });

  it('defaults to light theme when localStorage is unset or invalid', () => {
    expect(getInitialTheme()).toBe('light');

    mockStorage.setItem('filesure-theme', 'invalid-value');
    expect(getInitialTheme()).toBe('light');
  });

  it('restores saved dark or light preference from localStorage', () => {
    mockStorage.setItem('filesure-theme', 'dark');
    expect(getInitialTheme()).toBe('dark');

    mockStorage.setItem('filesure-theme', 'light');
    expect(getInitialTheme()).toBe('light');
  });

  it('handles storage read/write errors gracefully without throwing', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    mockStorage.getItem.mockImplementation(() => {
      throw new Error('storage blocked');
    });
    mockStorage.setItem.mockImplementation(() => {
      throw new Error('quota exceeded');
    });

    expect(getInitialTheme()).toBe('light');
    expect(() => persistTheme('dark')).not.toThrow();
    expect(errorSpy).toHaveBeenCalledTimes(2);
  });

  it('syncs root class, data-theme attribute, and colorScheme in applyTheme', () => {
    applyTheme('dark');
    expect(mockRoot.classList.contains('dark')).toBe(true);
    expect(mockRoot.dataset.theme).toBe('dark');
    expect(mockRoot.style.colorScheme).toBe('dark');

    applyTheme('light');
    expect(mockRoot.classList.contains('dark')).toBe(false);
    expect(mockRoot.dataset.theme).toBe('light');
    expect(mockRoot.style.colorScheme).toBe('light');
  });

  it('persists selected theme under filesure-theme key', () => {
    persistTheme('dark');
    expect(mockStorage.setItem).toHaveBeenCalledWith('filesure-theme', 'dark');

    persistTheme('light');
    expect(mockStorage.setItem).toHaveBeenCalledWith('filesure-theme', 'light');
  });
});
