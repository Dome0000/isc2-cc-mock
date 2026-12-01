const memoryStore = new Map<string, string>();

export function safeGetItem(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return memoryStore.get(key) ?? null;
  }
}

export function safeSetItem(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    memoryStore.set(key, value);
  }
}

export function safeRemoveItem(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    memoryStore.delete(key);
  }
}

export function readJsonStorage<T>(key: string, fallback: T): T {
  const raw = safeGetItem(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeJsonStorage<T>(key: string, value: T): void {
  try {
    safeSetItem(key, JSON.stringify(value));
  } catch {
    // ignore serialization issues
  }
}

export const STORAGE_KEYS = {
  theme: 'isc2cc.v1.theme',
  readSections: 'isc2cc.v1.readSections',
  studyPlan: 'isc2cc.v1.studyPlan',
  flashcards: 'isc2cc.v1.flashcards',
  mockHistory: 'isc2cc.v1.mockHistory',
  mockAutosave: 'isc2cc.v1.mockAutosave',
} as const;
