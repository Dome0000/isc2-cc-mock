import { DOMAINS_META } from '../constants/domains';
import type { ExplanationTh, Question, QuestionOption, QuestionSet } from '../types/exam';

/**
 * Cryptographically unbiased Fisher-Yates shuffle.
 */
export function cryptoShuffle<T>(items: readonly T[]): T[] {
  const arr = [...items];
  const getRandomInt = (maxExclusive: number): number => {
    if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
      const buf = new Uint32Array(1);
      const limit = Math.floor(0xffffffff / maxExclusive) * maxExclusive;
      let val = 0;
      do {
        window.crypto.getRandomValues(buf);
        val = buf[0];
      } while (val >= limit);
      return val % maxExclusive;
    }
    return Math.floor(Math.random() * maxExclusive);
  };

  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = getRandomInt(i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/**
 * All-or-nothing scoring comparing option IDs regardless of order.
 */
export function isQuestionCorrect(question: Question, selectedIds: string[]): boolean {
  const expected = new Set(question.correct_answers);
  const actual = new Set(selectedIds);
  if (expected.size === 0 || expected.size !== actual.size) return false;
  for (const id of expected) {
    if (!actual.has(id)) return false;
  }
  return true;
}

/**
 * Approximate linear 0-1000 scale score (NOT an official CAT score).
 */
export function computeScaledScore(correct: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((correct / total) * 1000);
}

/**
 * Builds a weighted 100-question mix across all available sets matching
 * ISC2 CC domain weights: D1=24, D2=17, D3=20, D4=22, D5=17.
 */
export function buildWeightedMix(sets: QuestionSet[], targetTotal = 100): Question[] {
  const poolByDomain = new Map<number, Question[]>();
  for (const d of DOMAINS_META) {
    poolByDomain.set(d.id, []);
  }

  const seenIds = new Set<string>();
  const seenConcepts = new Set<string>();

  for (const set of sets) {
    for (const q of set.questions) {
      if (seenIds.has(q.id)) continue;
      seenIds.add(q.id);
      const list = poolByDomain.get(q.domain_id);
      if (list) {
        list.push(q);
      }
    }
  }

  const selected: Question[] = [];
  const usedIds = new Set<string>();

  for (const domain of DOMAINS_META) {
    const quota = Math.round((domain.targetQuestions100 / 100) * targetTotal);
    const candidates = cryptoShuffle(poolByDomain.get(domain.id) ?? []);
    const picked: Question[] = [];

    // Prefer unique concept_key first
    for (const q of candidates) {
      if (picked.length >= quota) break;
      if (q.concept_key && seenConcepts.has(q.concept_key)) continue;
      picked.push(q);
      usedIds.add(q.id);
      if (q.concept_key) seenConcepts.add(q.concept_key);
    }

    // Fill remainder from same domain if needed
    for (const q of candidates) {
      if (picked.length >= quota) break;
      if (usedIds.has(q.id)) continue;
      picked.push(q);
      usedIds.add(q.id);
    }

    selected.push(...picked);
  }

  // Top up if any domain was short
  if (selected.length < targetTotal) {
    const remaining = cryptoShuffle(
      sets.flatMap((s) => s.questions).filter((q) => !usedIds.has(q.id)),
    );
    for (const q of remaining) {
      if (selected.length >= targetTotal) break;
      selected.push(q);
      usedIds.add(q.id);
    }
  }

  return cryptoShuffle(selected).slice(0, targetTotal);
}

/**
 * Normalizes raw JSON imported by the user (supports both { meta, questions } and [...]).
 */
export function parseImportedJson(
  rawText: string,
  fallbackTitle = 'ชุดข้อสอบนำเข้า (Custom JSON)',
): { title: string; questions: Question[] } {
  const parsed = JSON.parse(rawText) as unknown;
  let title = fallbackTitle;
  let rawItems: unknown[] = [];

  if (Array.isArray(parsed)) {
    rawItems = parsed;
  } else if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    if (obj.meta && typeof obj.meta === 'object') {
      const metaTitle = (obj.meta as Record<string, unknown>).title;
      if (typeof metaTitle === 'string' && metaTitle.trim()) {
        title = metaTitle.trim();
      }
    }
    if (Array.isArray(obj.questions)) {
      rawItems = obj.questions;
    } else {
      throw new Error('JSON ต้องมีฟิลด์ "questions" เป็น array หรือเป็น array ของคำถามโดยตรง');
    }
  } else {
    throw new Error('รูปแบบ JSON ไม่ถูกต้อง');
  }

  const questions: Question[] = rawItems.map((item, idx) => {
    if (!item || typeof item !== 'object') {
      throw new Error(`ข้อที่ ${idx + 1} ไม่ใช่ object`);
    }
    const r = item as Record<string, unknown>;
    const id = String(r.id ?? `CUSTOM-${idx + 1}`);
    const domainId = Number(r.domain_id ?? r.domain ?? 1);
    const domainMeta = DOMAINS_META.find((d) => d.id === domainId) ?? DOMAINS_META[0];
    const questionText = String(r.question ?? r.stem ?? '').trim();
    if (!questionText) {
      throw new Error(`ข้อ ${id} ไม่มีข้อความคำถาม (question/stem)`);
    }

    const rawOptions = Array.isArray(r.options) ? r.options : [];
    const options: QuestionOption[] = rawOptions.map((opt, optIdx) => {
      if (opt && typeof opt === 'object') {
        const o = opt as Record<string, unknown>;
        return {
          id: String(o.id ?? `o${optIdx + 1}`),
          text: String(o.text ?? ''),
        };
      }
      return { id: `o${optIdx + 1}`, text: String(opt ?? '') };
    });

    const rawCorrect = r.correct_answers ?? r.answer ?? [];
    const correctAnswers = Array.isArray(rawCorrect)
      ? rawCorrect.map((x) => String(x))
      : [String(rawCorrect)];

    const rawExplain = (r.explanation_th ?? r.explain_th ?? {}) as Record<string, unknown>;
    const explanationTh: ExplanationTh = {
      correct_reason: String(rawExplain.correct_reason ?? 'ไม่มีคำอธิบายเพิ่มเติม'),
      option_explanations:
        rawExplain.option_explanations && typeof rawExplain.option_explanations === 'object'
          ? (rawExplain.option_explanations as Record<string, string>)
          : {},
      key_takeaway: String(rawExplain.key_takeaway ?? ''),
      exam_tip: typeof rawExplain.exam_tip === 'string' ? rawExplain.exam_tip : undefined,
    };

    const questionType =
      typeof r.question_type === 'string'
        ? r.question_type
        : correctAnswers.length > 1
          ? 'multiple'
          : 'single';

    return {
      id,
      domain_id: domainMeta.id,
      domain_name: String(r.domain_name ?? domainMeta.name),
      subtopic: String(r.subtopic ?? 'General'),
      concept_key: String(r.concept_key ?? id),
      difficulty: String(r.difficulty ?? 'medium'),
      question_type: questionType,
      is_scenario: Boolean(r.is_scenario ?? r.scenario ?? false),
      question: questionText,
      options,
      correct_answers: correctAnswers,
      lock_option_order: Boolean(r.lock_option_order ?? false),
      explanation_th: explanationTh,
      tags: Array.isArray(r.tags) ? r.tags.map((t) => String(t)) : [],
    };
  });

  if (questions.length === 0) {
    throw new Error('ไม่พบข้อสอบในไฟล์ JSON');
  }

  return { title, questions };
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hrs > 0) return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  return `${pad(mins)}:${pad(secs)}`;
}

export function downloadBlob(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function escapeCsvCell(val: string): string {
  const safe = val.replace(/"/g, '""');
  return `"${safe}"`;
}

export function exportExamCsv(
  setTitle: string,
  questions: Question[],
  answers: Record<string, string[]>,
): void {
  const headers = [
    'No',
    'Question ID',
    'Domain',
    'Subtopic',
    'Difficulty',
    'Result',
    'Your Answer IDs',
    'Correct Answer IDs',
    'Question',
    'Key Takeaway',
  ];

  const rows = questions.map((q, idx) => {
    const selected = answers[q.id] ?? [];
    const ok = isQuestionCorrect(q, selected);
    return [
      String(idx + 1),
      q.id,
      `D${q.domain_id} ${q.domain_name}`,
      q.subtopic,
      q.difficulty,
      ok ? 'CORRECT' : selected.length === 0 ? 'UNANSWERED' : 'INCORRECT',
      selected.join(';'),
      q.correct_answers.join(';'),
      q.question,
      q.explanation_th.key_takeaway || '',
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  const bom = '\uFEFF';
  const csv = bom + [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
  const slug = setTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32) || 'exam';
  downloadBlob(`isc2-cc-results-${slug}.csv`, csv, 'text/csv;charset=utf-8;');
}
