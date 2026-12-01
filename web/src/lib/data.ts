import domainsJson from '../generated/domains.json';
import flashcardsJson from '../generated/flashcards.json';
import glossaryJson from '../generated/glossary.json';
import questionSetsJson from '../generated/questionSets.json';
import cheatsheetJson from '../generated/cheatsheet.json';
import referencesJson from '../generated/references.json';
import searchIndexJson from '../generated/searchIndex.json';
import type { QuestionSet } from '../types/exam';

export interface DomainSection {
  id: string;
  title: string;
  html: string;
}

export interface DomainContent {
  id: number;
  title: string;
  weight: number;
  sections: DomainSection[];
}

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

export const domainsData = domainsJson as DomainContent[];
export const flashcardsData = flashcardsJson as FlashcardItem[];
export const glossaryData = glossaryJson as GlossaryItem[];
export const questionSetsData = questionSetsJson as unknown as QuestionSet[];
export const cheatsheetData = cheatsheetJson as CheatsheetContent;
export const referencesData = referencesJson as ReferencesContent;
export const searchIndexData = searchIndexJson as SearchIndexItem[];

export const TOTAL_DOMAIN_SECTIONS = domainsData.reduce(
  (sum, d) => sum + d.sections.length,
  0,
);
