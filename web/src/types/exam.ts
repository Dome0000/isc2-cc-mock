export interface QuestionOption {
  id: string;
  text: string;
}

export interface ExplanationTh {
  correct_reason: string;
  option_explanations: Record<string, string>;
  key_takeaway: string;
  exam_tip?: string;
}

export interface Question {
  id: string;
  domain_id: number;
  domain_name: string;
  subtopic: string;
  concept_key: string;
  difficulty: 'easy' | 'medium' | 'hard' | string;
  question_type: 'single' | 'multiple' | string;
  is_scenario: boolean;
  question: string;
  options: QuestionOption[];
  correct_answers: string[];
  lock_option_order: boolean;
  explanation_th: ExplanationTh;
  tags: string[];
}

export interface QuestionSetMeta {
  schema_version?: string;
  exam?: string;
  outline_version?: string;
  set_id?: string;
  title?: string;
  created_at?: string;
  question_count?: number;
  disclaimer?: string;
  [key: string]: unknown;
}

export interface QuestionSet {
  id: string;
  title: string;
  description: string;
  meta: QuestionSetMeta;
  questions: Question[];
}

export interface MockHistoryEntry {
  id: string;
  timestamp: number;
  setId: string;
  setTitle: string;
  mode: 'exam' | 'practice';
  correct: number;
  total: number;
  percent: number;
  scaledScore: number;
  passed: boolean;
  durationSec: number;
  domainBreakdown: Record<number, { correct: number; total: number }>;
}
