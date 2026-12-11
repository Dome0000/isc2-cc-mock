import {
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  Lightbulb,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { Fragment, useEffect, useMemo, useState } from 'react';
import { loadQuestionSets } from '../../lib/data';
import type { Question, QuestionSet } from '../../types/exam';
import type { WidgetProps } from './types';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
const EXAM_KEYWORDS_REGEX =
  /\b(FIRST|BEST|MOST|LEAST|NOT|PRIMARY|EXCEPT|ALWAYS|NEVER)\b/g;

function fnv1aHash(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function scoreQuestionByKeywords(q: Question, keywords: string[]): number {
  if (keywords.length === 0) return 0;

  const subtopicLower = `${q.subtopic} ${q.concept_key} ${q.tags.join(' ')}`.toLowerCase();
  const stemLower = q.question.toLowerCase();
  const explainLower =
    `${q.explanation_th.correct_reason} ${q.explanation_th.key_takeaway}`.toLowerCase();

  let score = 0;
  for (const rawKw of keywords) {
    const kw = rawKw.trim().toLowerCase();
    if (!kw) continue;
    if (subtopicLower.includes(kw)) score += 5;
    if (stemLower.includes(kw)) score += 3;
    if (explainLower.includes(kw)) score += 1;
  }
  return score;
}

function selectQuestions(
  sets: QuestionSet[],
  domain: number,
  sectionKey: string,
  keywords: string[],
  count: number,
): Question[] {
  const deduped: Question[] = [];
  const seen = new Set<string>();

  for (const set of sets) {
    for (const q of set.questions) {
      if (seen.has(q.id)) continue;
      seen.add(q.id);
      if (domain >= 1 && domain <= 5) {
        if (q.domain_id === domain) deduped.push(q);
      } else {
        deduped.push(q);
      }
    }
  }

  if (deduped.length === 0) return [];

  const ranked = deduped
    .map((q) => ({
      q,
      kwScore: scoreQuestionByKeywords(q, keywords),
      tieHash: fnv1aHash(`${sectionKey}::${q.id}`),
    }))
    .sort((a, b) => {
      if (b.kwScore !== a.kwScore) return b.kwScore - a.kwScore;
      return a.tieHash - b.tieHash;
    });

  // Prefer distinct concept_key when picking up to `count` questions
  const picked: Question[] = [];
  const usedConcepts = new Set<string>();
  const usedIds = new Set<string>();

  for (const item of ranked) {
    if (picked.length >= count) break;
    if (item.q.concept_key && usedConcepts.has(item.q.concept_key)) continue;
    picked.push(item.q);
    usedIds.add(item.q.id);
    if (item.q.concept_key) usedConcepts.add(item.q.concept_key);
  }

  if (picked.length < count) {
    for (const item of ranked) {
      if (picked.length >= count) break;
      if (usedIds.has(item.q.id)) continue;
      picked.push(item.q);
      usedIds.add(item.q.id);
    }
  }

  return picked;
}

function isCorrectSelection(q: Question, selectedIds: string[]): boolean {
  const expected = new Set(q.correct_answers);
  const actual = new Set(selectedIds);
  if (expected.size === 0 || expected.size !== actual.size) return false;
  for (const id of expected) {
    if (!actual.has(id)) return false;
  }
  return true;
}

function renderHighlightedStem(text: string) {
  const parts = text.split(EXAM_KEYWORDS_REGEX);
  return parts.map((part, idx) => {
    if (idx % 2 === 1) {
      return (
        <mark
          key={`${part}-${idx}`}
          className="rounded-sm bg-amber-300/60 px-1 py-0.5 font-extrabold text-slate-950 dark:bg-amber-400/25 dark:text-amber-200"
        >
          {part}
        </mark>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

export default function InlineCheckWidget({ config, sectionId }: WidgetProps) {
  const domainNum = useMemo(() => {
    const raw = config?.domain;
    const parsed = typeof raw === 'number' ? raw : Number(raw ?? 0);
    return Number.isFinite(parsed) ? parsed : 0;
  }, [config]);

  const resolvedSectionId = useMemo(() => {
    if (typeof config?.sectionId === 'string' && config.sectionId.trim()) {
      return config.sectionId.trim();
    }
    return sectionId?.trim() || `domain-${domainNum || 'all'}`;
  }, [config, sectionId, domainNum]);

  const keywords = useMemo(() => {
    if (!Array.isArray(config?.keywords)) return [];
    return config.keywords.filter(
      (k): k is string => typeof k === 'string' && k.trim().length > 0,
    );
  }, [config]);

  const targetCount = useMemo(() => {
    const raw = config?.count;
    const n = typeof raw === 'number' ? raw : Number(raw ?? 2);
    if (!Number.isFinite(n) || n < 1) return 2;
    return Math.min(Math.floor(n), 5);
  }, [config]);

  const [questionSets, setQuestionSets] = useState<QuestionSet[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [selectedMap, setSelectedMap] = useState<Record<string, string[]>>({});
  const [revealedMap, setRevealedMap] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let active = true;
    loadQuestionSets()
      .then((sets: QuestionSet[]) => {
        if (!active) return;
        setQuestionSets(sets);
        setLoadError(null);
      })
      .catch(() => {
        if (!active) return;
        setLoadError('ไม่สามารถโหลดคลังข้อสอบย่อยได้ในขณะนี้');
      });
    return () => {
      active = false;
    };
  }, []);

  const questions = useMemo(() => {
    if (!questionSets) return [];
    return selectQuestions(
      questionSets,
      domainNum,
      resolvedSectionId,
      keywords,
      targetCount,
    );
  }, [questionSets, domainNum, resolvedSectionId, keywords, targetCount]);

  // Reset local progress when section changes
  useEffect(() => {
    setCurrentIdx(0);
    setSelectedMap({});
    setRevealedMap({});
  }, [resolvedSectionId]);

  if (loadError) {
    return (
      <div className="my-5 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)]/60 p-4 text-xs text-[var(--muted)]">
        {loadError}
      </div>
    );
  }

  if (!questionSets) {
    return (
      <div
        aria-busy="true"
        aria-label="กำลังโหลดแบบฝึกหัดท้ายหัวข้อ"
        className="my-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
      >
        <div className="h-4 w-44 rounded bg-[var(--surface-2)]" />
        <div className="mt-3 h-5 w-full rounded bg-[var(--surface-2)]" />
        <div className="mt-4 space-y-2">
          <div className="h-11 w-full rounded-xl bg-[var(--surface-2)]" />
          <div className="h-11 w-full rounded-xl bg-[var(--surface-2)]" />
        </div>
      </div>
    );
  }

  if (questions.length === 0) {
    return null;
  }

  const question = questions[Math.min(currentIdx, questions.length - 1)];
  const isMulti =
    question.question_type === 'multiple' || question.correct_answers.length > 1;
  const selectedIds = selectedMap[question.id] ?? [];
  const revealed = Boolean(revealedMap[question.id]);
  const correctSet = new Set(question.correct_answers);
  const selectedSet = new Set(selectedIds);
  const isAllCorrect = revealed ? isCorrectSelection(question, selectedIds) : false;

  const answeredCount = questions.filter((q) => revealedMap[q.id]).length;
  const scoreCount = questions.filter(
    (q) => revealedMap[q.id] && isCorrectSelection(q, selectedMap[q.id] ?? []),
  ).length;

  const handleOptionClick = (optId: string) => {
    if (revealed) return;
    if (isMulti) {
      setSelectedMap((prev) => {
        const cur = prev[question.id] ?? [];
        const exists = cur.includes(optId);
        const next = exists ? cur.filter((id) => id !== optId) : [...cur, optId];
        return { ...prev, [question.id]: next };
      });
    } else {
      setSelectedMap((prev) => ({ ...prev, [question.id]: [optId] }));
      setRevealedMap((prev) => ({ ...prev, [question.id]: true }));
    }
  };

  const handleRevealMulti = () => {
    if (selectedIds.length === 0) return;
    setRevealedMap((prev) => ({ ...prev, [question.id]: true }));
  };

  const handleReset = () => {
    setSelectedMap({});
    setRevealedMap({});
    setCurrentIdx(0);
  };

  return (
    <section
      aria-label="แบบฝึกหัดทบทวนแนวข้อสอบ ISC2 CC ท้ายหัวข้อ"
      className="my-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 shadow-sm"
    >
      {/* Header */}
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--brand-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--brand-strong)] dark:text-[var(--brand)]">
            <Sparkles className="h-3 w-3" />
            ISC2 Quick Check
          </span>
          <span className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2 py-0.5 font-mono text-[11px] font-bold text-[var(--text)]">
            ข้อ {currentIdx + 1} / {questions.length}
          </span>
          <span className="rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--muted)]">
            {question.subtopic}
          </span>
          {isMulti && (
            <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:text-amber-300">
              เลือก {question.correct_answers.length} คำตอบ
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {answeredCount > 0 && (
            <span className="font-mono text-xs font-bold text-[var(--text)]">
              ถูก {scoreCount}/{answeredCount}
            </span>
          )}
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1 text-xs font-semibold text-[var(--muted)] hover:text-[var(--text)] transition cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            รีเซ็ต
          </button>
        </div>
      </div>

      {/* Question Stem with Highlighted ISC2 Keywords */}
      <h4 className="mb-4 text-sm sm:text-base font-semibold leading-relaxed text-[var(--text)]">
        {renderHighlightedStem(question.question)}
      </h4>

      {/* 4 Options */}
      <div
        className="space-y-2"
        role={isMulti ? 'group' : 'radiogroup'}
        aria-label="ตัวเลือกคำตอบ"
      >
        {question.options.map((opt, idx) => {
          const letter = LETTERS[idx] ?? String(idx + 1);
          const isSelected = selectedSet.has(opt.id);
          const isCorrectOpt = correctSet.has(opt.id);

          let rowClass =
            'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--brand)] hover:bg-[var(--surface-2)]/60';
          let badgeClass =
            'border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)]';

          if (!revealed && isSelected) {
            rowClass = 'border-[var(--brand)] bg-[var(--brand-soft)]';
            badgeClass =
              'border-[var(--brand)] bg-[var(--brand)] text-[var(--on-brand)]';
          } else if (revealed) {
            if (isCorrectOpt) {
              rowClass = 'border-emerald-500 bg-emerald-500/10';
              badgeClass = 'border-emerald-600 bg-emerald-600 text-white';
            } else if (isSelected && !isCorrectOpt) {
              rowClass = 'border-rose-500 bg-rose-500/10';
              badgeClass = 'border-rose-600 bg-rose-600 text-white';
            } else {
              rowClass = 'border-[var(--border)] bg-[var(--surface)] opacity-75';
            }
          }

          return (
            <button
              key={opt.id}
              type="button"
              disabled={revealed}
              onClick={() => handleOptionClick(opt.id)}
              aria-pressed={isSelected}
              className={`flex w-full items-start gap-2.5 rounded-xl border-2 px-3.5 py-2.5 text-left transition ${rowClass} ${
                revealed ? 'cursor-default' : 'cursor-pointer'
              }`}
            >
              <span
                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border font-mono text-xs font-bold ${badgeClass}`}
              >
                {letter}
              </span>
              <span className="flex-1 text-xs sm:text-sm leading-relaxed text-[var(--text)]">
                {opt.text}
              </span>
              {revealed && isCorrectOpt && (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              )}
              {revealed && isSelected && !isCorrectOpt && (
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
              )}
            </button>
          );
        })}
      </div>

      {/* Multi-select submit button */}
      {isMulti && !revealed && (
        <div className="mt-3 flex justify-end">
          <button
            type="button"
            disabled={selectedIds.length === 0}
            onClick={handleRevealMulti}
            className="rounded-lg bg-[var(--brand)] px-3.5 py-1.5 text-xs font-bold text-[var(--on-brand)] disabled:opacity-50 transition cursor-pointer"
          >
            ตรวจคำตอบ
          </button>
        </div>
      )}

      {/* Instant Feedback & Explanation */}
      <div aria-live="polite" className="mt-4">
        {revealed && (
          <div
            className={`rounded-xl border p-3.5 sm:p-4 space-y-2.5 ${
              isAllCorrect
                ? 'border-emerald-500/45 bg-emerald-500/10'
                : 'border-rose-500/45 bg-rose-500/10'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold">
                {isAllCorrect ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-emerald-800 dark:text-emerald-300">
                      ถูกต้อง!
                    </span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                    <span className="text-rose-800 dark:text-rose-300">
                      ยังไม่ถูกต้อง
                    </span>
                  </>
                )}
              </div>
              <span className="font-mono text-xs font-semibold text-[var(--muted)]">
                เฉลย:{' '}
                {question.options
                  .map((o, i) => (correctSet.has(o.id) ? LETTERS[i] : null))
                  .filter(Boolean)
                  .join(', ')}{' '}
                · {question.id}
              </span>
            </div>

            <p className="text-xs sm:text-sm leading-relaxed text-[var(--text)]">
              {question.explanation_th.correct_reason}
            </p>

            {Object.keys(question.explanation_th.option_explanations ?? {}).length > 0 && (
              <ul className="space-y-1 border-t border-[var(--border)] pt-2.5 text-xs">
                {question.options.map((opt, idx) => {
                  const expl = question.explanation_th.option_explanations[opt.id];
                  if (!expl) return null;
                  const letter = LETTERS[idx] ?? String(idx + 1);
                  const isOk = correctSet.has(opt.id);
                  return (
                    <li key={opt.id} className="flex items-start gap-2 text-[var(--text)]">
                      <span
                        className={`mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded font-mono text-[10px] font-bold ${
                          isOk
                            ? 'bg-emerald-500/20 text-emerald-800 dark:text-emerald-300'
                            : 'bg-[var(--surface-2)] text-[var(--muted)]'
                        }`}
                      >
                        {letter}
                      </span>
                      <span className="leading-relaxed">{expl}</span>
                    </li>
                  );
                })}
              </ul>
            )}

            {question.explanation_th.key_takeaway && (
              <div className="flex items-start gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)]/85 px-3 py-2 text-xs">
                <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <div>
                  <strong className="text-[var(--text)]">Key Takeaway: </strong>
                  <span className="text-[var(--muted)]">
                    {question.explanation_th.key_takeaway}
                  </span>
                </div>
              </div>
            )}

            {question.explanation_th.exam_tip && (
              <div className="flex items-start gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)]/85 px-3 py-2 text-xs">
                <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />
                <div>
                  <strong className="text-[var(--text)]">Exam Tip: </strong>
                  <span className="text-[var(--muted)]">
                    {question.explanation_th.exam_tip}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer Navigation */}
      {questions.length > 1 && (
        <div className="mt-3.5 flex items-center justify-between border-t border-[var(--border)] pt-3">
          <div className="flex items-center gap-1.5">
            {questions.map((q, idx) => {
              const done = Boolean(revealedMap[q.id]);
              const ok =
                done && isCorrectSelection(q, selectedMap[q.id] ?? []);
              const active = idx === currentIdx;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIdx(idx)}
                  aria-current={active ? 'step' : undefined}
                  className={`rounded-lg border px-2.5 py-1 font-mono text-xs font-bold transition cursor-pointer ${
                    active
                      ? 'border-[var(--brand)] bg-[var(--brand)] text-[var(--on-brand)]'
                      : done
                        ? ok
                          ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
                          : 'border-rose-500/50 bg-rose-500/10 text-rose-800 dark:text-rose-300'
                        : 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)]'
                  }`}
                >
                  ข้อ {idx + 1}
                </button>
              );
            })}
          </div>

          {currentIdx < questions.length - 1 ? (
            <button
              type="button"
              onClick={() => setCurrentIdx((i) => i + 1)}
              className="inline-flex items-center gap-1 rounded-lg bg-[var(--brand)] px-3 py-1.5 text-xs font-bold text-[var(--on-brand)] hover:opacity-95 transition cursor-pointer"
            >
              <span>ข้อถัดไป</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 text-xs font-semibold text-[var(--text)] hover:border-[var(--brand)] transition cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>ทำใหม่อีกครั้ง</span>
            </button>
          )}
        </div>
      )}
    </section>
  );
}
