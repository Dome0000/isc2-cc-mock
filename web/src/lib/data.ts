import domainsMetaJson from '../generated/domainsMeta.json';
import type { QuestionSet } from '../types/exam';

export interface DomainSectionMeta {
  id: string;
  sectionId: string;
  title: string;
  estimatedMinutes: number;
}

export interface DomainMetaEntry {
  id: number;
  title: string;
  weight: number;
  estimatedMinutes: number;
  sections: DomainSectionMeta[];
}

export type SectionBlock =
  | {
      type: 'html';
      html: string;
    }
  | {
      type: 'widget';
      widgetId: string;
      config?: Record<string, unknown>;
      fallbackHtml?: string;
    };

export interface DomainSection {
  id: string;
  sectionId?: string;
  title: string;
  estimatedMinutes?: number;
  html: string;
  blocks?: SectionBlock[];
}

export interface DomainContent {
  id: number;
  title: string;
  weight: number;
  estimatedMinutes?: number;
  sections: DomainSection[];
}

export type DomainData = DomainContent;

export interface FlashcardItem {
  id: string;
  domain: number;
  subtopic: string;
  front: string;
  back: string;
}

export interface GlossaryItem {
  term: string;
  th: string;
  def: string;
  domain: number;
  letter: string;
}

export interface CheatsheetSection {
  id: string;
  title: string;
  html: string;
}

export interface CheatsheetContent {
  title: string;
  lead: string;
  html: string;
  sections: CheatsheetSection[];
}

export interface ReferencesContent {
  title: string;
  lead: string;
  html: string;
}

export interface SearchIndexItem {
  id: string;
  kind: 'domain' | 'glossary' | 'flashcard';
  domain_id: number;
  title: string;
  subtitle: string;
  text: string;
  route: string;
}

export type SearchEntry = SearchIndexItem;

/** Lightweight metadata (~4 KB) bundled synchronously for sidebar/dashboard/TOC shell. */
export const domainsMeta = domainsMetaJson as DomainMetaEntry[];

export const TOTAL_DOMAIN_SECTIONS = domainsMeta.reduce(
  (sum, d) => sum + d.sections.length,
  0,
);

const domainCache = new Map<number, Promise<DomainContent>>();
let questionSetsPromise: Promise<QuestionSet[]> | null = null;
let searchIndexPromise: Promise<SearchIndexItem[]> | null = null;
let glossaryPromise: Promise<GlossaryItem[]> | null = null;
let flashcardsPromise: Promise<FlashcardItem[]> | null = null;
let cheatsheetPromise: Promise<CheatsheetContent> | null = null;
let referencesPromise: Promise<ReferencesContent> | null = null;

/** Lazy-load full HTML + widget blocks for a single domain (1..5). */
export function loadDomain(id: number): Promise<DomainContent> {
  const domainId = Math.min(5, Math.max(1, Math.trunc(id) || 1));
  const cached = domainCache.get(domainId);
  if (cached) return cached;

  let promise: Promise<DomainContent>;
  switch (domainId) {
    case 1:
      promise = import('../generated/domains/domain-1.json').then(
        (m) => m.default as DomainContent,
      );
      break;
    case 2:
      promise = import('../generated/domains/domain-2.json').then(
        (m) => m.default as DomainContent,
      );
      break;
    case 3:
      promise = import('../generated/domains/domain-3.json').then(
        (m) => m.default as DomainContent,
      );
      break;
    case 4:
      promise = import('../generated/domains/domain-4.json').then(
        (m) => m.default as DomainContent,
      );
      break;
    case 5:
    default:
      promise = import('../generated/domains/domain-5.json').then(
        (m) => m.default as DomainContent,
      );
      break;
  }

  domainCache.set(domainId, promise);
  return promise;
}

/** Lazy-load all question sets (~1.24 MB) on demand for Mock Exam, Quiz & Inline Checks. */
export function loadQuestionSets(): Promise<QuestionSet[]> {
  if (!questionSetsPromise) {
    questionSetsPromise = import('../generated/questionSets.json').then(
      (m) => m.default as unknown as QuestionSet[],
    );
  }
  return questionSetsPromise;
}

/** Lazy-load unified search index (~560 KB) only when SearchModal opens. */
export function loadSearchIndex(): Promise<SearchIndexItem[]> {
  if (!searchIndexPromise) {
    searchIndexPromise = import('../generated/searchIndex.json').then(
      (m) => m.default as SearchIndexItem[],
    );
  }
  return searchIndexPromise;
}

/** Lazy-load glossary terms for GlossaryPage & DomainReaderPage inline popovers. */
export function loadGlossary(): Promise<GlossaryItem[]> {
  if (!glossaryPromise) {
    glossaryPromise = import('../generated/glossary.json').then(
      (m) => m.default as GlossaryItem[],
    );
  }
  return glossaryPromise;
}

/** Lazy-load flashcards deck for FlashcardsPage. */
export function loadFlashcards(): Promise<FlashcardItem[]> {
  if (!flashcardsPromise) {
    flashcardsPromise = import('../generated/flashcards.json').then(
      (m) => m.default as FlashcardItem[],
    );
  }
  return flashcardsPromise;
}

/** Lazy-load printable cheatsheet for CheatSheetPage. */
export function loadCheatsheet(): Promise<CheatsheetContent> {
  if (!cheatsheetPromise) {
    cheatsheetPromise = import('../generated/cheatsheet.json').then(
      (m) => m.default as CheatsheetContent,
    );
  }
  return cheatsheetPromise;
}

/** Lazy-load references content for ReferencesPage. */
export function loadReferences(): Promise<ReferencesContent> {
  if (!referencesPromise) {
    referencesPromise = import('../generated/references.json').then(
      (m) => m.default as ReferencesContent,
    );
  }
  return referencesPromise;
}
