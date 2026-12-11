import { ArrowLeft, ArrowRight, Check, Filter, RotateCcw, Shuffle } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { QuestionCard } from '../components/QuestionCard';
import { DOMAINS_META } from '../constants/domains';
import { loadQuestionSets } from '../lib/data';
import type { Question, QuestionOption, QuestionSet } from '../types/exam';
import { cryptoShuffle, isQuestionCorrect } from '../utils/exam';

export function QuizPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialDomain = Number(searchParams.get('domain')) || 0;

  const [questionSets, setQuestionSets] = useState<QuestionSet[] | null>(null);
  const [domainFilter, setDomainFilter] = useState<number>(initialDomain);
  const [difficultyFilter, setDifficultyFilter] = useState<string>('all');
  const [scenarioFilter, setScenarioFilter] = useState<'all' | 'scenario' | 'concept'>('all');
  const [shuffleSeed, setShuffleSeed] = useState<number>(0);

  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let cancelled = false;
    loadQuestionSets().then((sets) => {
      if (!cancelled) setQuestionSets(sets);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const d = Number(searchParams.get('domain')) || 0;
    if (d !== domainFilter) {
      setDomainFilter(d);
    }
  }, [searchParams]);

  // Deduplicated pool across all loaded sets
  const allQuestions = useMemo(() => {
    if (!questionSets) return [];
    const seen = new Set<string>();
    const list: Question[] = [];
    for (const set of questionSets) {
      for (const q of set.questions) {
        if (seen.has(q.id)) continue;
        seen.add(q.id);
        list.push(q);
      }
    }
    return list;
  }, [questionSets]);

  const filteredQuestions = useMemo(() => {
    const base = allQuestions.filter((q) => {
      if (domainFilter > 0 && q.domain_id !== domainFilter) return false;
      if (difficultyFilter !== 'all' && q.difficulty !== difficultyFilter) return false;
      if (scenarioFilter === 'scenario' && !q.is_scenario) return false;
      if (scenarioFilter === 'concept' && q.is_scenario) return false;
      return true;
    });
    return shuffleSeed > 0 ? cryptoShuffle(base) : base;
  }, [allQuestions, domainFilter, difficultyFilter, scenarioFilter, shuffleSeed]);

  useEffect(() => {
    setCurrentIdx(0);
  }, [domainFilter, difficultyFilter, scenarioFilter, shuffleSeed]);

  const currentQuestion = filteredQuestions[currentIdx] ?? null;

  // Deterministic option order per question per shuffleSeed
  const displayOptions: QuestionOption[] = useMemo(() => {
    if (!currentQuestion) return [];
    if (currentQuestion.lock_option_order) return currentQuestion.options;
    return cryptoShuffle(currentQuestion.options);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentQuestion?.id, shuffleSeed]);

  const stats = useMemo(() => {
    let checkedCount = 0;
    let correctCount = 0;
    for (const q of filteredQuestions) {
      if (revealed[q.id]) {
        checkedCount += 1;
        if (isQuestionCorrect(q, answers[q.id] ?? [])) {
          correctCount += 1;
        }
      }
    }
    return { checkedCount, correctCount };
  }, [filteredQuestions, revealed, answers]);

  const handleDomainChange = (d: number) => {
    setDomainFilter(d);
    if (d > 0) {
      setSearchParams({ domain: String(d) });
    } else {
      setSearchParams({});
    }
  };

  const handleToggleOption = (optId: string) => {
    if (!currentQuestion || revealed[currentQuestion.id]) return;
    const isMulti =
      currentQuestion.question_type === 'multiple' ||
      currentQuestion.correct_answers.length > 1;
    setAnswers((prev) => {
      const curr = prev[currentQuestion.id] ?? [];
      if (!isMulti) {
        return { ...prev, [currentQuestion.id]: [optId] };
      }
      const next = curr.includes(optId)
        ? curr.filter((x) => x !== optId)
        : [...curr, optId];
      return { ...prev, [currentQuestion.id]: next };
    });
  };

  const handleCheck = () => {
    if (!currentQuestion) return;
    setRevealed((prev) => ({ ...prev, [currentQuestion.id]: true }));
  };

  const handleResetProgress = () => {
    setAnswers({});
    setRevealed({});
    setCurrentIdx(0);
  };

  const selectedForCurrent = currentQuestion ? answers[currentQuestion.id] ?? [] : [];

  if (!questionSets) {
    return (
      <div className="mx-auto max-w-4xl space-y-4" role="status" aria-label="กำลังโหลดคลังข้อสอบ">
        <div className="h-32 w-full animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)]" />
        <div className="h-72 w-full animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)]" />
      </div>
    );
  }
  const isCurrentRevealed = currentQuestion ? Boolean(revealed[currentQuestion.id]) : false;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Header */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-[var(--text)]">
              Quiz ฝึกทำข้อสอบรายข้อ
            </h1>
            <p className="mt-1 text-sm text-[var(--muted)]">
              กรองตามโดเมน ความยาก และโจทย์สถานการณ์ พร้อมเฉลยละเอียดภาษาไทยทันที
            </p>
          </div>
          <div className="flex items-center gap-2 font-mono text-xs">
            <span className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 font-semibold">
              ตรวจแล้ว: {stats.checkedCount} · ถูก: {stats.correctCount}
              {stats.checkedCount > 0
                ? ` (${Math.round((stats.correctCount / stats.checkedCount) * 100)}%)`
                : ''}
            </span>
          </div>
        </div>

        {/* Filters */}
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-[var(--border)] pt-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--muted)]">
            <Filter className="h-3.5 w-3.5" />
            <span>ตัวกรอง:</span>
          </div>

          <select
            aria-label="กรองตามโดเมน"
            value={domainFilter}
            onChange={(e) => handleDomainChange(Number(e.target.value))}
            className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 text-xs font-semibold text-[var(--text)]"
          >
            <option value={0}>ทุกโดเมน ({allQuestions.length} ข้อ)</option>
            {DOMAINS_META.map((d) => (
              <option key={d.id} value={d.id}>
                D{d.id}: {d.shortName}
              </option>
            ))}
          </select>

          <select
            aria-label="กรองตามความยาก"
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value)}
            className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 text-xs font-semibold text-[var(--text)]"
          >
            <option value="all">ทุกระดับความยาก</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>

          <select
            aria-label="กรองตามประเภทคำถาม"
            value={scenarioFilter}
            onChange={(e) =>
              setScenarioFilter(e.target.value as 'all' | 'scenario' | 'concept')
            }
            className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 text-xs font-semibold text-[var(--text)]"
          >
            <option value="all">ทุกประเภทโจทย์</option>
            <option value="scenario">Scenario (สถานการณ์)</option>
            <option value="concept">Concept (แนวคิดตรง)</option>
          </select>

          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShuffleSeed((s) => s + 1)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 text-xs font-semibold text-[var(--text)] hover:border-[var(--brand)]"
            >
              <Shuffle className="h-3.5 w-3.5" />
              <span>สุ่มลำดับ</span>
            </button>
            <button
              type="button"
              onClick={handleResetProgress}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 text-xs font-semibold text-[var(--muted)] hover:border-rose-500/50 hover:text-rose-500"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>รีเซ็ต</span>
            </button>
          </div>
        </div>
      </div>

      {/* Question Stage */}
      {currentQuestion ? (
        <div className="space-y-4">
          <QuestionCard
            question={currentQuestion}
            displayOptions={displayOptions}
            selectedIds={selectedForCurrent}
            onToggleOption={handleToggleOption}
            revealed={isCurrentRevealed}
            questionNumber={currentIdx + 1}
            totalQuestions={filteredQuestions.length}
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold text-[var(--text)] disabled:opacity-40 hover:border-[var(--brand)]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>ข้อก่อนหน้า</span>
            </button>

            <div className="flex items-center gap-2">
              {!isCurrentRevealed && (
                <button
                  type="button"
                  disabled={selectedForCurrent.length === 0}
                  onClick={handleCheck}
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--brand)] px-5 py-2.5 text-sm font-bold text-[var(--on-brand)] shadow-sm disabled:opacity-40 hover:bg-[var(--brand-strong)]"
                >
                  <Check className="h-4 w-4" />
                  <span>ตรวจคำตอบ</span>
                </button>
              )}

              <button
                type="button"
                disabled={currentIdx >= filteredQuestions.length - 1}
                onClick={() =>
                  setCurrentIdx((i) => Math.min(filteredQuestions.length - 1, i + 1))
                }
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold text-[var(--text)] disabled:opacity-40 hover:border-[var(--brand)]"
              >
                <span>ข้อถัดไป</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center text-sm text-[var(--muted)]">
          ไม่พบข้อสอบที่ตรงกับเงื่อนไขตัวกรอง ลองเปลี่ยนความยากหรือโดเมน
        </div>
      )}
    </div>
  );
}
