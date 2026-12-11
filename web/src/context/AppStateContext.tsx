import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { MockHistoryEntry } from '../types/exam';
import { readJsonStorage, safeGetItem, safeSetItem, STORAGE_KEYS, writeJsonStorage } from '../utils/storage';

export type ThemeMode = 'light' | 'dark';
export type FlashcardStatus = 'known' | 'unsure';

interface AppStateContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  readSections: Record<string, boolean>;
  toggleSectionRead: (sectionId: string) => void;
  setSectionRead: (sectionId: string, done: boolean) => void;
  studyPlan: Record<string, boolean>;
  toggleStudyPlanWeek: (weekId: string) => void;
  flashcardStatus: Record<string, FlashcardStatus>;
  setFlashcardMark: (cardId: string, status: FlashcardStatus | null) => void;
  resetFlashcards: () => void;
  mockHistory: MockHistoryEntry[];
  recordMockResult: (entry: MockHistoryEntry) => void;
  isSearchOpen: boolean;
  openSearch: () => void;
  closeSearch: () => void;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

function getInitialTheme(): ThemeMode {
  const saved = safeGetItem(STORAGE_KEYS.theme);
  if (saved === 'light' || saved === 'dark') return saved;
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

function applyThemeToDom(theme: ThemeMode): void {
  const root = document.documentElement;
  root.setAttribute('data-theme', theme);
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
}

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [readSections, setReadSections] = useState<Record<string, boolean>>(() => {
    const raw = readJsonStorage<Record<string, boolean>>(STORAGE_KEYS.readSections, {});
    if (raw['5-4-5']) {
      const migrated: Record<string, boolean> = { ...raw };
      if (!migrated['5-4']) migrated['5-4'] = true;
      if (!migrated['5-5']) migrated['5-5'] = true;
      delete migrated['5-4-5'];
      writeJsonStorage(STORAGE_KEYS.readSections, migrated);
      return migrated;
    }
    return raw;
  });
  const [studyPlan, setStudyPlan] = useState<Record<string, boolean>>(() =>
    readJsonStorage<Record<string, boolean>>(STORAGE_KEYS.studyPlan, {}),
  );
  const [flashcardStatus, setFlashcardStatus] = useState<Record<string, FlashcardStatus>>(() =>
    readJsonStorage<Record<string, FlashcardStatus>>(STORAGE_KEYS.flashcards, {}),
  );
  const [mockHistory, setMockHistory] = useState<MockHistoryEntry[]>(() =>
    readJsonStorage<MockHistoryEntry[]>(STORAGE_KEYS.mockHistory, []),
  );
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  useEffect(() => {
    applyThemeToDom(theme);
    safeSetItem(STORAGE_KEYS.theme, theme);
  }, [theme]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const setSectionRead = useCallback((sectionId: string, done: boolean) => {
    setReadSections((prev) => {
      const next = { ...prev };
      if (done) {
        next[sectionId] = true;
      } else {
        delete next[sectionId];
      }
      writeJsonStorage(STORAGE_KEYS.readSections, next);
      return next;
    });
  }, []);

  const toggleSectionRead = useCallback((sectionId: string) => {
    setReadSections((prev) => {
      const next = { ...prev };
      if (next[sectionId]) {
        delete next[sectionId];
      } else {
        next[sectionId] = true;
      }
      writeJsonStorage(STORAGE_KEYS.readSections, next);
      return next;
    });
  }, []);

  const toggleStudyPlanWeek = useCallback((weekId: string) => {
    setStudyPlan((prev) => {
      const next = { ...prev, [weekId]: !prev[weekId] };
      writeJsonStorage(STORAGE_KEYS.studyPlan, next);
      return next;
    });
  }, []);

  const setFlashcardMark = useCallback((cardId: string, status: FlashcardStatus | null) => {
    setFlashcardStatus((prev) => {
      const next = { ...prev };
      if (status === null) {
        delete next[cardId];
      } else {
        next[cardId] = status;
      }
      writeJsonStorage(STORAGE_KEYS.flashcards, next);
      return next;
    });
  }, []);

  const resetFlashcards = useCallback(() => {
    setFlashcardStatus({});
    writeJsonStorage(STORAGE_KEYS.flashcards, {});
  }, []);

  const recordMockResult = useCallback((entry: MockHistoryEntry) => {
    setMockHistory((prev) => {
      const next = [entry, ...prev].slice(0, 20);
      writeJsonStorage(STORAGE_KEYS.mockHistory, next);
      return next;
    });
  }, []);

  const openSearch = useCallback(() => setIsSearchOpen(true), []);
  const closeSearch = useCallback(() => setIsSearchOpen(false), []);

  return (
    <AppStateContext.Provider
      value={{
        theme,
        toggleTheme,
        readSections,
        toggleSectionRead,
        setSectionRead,
        studyPlan,
        toggleStudyPlanWeek,
        flashcardStatus,
        setFlashcardMark,
        resetFlashcards,
        mockHistory,
        recordMockResult,
        isSearchOpen,
        openSearch,
        closeSearch,
      }}
    >
      {children}
    </AppStateContext.Provider>
  );
}

export function useAppState(): AppStateContextValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) {
    throw new Error('useAppState must be used within AppStateProvider');
  }
  return ctx;
}
