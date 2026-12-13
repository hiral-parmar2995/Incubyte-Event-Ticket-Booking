const memoryStore = new Map<string, string>();

export const safeStorage = {
  getItem(key: string): string | null {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return memoryStore.get(key) ?? null;
    }
  },

  setItem(key: string, value: string): void {
    memoryStore.set(key, value);
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Fallback to in-memory store when storage is restricted in embedded iframes.
    }
  },

  removeItem(key: string): void {
    memoryStore.delete(key);
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Ignore storage restriction errors.
    }
  },
};
