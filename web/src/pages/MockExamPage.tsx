import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Download,
  FileJson,
  FileSpreadsheet,
  Layers,
  Play,
  Printer,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DomainBadge } from '../components/DomainBadge';
import { QuestionCard } from '../components/QuestionCard';
import { DOMAINS_META, getDomainMeta } from '../constants/domains';
import { useAppState } from '../context/AppStateContext';
import { loadQuestionSets } from '../lib/data';
import type { Question, QuestionOption, QuestionSet } from '../types/exam';
import {
  buildWeightedMix,
  computeScaledScore,
  cryptoShuffle,
  downloadBlob,
  exportExamCsv,
  formatDuration,
  isQuestionCorrect,
  parseImportedJson,
} from '../utils/exam';
import {
  readJsonStorage,
  safeRemoveItem,
  STORAGE_KEYS,
  writeJsonStorage,
} from '../utils/storage';

type Stage = 'setup' | 'running' | 'results';
type ExamMode = 'exam' | 'practice';
type SourceKind = 'set' | 'weighted' | 'custom';

interface AutosavedExam {
  sessionId: string;
  setId: string;
  setTitle: string;
  mode: ExamMode;
  questions: Question[];
  optionOrders: Record<string, QuestionOption[]>;
  answers: Record<string, string[]>;
  checked: Record<string, boolean>;
  flagged: Record<string, boolean>;
  currentIdx: number;
  startedAt: number;
  deadlineAt: number | null;
}

const TWO_HOURS_MS = 2 * 60 * 60 * 1000;

export function MockExamPage() {
  const { recordMockResult } = useAppState();

  const [stage, setStage] = useState<Stage>('setup');
  const [questionSets, setQuestionSets] = useState<QuestionSet[] | null>(null);

  // Setup state
  const [sourceKind, setSourceKind] = useState<SourceKind>('weighted');
  const [selectedSetId, setSelectedSetId] = useState<string>('set-001');

  useEffect(() => {
    let cancelled = false;
    loadQuestionSets().then((sets) => {
      if (!cancelled) {
        setQuestionSets(sets);
        if (sets[0]?.id) {
          setSelectedSetId((prev) => prev || sets[0].id);
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);
  const [customSets, setCustomSets] = useState<QuestionSet[]>([]);
  const [pasteJson, setPasteJson] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [mode, setMode] = useState<ExamMode>('exam');
  const [shuffleQuestions, setShuffleQuestions] = useState(true);
  const [shuffleOptions, setShuffleOptions] = useState(true);

  const [pendingResume, setPendingResume] = useState<AutosavedExam | null>(() =>
    readJsonStorage<AutosavedExam | null>(STORAGE_KEYS.mockAutosave, null),
  );

  // Active exam state
  const [sessionId, setSessionId] = useState('');
  const [activeSetId, setActiveSetId] = useState('');
  const [activeTitle, setActiveTitle] = useState('');
  const [activeMode, setActiveMode] = useState<ExamMode>('exam');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [optionOrders, setOptionOrders] = useState<Record<string, QuestionOption[]>>({});
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [startedAt, setStartedAt] = useState(0);
  const [deadlineAt, setDeadlineAt] = useState<number | null>(null);
  const [remainingSec, setRemainingSec] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [timeWarning, setTimeWarning] = useState<string | null>(null);
  const warnedMilestonesRef = useRef<Set<number>>(new Set());

  const [paletteFilter, setPaletteFilter] = useState<'all' | 'unanswered' | 'flagged'>('all');
  const [reviewFilter, setReviewFilter] = useState<'all' | 'missed' | 'flagged'>('all');

  const allAvailableSets = useMemo(
    () => [...(questionSets ?? []), ...customSets],
    [questionSets, customSets],
  );

  // Persist active session for auto-save & resume
  useEffect(() => {
    if (stage !== 'running' || questions.length === 0) return;
    const payload: AutosavedExam = {
      sessionId,
      setId: activeSetId,
      setTitle: activeTitle,
      mode: activeMode,
      questions,
      optionOrders,
      answers,
      checked,
      flagged,
      currentIdx,
      startedAt,
      deadlineAt,
    };
    writeJsonStorage(STORAGE_KEYS.mockAutosave, payload);
  }, [
    stage,
    sessionId,
    activeSetId,
    activeTitle,
    activeMode,
    questions,
    optionOrders,
    answers,
    checked,
    flagged,
    currentIdx,
    startedAt,
    deadlineAt,
  ]);

  const finishExam = useCallback(
    (finalAnswers?: Record<string, string[]>) => {
      const usedAnswers = finalAnswers ?? answers;
      const now = Date.now();
      const duration = Math.max(1, Math.round((now - startedAt) / 1000));
      setElapsedSec(duration);
      safeRemoveItem(STORAGE_KEYS.mockAutosave);
      setPendingResume(null);

      let correct = 0;
      const domainBreakdown: Record<number, { correct: number; total: number }> = {};
      for (const dm of DOMAINS_META) {
        domainBreakdown[dm.id] = { correct: 0, total: 0 };
      }

      for (const q of questions) {
        const ok = isQuestionCorrect(q, usedAnswers[q.id] ?? []);
        if (ok) correct += 1;
        if (!domainBreakdown[q.domain_id]) {
          domainBreakdown[q.domain_id] = { correct: 0, total: 0 };
        }
        domainBreakdown[q.domain_id].total += 1;
        if (ok) domainBreakdown[q.domain_id].correct += 1;
      }

      const total = questions.length;
      const percent = total > 0 ? Math.round((correct / total) * 100) : 0;
      const scaledScore = computeScaledScore(correct, total);

      recordMockResult({
        id: sessionId,
        timestamp: now,
        setId: activeSetId,
        setTitle: activeTitle,
        mode: activeMode,
        correct,
        total,
        percent,
        scaledScore,
        passed: percent >= 70,
        durationSec: duration,
        domainBreakdown,
      });

      setStage('results');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [answers, startedAt, questions, sessionId, activeSetId, activeTitle, activeMode, recordMockResult],
  );

  // Absolute Date.now() timer with visibilitychange sync & 10/5/1-min warnings
  useEffect(() => {
    if (stage !== 'running' || activeMode !== 'exam' || !deadlineAt) return;

    const tick = () => {
      const diffMs = deadlineAt - Date.now();
      const sec = Math.max(0, Math.ceil(diffMs / 1000));
      setRemainingSec(sec);

      if (sec <= 600 && sec > 300 && !warnedMilestonesRef.current.has(10)) {
        warnedMilestonesRef.current.add(10);
        setTimeWarning('เหลือเวลาอีก 10 นาที — ตรวจสอบข้อที่ปักธงไว้');
      } else if (sec <= 300 && sec > 60 && !warnedMilestonesRef.current.has(5)) {
        warnedMilestonesRef.current.add(5);
        setTimeWarning('เหลือเวลาอีก 5 นาที — เตรียมส่งข้อสอบ');
      } else if (sec <= 60 && sec > 0 && !warnedMilestonesRef.current.has(1)) {
        warnedMilestonesRef.current.add(1);
        setTimeWarning('เหลือเวลาไม่ถึง 1 นาที! ระบบจะส่งอัตโนมัติเมื่อหมดเวลา');
      }

      if (diffMs <= 0) {
        finishExam();
      }
    };

    tick();
    const interval = window.setInterval(tick, 1000);
    const onVisibility = () => {
      if (!document.hidden) tick();
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [stage, activeMode, deadlineAt, finishExam]);

  const startSession = (
    setId: string,
    title: string,
    rawQuestions: Question[],
    chosenMode: ExamMode,
    doShuffleQ: boolean,
    doShuffleOpt: boolean,
  ) => {
    const orderedQuestions = doShuffleQ ? cryptoShuffle(rawQuestions) : [...rawQuestions];
    const orders: Record<string, QuestionOption[]> = {};
    for (const q of orderedQuestions) {
      orders[q.id] =
        doShuffleOpt && !q.lock_option_order ? cryptoShuffle(q.options) : [...q.options];
    }

    const now = Date.now();
    const dl = chosenMode === 'exam' ? now + TWO_HOURS_MS : null;
    warnedMilestonesRef.current = new Set();

    setSessionId(`mock-${now}`);
    setActiveSetId(setId);
    setActiveTitle(title);
    setActiveMode(chosenMode);
    setQuestions(orderedQuestions);
    setOptionOrders(orders);
    setAnswers({});
    setChecked({});
    setFlagged({});
    setCurrentIdx(0);
    setStartedAt(now);
    setDeadlineAt(dl);
    setRemainingSec(dl ? TWO_HOURS_MS / 1000 : 0);
    setTimeWarning(null);
    setPaletteFilter('all');
    setReviewFilter('all');
    setStage('running');
    window.scrollTo({ top: 0 });
  };

  const handleStartFromSetup = () => {
    if (!questionSets) return;
    if (sourceKind === 'weighted') {
      const mixed = buildWeightedMix(questionSets, 100);
      startSession(
        'weighted-100',
        'Weighted 100-Q Mix (D1 24% · D2 17% · D3 20% · D4 22% · D5 17%)',
        mixed,
        mode,
        shuffleQuestions,
        shuffleOptions,
      );
      return;
    }

    const targetSet = allAvailableSets.find((s) => s.id === selectedSetId);
    if (!targetSet) return;
    startSession(
      targetSet.id,
      targetSet.title,
      targetSet.questions,
      mode,
      shuffleQuestions,
      shuffleOptions,
    );
  };

  const handleResumeSession = () => {
    if (!pendingResume) return;
    warnedMilestonesRef.current = new Set();
    setSessionId(pendingResume.sessionId);
    setActiveSetId(pendingResume.setId);
    setActiveTitle(pendingResume.setTitle);
    setActiveMode(pendingResume.mode);
    setQuestions(pendingResume.questions);
    setOptionOrders(pendingResume.optionOrders);
    setAnswers(pendingResume.answers);
    setChecked(pendingResume.checked);
    setFlagged(pendingResume.flagged);
    setCurrentIdx(pendingResume.currentIdx);
    setStartedAt(pendingResume.startedAt);
    setDeadlineAt(pendingResume.deadlineAt);
    setTimeWarning(null);
    setStage('running');
  };

  const handleDiscardResume = () => {
    safeRemoveItem(STORAGE_KEYS.mockAutosave);
    setPendingResume(null);
  };

  const handleImportText = (rawText: string, filename = 'Custom JSON') => {
    setImportError(null);
    try {
      const { title, questions: parsedQs } = parseImportedJson(rawText, filename);
      const id = `custom-${Date.now()}`;
      const newSet: QuestionSet = {
        id,
        title,
        description: `นำเข้าเอง (${parsedQs.length} ข้อ)`,
        meta: { set_id: id, title, question_count: parsedQs.length },
        questions: parsedQs,
      };
      setCustomSets((prev) => [newSet, ...prev]);
      setSelectedSetId(id);
      setSourceKind('custom');
      setPasteJson('');
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'ไม่สามารถอ่าน JSON ได้');
    }
  };

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    for (const file of Array.from(files)) {
      const text = await file.text();
      handleImportText(text, file.name.replace(/\.json$/i, ''));
    }
  };

  const currentQuestion = questions[currentIdx] ?? null;

  const toggleOptionForCurrent = useCallback(
    (optId: string) => {
      if (!currentQuestion) return;
      if (activeMode === 'practice' && checked[currentQuestion.id]) return;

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
    },
    [currentQuestion, activeMode, checked],
  );

  const toggleFlagForCurrent = useCallback(() => {
    if (!currentQuestion) return;
    setFlagged((prev) => ({ ...prev, [currentQuestion.id]: !prev[currentQuestion.id] }));
  }, [currentQuestion]);

  // Keyboard shortcuts during running exam: 1-5 / A-E, ArrowLeft / ArrowRight, F
  useEffect(() => {
    if (stage !== 'running' || !currentQuestion) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      const key = e.key.toLowerCase();
      if (key === 'arrowleft') {
        e.preventDefault();
        setCurrentIdx((i) => Math.max(0, i - 1));
      } else if (key === 'arrowright') {
        e.preventDefault();
        setCurrentIdx((i) => Math.min(questions.length - 1, i + 1));
      } else if (key === 'f') {
        e.preventDefault();
        toggleFlagForCurrent();
      } else {
        const opts = optionOrders[currentQuestion.id] ?? currentQuestion.options;
        let idx = -1;
        if (['1', '2', '3', '4', '5'].includes(key)) {
          idx = Number(key) - 1;
        } else if (['a', 'b', 'c', 'd', 'e'].includes(key)) {
          idx = key.charCodeAt(0) - 'a'.charCodeAt(0);
        }
        if (idx >= 0 && idx < opts.length) {
          e.preventDefault();
          toggleOptionForCurrent(opts[idx].id);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    stage,
    currentQuestion,
    questions.length,
    optionOrders,
    toggleFlagForCurrent,
    toggleOptionForCurrent,
  ]);

  // Computed analytics for results view
  const resultsAnalytics = useMemo(() => {
    if (stage !== 'results') return null;

    let correct = 0;
    const missedQuestions: Question[] = [];
    const domainStats = DOMAINS_META.map((dm) => ({
      domainId: dm.id,
      code: dm.code,
      name: dm.shortName,
      weight: dm.weight,
      barColor: dm.barColor,
      correct: 0,
      total: 0,
      percent: 0,
    }));

    const subtopicMap = new Map<
      string,
      { domainId: number; subtopic: string; wrong: number; total: number }
    >();

    for (const q of questions) {
      const ok = isQuestionCorrect(q, answers[q.id] ?? []);
      if (ok) correct += 1;
      else missedQuestions.push(q);

      const ds = domainStats.find((d) => d.domainId === q.domain_id);
      if (ds) {
        ds.total += 1;
        if (ok) ds.correct += 1;
      }

      const subKey = `${q.domain_id}::${q.subtopic}`;
      const existing = subtopicMap.get(subKey) ?? {
        domainId: q.domain_id,
        subtopic: q.subtopic,
        wrong: 0,
        total: 0,
      };
      existing.total += 1;
      if (!ok) existing.wrong += 1;
      subtopicMap.set(subKey, existing);
    }

    for (const ds of domainStats) {
      ds.percent = ds.total > 0 ? Math.round((ds.correct / ds.total) * 100) : 0;
    }

    const weakSubtopics = Array.from(subtopicMap.values())
      .filter((s) => s.wrong > 0 && ((s.total - s.wrong) / s.total) * 100 < 70)
      .sort((a, b) => b.wrong - a.wrong);

    const total = questions.length;
    const percent = total > 0 ? Math.round((correct / total) * 100) : 0;
    const scaledScore = computeScaledScore(correct, total);
    const passed = percent >= 70;

    return {
      correct,
      total,
      percent,
      scaledScore,
      passed,
      missedQuestions,
      domainStats: domainStats.filter((d) => d.total > 0),
      weakSubtopics,
    };
  }, [stage, questions, answers]);

  // =========================================================================
  // STAGE 1: SETUP
  // =========================================================================
  if (stage === 'setup') {
    if (!questionSets) {
      return (
        <div className="mx-auto max-w-5xl space-y-4" role="status" aria-label="กำลังโหลดคลังข้อสอบ Mock Exam">
          <div className="h-32 w-full animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)]" />
          <div className="h-80 w-full animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)]" />
        </div>
      );
    }
    const selectedSet = allAvailableSets.find((s) => s.id === selectedSetId);
    const totalUniquePool = new Set(
      questionSets.flatMap((s) => s.questions.map((q) => q.id)),
    ).size;

    return (
      <div className="mx-auto max-w-5xl space-y-6">
        {/* Resume banner if autosaved */}
        {pendingResume && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-amber-500/50 bg-amber-500/10 p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
              <div>
                <div className="font-bold text-sm text-[var(--text)]">
                  พบการทำข้อสอบที่บันทึกไว้ค้างอยู่
                </div>
                <p className="text-xs text-[var(--muted)]">
                  {pendingResume.setTitle} · ตอบแล้ว{' '}
                  {Object.values(pendingResume.answers).filter((a) => a.length > 0).length} /{' '}
                  {pendingResume.questions.length} ข้อ
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResumeSession}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-white hover:bg-amber-600"
              >
                <Play className="h-3.5 w-3.5" />
                <span>ทำต่อจากเดิม</span>
              </button>
              <button
                type="button"
                onClick={handleDiscardResume}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--muted)] hover:text-rose-500"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>ทิ้ง</span>
              </button>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 shadow-xs">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--text)]">
            Mock Exam Simulator
          </h1>
          <p className="mt-1.5 text-sm text-[var(--muted)]">
            จำลองการสอบ ISC2 CC ตามสัดส่วนข้อสอบจริง (2 ชั่วโมง · 100 ข้อ) หรือเลือกทำทีละชุดข้อสอบ / นำเข้าไฟล์ JSON เอง
          </p>
        </div>

        {/* Source Selector */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-7 space-y-4">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-xs space-y-4">
              <h2 className="text-base font-bold text-[var(--text)]">
                1. เลือกชุดข้อสอบ (ทั้งหมดในคลัง: {totalUniquePool} ข้อ)
              </h2>

              {/* Weighted 100-Q Mix */}
              <button
                type="button"
                onClick={() => setSourceKind('weighted')}
                className={`flex w-full items-start gap-3 rounded-xl border-2 p-4 text-left transition ${
                  sourceKind === 'weighted'
                    ? 'border-[var(--brand)] bg-[var(--brand-soft)]'
                    : 'border-[var(--border)] bg-[var(--surface-2)]/50 hover:border-[var(--brand)]/60'
                }`}
              >
                <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-[var(--brand)]" />
                <div className="flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-sm text-[var(--text)]">
                      Weighted 100-Q Mix (แนะนำ)
                    </span>
                    <span className="rounded-full bg-[var(--brand)] px-2 py-0.5 font-mono text-[10px] font-bold text-[var(--on-brand)]">
                      100 ข้อ · ถ่วงน้ำหนักจริง
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    สุ่มข้อสอบจากทุกชุดรวมกันตามน้ำหนักโดเมนจริง: D1=24 · D2=17 · D3=20 · D4=22 · D5=17
                  </p>
                </div>
              </button>

              {/* Individual Question Sets */}
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[var(--muted)]">
                  หรือเลือกทำรายชุด ({allAvailableSets.length} ชุด):
                </div>
                {allAvailableSets.map((set) => {
                  const isCustom = set.id.startsWith('custom-');
                  const isSelected =
                    (sourceKind === 'set' || sourceKind === 'custom') &&
                    selectedSetId === set.id;
                  return (
                    <button
                      key={set.id}
                      type="button"
                      onClick={() => {
                        setSelectedSetId(set.id);
                        setSourceKind(isCustom ? 'custom' : 'set');
                      }}
                      className={`flex w-full items-start gap-3 rounded-xl border-2 p-3.5 text-left transition ${
                        isSelected
                          ? 'border-[var(--brand)] bg-[var(--brand-soft)]'
                          : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--brand)]/60'
                      }`}
                    >
                      <Layers className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand)]" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-sm text-[var(--text)]">
                            {set.title}
                          </span>
                          <span className="rounded-md bg-[var(--surface-2)] px-2 py-0.5 font-mono text-[11px] font-bold text-[var(--text)]">
                            {set.questions.length} ข้อ
                          </span>
                        </div>
                        {set.description && (
                          <p className="mt-0.5 text-xs text-[var(--muted)] line-clamp-2">
                            {set.description}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom JSON Import */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                void handleFilesSelected(e.dataTransfer.files);
              }}
              className={`rounded-2xl border-2 border-dashed p-5 transition ${
                isDragging
                  ? 'border-[var(--brand)] bg-[var(--brand-soft)]'
                  : 'border-[var(--border)] bg-[var(--surface)]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Upload className="h-4 w-4 text-[var(--brand)]" />
                  <h3 className="text-sm font-bold text-[var(--text)]">
                    นำเข้าข้อสอบ Custom JSON (ลากวางไฟล์ หรือวางข้อความ)
                  </h3>
                </div>
                <label className="cursor-pointer rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 text-xs font-semibold text-[var(--text)] hover:border-[var(--brand)]">
                  เลือกไฟล์ .json
                  <input
                    type="file"
                    accept=".json,application/json"
                    multiple
                    className="sr-only"
                    onChange={(e) => void handleFilesSelected(e.target.files)}
                  />
                </label>
              </div>

              <textarea
                rows={3}
                value={pasteJson}
                onChange={(e) => setPasteJson(e.target.value)}
                placeholder='วาง JSON ที่นี่ ({ "meta": {...}, "questions": [...] } หรือ [...])'
                className="mt-3 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3 font-mono text-xs text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--brand)] focus:outline-none"
              />
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                {importError ? (
                  <span className="text-xs font-semibold text-rose-500">{importError}</span>
                ) : (
                  <span className="text-xs text-[var(--muted)]">
                    ประมวลผลในเบราว์เซอร์ 100% ไม่ส่งข้อมูลออกไปข้างนอก
                  </span>
                )}
                <button
                  type="button"
                  disabled={!pasteJson.trim()}
                  onClick={() => handleImportText(pasteJson)}
                  className="rounded-xl bg-[var(--surface-2)] border border-[var(--border)] px-3 py-1.5 text-xs font-semibold text-[var(--text)] disabled:opacity-40 hover:border-[var(--brand)]"
                >
                  นำเข้า JSON จากข้อความ
                </button>
              </div>
            </div>
          </div>

          {/* Exam Settings Card */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-xs space-y-5">
              <h2 className="text-base font-bold text-[var(--text)]">2. ตั้งค่าโหมดการสอบ</h2>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setMode('exam')}
                  className={`rounded-xl border-2 p-3.5 text-left transition ${
                    mode === 'exam'
                      ? 'border-[var(--brand)] bg-[var(--brand-soft)]'
                      : 'border-[var(--border)] bg-[var(--surface-2)]/50'
                  }`}
                >
                  <div className="font-bold text-sm text-[var(--text)]">Exam Mode</div>
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    จับเวลา 2 ชม. เฉลยหลังส่งข้อสอบทั้งหมด
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setMode('practice')}
                  className={`rounded-xl border-2 p-3.5 text-left transition ${
                    mode === 'practice'
                      ? 'border-[var(--brand)] bg-[var(--brand-soft)]'
                      : 'border-[var(--border)] bg-[var(--surface-2)]/50'
                  }`}
                >
                  <div className="font-bold text-sm text-[var(--text)]">Practice Mode</div>
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    ไม่จำกัดเวลา ตรวจคำตอบและดูเฉลยไทยได้ทีละข้อ
                  </p>
                </button>
              </div>

              <div className="space-y-2.5 border-t border-[var(--border)] pt-4">
                <label className="flex items-center justify-between gap-2 text-sm cursor-pointer">
                  <span className="text-[var(--text)]">สุ่มลำดับคำถาม (Fisher–Yates)</span>
                  <input
                    type="checkbox"
                    checked={shuffleQuestions}
                    onChange={(e) => setShuffleQuestions(e.target.checked)}
                    className="h-4 w-4 accent-[var(--brand)]"
                  />
                </label>
                <label className="flex items-center justify-between gap-2 text-sm cursor-pointer">
                  <span className="text-[var(--text)]">
                    สุ่มลำดับตัวเลือก (เคารพ lock_option_order)
                  </span>
                  <input
                    type="checkbox"
                    checked={shuffleOptions}
                    onChange={(e) => setShuffleOptions(e.target.checked)}
                    className="h-4 w-4 accent-[var(--brand)]"
                  />
                </label>
              </div>

              <div className="rounded-xl bg-[var(--surface-2)]/70 p-3.5 text-xs text-[var(--muted)] space-y-1">
                <div className="font-semibold text-[var(--text)]">คีย์ลัดระหว่างทำข้อสอบ:</div>
                <div>
                  <kbd className="rounded border border-[var(--border)] bg-[var(--surface)] px-1 font-mono">
                    1–5
                  </kbd>{' '}
                  หรือ{' '}
                  <kbd className="rounded border border-[var(--border)] bg-[var(--surface)] px-1 font-mono">
                    A–E
                  </kbd>{' '}
                  เลือกตัวเลือก ·{' '}
                  <kbd className="rounded border border-[var(--border)] bg-[var(--surface)] px-1 font-mono">
                    ←/→
                  </kbd>{' '}
                  เปลี่ยนข้อ ·{' '}
                  <kbd className="rounded border border-[var(--border)] bg-[var(--surface)] px-1 font-mono">
                    F
                  </kbd>{' '}
                  ปักธง
                </div>
              </div>

              <button
                type="button"
                disabled={sourceKind !== 'weighted' && !selectedSet}
                onClick={handleStartFromSetup}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--brand)] px-5 py-3.5 text-sm font-bold text-[var(--on-brand)] shadow-sm transition hover:bg-[var(--brand-strong)] disabled:opacity-40"
              >
                <Play className="h-4 w-4" />
                <span>
                  เริ่มทำข้อสอบ (
                  {sourceKind === 'weighted' ? 100 : selectedSet?.questions.length ?? 0} ข้อ)
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // STAGE 2: RUNNING EXAM
  // =========================================================================
  if (stage === 'running' && currentQuestion) {
    const answeredCount = questions.filter((q) => (answers[q.id]?.length ?? 0) > 0).length;
    const flaggedCount = questions.filter((q) => Boolean(flagged[q.id])).length;
    const displayOptions = optionOrders[currentQuestion.id] ?? currentQuestion.options;
    const isChecked = activeMode === 'practice' && Boolean(checked[currentQuestion.id]);
    const isLowTime = activeMode === 'exam' && remainingSec <= 300;

    const paletteIndices = questions
      .map((q, idx) => ({ q, idx }))
      .filter(({ q }) => {
        if (paletteFilter === 'unanswered') return (answers[q.id]?.length ?? 0) === 0;
        if (paletteFilter === 'flagged') return Boolean(flagged[q.id]);
        return true;
      });

    return (
      <div className="mx-auto max-w-6xl space-y-4">
        {/* Sticky Exam Header */}
        <div className="sticky top-14 z-30 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)]/95 px-4 py-3 backdrop-blur-md shadow-xs">
          <div className="min-w-0">
            <div className="truncate text-sm font-bold text-[var(--text)]">{activeTitle}</div>
            <div className="text-xs text-[var(--muted)] font-mono">
              ตอบแล้ว {answeredCount}/{questions.length} · ปักธง {flaggedCount} ·{' '}
              {activeMode === 'exam' ? 'Exam Mode' : 'Practice Mode'}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {activeMode === 'exam' && (
              <div
                aria-live="polite"
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-mono text-sm font-bold ${
                  isLowTime
                    ? 'animate-pulse border-rose-500 bg-rose-500/15 text-rose-600 dark:text-rose-400'
                    : 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)]'
                }`}
              >
                <Clock className="h-4 w-4" />
                <span>{formatDuration(remainingSec)}</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => finishExam()}
              className="rounded-xl bg-[var(--brand)] px-4 py-2 text-xs sm:text-sm font-bold text-[var(--on-brand)] hover:bg-[var(--brand-strong)]"
            >
              ส่งข้อสอบ ({answeredCount}/{questions.length})
            </button>
          </div>
        </div>

        {/* Time Warning Banner */}
        {timeWarning && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center justify-between gap-2 rounded-xl border border-amber-500/50 bg-amber-500/15 px-4 py-2.5 text-xs font-semibold text-amber-800 dark:text-amber-200"
          >
            <span className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              {timeWarning}
            </span>
            <button
              type="button"
              onClick={() => setTimeWarning(null)}
              className="underline"
            >
              ปิด
            </button>
          </div>
        )}

        {/* Main Exam Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
          {/* Question Column */}
          <div className="min-w-0 space-y-4">
            <QuestionCard
              question={currentQuestion}
              displayOptions={displayOptions}
              selectedIds={answers[currentQuestion.id] ?? []}
              onToggleOption={toggleOptionForCurrent}
              revealed={isChecked}
              isFlagged={Boolean(flagged[currentQuestion.id])}
              onToggleFlag={toggleFlagForCurrent}
              questionNumber={currentIdx + 1}
              totalQuestions={questions.length}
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
                {activeMode === 'practice' && !isChecked && (
                  <button
                    type="button"
                    disabled={(answers[currentQuestion.id]?.length ?? 0) === 0}
                    onClick={() =>
                      setChecked((prev) => ({ ...prev, [currentQuestion.id]: true }))
                    }
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-40 hover:bg-emerald-700"
                  >
                    <Check className="h-4 w-4" />
                    <span>ตรวจคำตอบ</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={currentIdx >= questions.length - 1}
                  onClick={() =>
                    setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))
                  }
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold text-[var(--text)] disabled:opacity-40 hover:border-[var(--brand)]"
                >
                  <span>ข้อถัดไป</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Question Palette */}
          <aside className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs self-start lg:sticky lg:top-32">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
                สารบัญข้อสอบ
              </h2>
              <span className="font-mono text-xs text-[var(--muted)]">
                {currentIdx + 1}/{questions.length}
              </span>
            </div>

            <div className="mb-3 flex gap-1">
              {(
                [
                  { id: 'all', label: 'ทั้งหมด' },
                  { id: 'unanswered', label: 'ยังไม่ตอบ' },
                  { id: 'flagged', label: 'ปักธง' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPaletteFilter(tab.id)}
                  className={`flex-1 rounded-lg py-1 text-[11px] font-semibold transition ${
                    paletteFilter === tab.id
                      ? 'bg-[var(--brand)] text-[var(--on-brand)]'
                      : 'bg-[var(--surface-2)] text-[var(--muted)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="grid max-h-[45vh] grid-cols-6 gap-1.5 overflow-y-auto pr-1">
              {paletteIndices.map(({ q, idx }) => {
                const isAnswered = (answers[q.id]?.length ?? 0) > 0;
                const isFlag = Boolean(flagged[q.id]);
                const isCurrent = idx === currentIdx;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={`relative flex h-8 items-center justify-center rounded-lg border font-mono text-xs font-bold transition ${
                      isCurrent
                        ? 'ring-2 ring-sky-500 border-sky-500'
                        : isAnswered
                          ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand-strong)] dark:text-[var(--brand)]'
                          : 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)]'
                    }`}
                  >
                    {idx + 1}
                    {isFlag && (
                      <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-amber-500" />
                    )}
                  </button>
                );
              })}
            </div>
          </aside>
        </div>
      </div>
    );
  }

  // =========================================================================
  // STAGE 3: RESULTS
  // =========================================================================
  if (stage === 'results' && resultsAnalytics) {
    const filteredReview = questions
      .map((q, idx) => ({ q, idx }))
      .filter(({ q }) => {
        if (reviewFilter === 'missed') return !isQuestionCorrect(q, answers[q.id] ?? []);
        if (reviewFilter === 'flagged') return Boolean(flagged[q.id]);
        return true;
      });

    return (
      <div className="mx-auto max-w-5xl space-y-6">
        {/* Result Summary Hero */}
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                  resultsAnalytics.passed
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                }`}
              >
                {resultsAnalytics.passed ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    <span>ผ่านเกณฑ์จำลอง (~700/1000)</span>
                  </>
                ) : (
                  <>
                    <ShieldAlert className="h-4 w-4" />
                    <span>ยังไม่ถึงเกณฑ์ ~700/1000 — แนะนำทบทวนจุดอ่อนแล้วสอบซ้ำ</span>
                  </>
                )}
              </span>
              <h1 className="mt-3 text-2xl font-extrabold text-[var(--text)]">
                สรุปผลสอบ: {activeTitle}
              </h1>
              <p className="mt-1 text-xs text-[var(--muted)]">
                เวลาที่ใช้: {formatDuration(elapsedSec)} · โหมด:{' '}
                {activeMode === 'exam' ? 'Exam Mode' : 'Practice Mode'}
              </p>
            </div>

            <div className="flex items-baseline gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)]/70 px-5 py-3">
              <div className="text-center">
                <div className="font-mono text-3xl font-extrabold text-[var(--brand)]">
                  ~{resultsAnalytics.scaledScore}
                </div>
                <div className="text-[11px] font-semibold text-[var(--muted)]">
                  Scale ประมาณ / 1000
                </div>
              </div>
              <div className="h-10 w-px bg-[var(--border)]" />
              <div className="text-center">
                <div className="font-mono text-2xl font-extrabold text-[var(--text)]">
                  {resultsAnalytics.correct}/{resultsAnalytics.total}
                </div>
                <div className="text-[11px] font-semibold text-[var(--muted)]">
                  {resultsAnalytics.percent}% ถูกต้อง
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/8 px-4 py-2.5 text-xs text-[var(--text)]">
            <strong>Disclaimer:</strong> คะแนน ~{resultsAnalytics.scaledScore}/1000 เป็นการคำนวณเชิงเส้นโดยประมาณเพื่อช่วยประเมินความพร้อม{' '}
            <strong>ไม่ใช่คะแนนทางการของ ISC2 และไม่ใช่ระบบ CAT จริง</strong>
          </div>

          {/* Action Toolbar */}
          <div className="no-print mt-5 flex flex-wrap items-center gap-2.5">
            {resultsAnalytics.missedQuestions.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  startSession(
                    `${activeSetId}-missed`,
                    `Retake Missed (${resultsAnalytics.missedQuestions.length} ข้อ) — ${activeTitle}`,
                    resultsAnalytics.missedQuestions,
                    'practice',
                    true,
                    shuffleOptions,
                  )
                }
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--brand)] px-4 py-2.5 text-xs sm:text-sm font-bold text-[var(--on-brand)] hover:bg-[var(--brand-strong)]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>
                  Retake Missed ({resultsAnalytics.missedQuestions.length} ข้อที่ผิด)
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                downloadBlob(
                  `isc2-cc-results-${Date.now()}.json`,
                  JSON.stringify(
                    {
                      title: activeTitle,
                      timestamp: new Date().toISOString(),
                      score: resultsAnalytics.correct,
                      total: resultsAnalytics.total,
                      percent: resultsAnalytics.percent,
                      approx_scaled_score: resultsAnalytics.scaledScore,
                      domain_breakdown: resultsAnalytics.domainStats,
                      answers,
                    },
                    null,
                    2,
                  ),
                  'application/json',
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2 text-xs font-semibold text-[var(--text)] hover:border-[var(--brand)]"
            >
              <FileJson className="h-4 w-4 text-sky-500" />
              <span>Export JSON</span>
            </button>

            <button
              type="button"
              onClick={() => exportExamCsv(activeTitle, questions, answers)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2 text-xs font-semibold text-[var(--text)] hover:border-[var(--brand)]"
            >
              <FileSpreadsheet className="h-4 w-4 text-emerald-500" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2 text-xs font-semibold text-[var(--text)] hover:border-[var(--brand)]"
            >
              <Printer className="h-4 w-4" />
              <span>พิมพ์รายงาน</span>
            </button>

            <button
              type="button"
              onClick={() => setStage('setup')}
              className="ml-auto inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--muted)] hover:border-[var(--brand)] hover:text-[var(--text)]"
            >
              <Download className="h-4 w-4 rotate-180" />
              <span>เลือกชุดข้อสอบใหม่</span>
            </button>
          </div>
        </div>

        {/* Domain Performance Bar Chart + Weak Subtopics */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-7 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-xs">
            <h2 className="text-base font-bold text-[var(--text)]">
              คะแนนแยกตาม 5 โดเมน (เกณฑ์ 70%)
            </h2>
            <p className="mb-4 text-xs text-[var(--muted)]">
              เส้นประสีแดงแสดงเกณฑ์เป้าหมาย 70% ต่อโดเมน
            </p>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={resultsAnalytics.domainStats}
                  margin={{ top: 10, right: 16, left: -12, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis
                    dataKey="code"
                    tick={{ fill: 'var(--muted)', fontSize: 12, fontWeight: 700 }}
                  />
                  <YAxis
                    domain={[0, 100]}
                    unit="%"
                    tick={{ fill: 'var(--muted)', fontSize: 11 }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--surface)',
                      borderColor: 'var(--border)',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                    formatter={(val: number, _name, item) => [
                      `${val}% (${item.payload.correct}/${item.payload.total} ข้อ)`,
                      item.payload.name,
                    ]}
                  />
                  <ReferenceLine
                    y={70}
                    stroke="#ef4444"
                    strokeDasharray="4 4"
                    strokeWidth={2}
                  />
                  <Bar dataKey="percent" radius={[8, 8, 0, 0]} maxBarSize={52}>
                    {resultsAnalytics.domainStats.map((entry) => (
                      <Cell key={entry.code} fill={entry.barColor} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-xs">
            <h2 className="text-base font-bold text-[var(--text)]">
              หัวข้อย่อยที่ควรทบทวน (Weak Subtopics)
            </h2>
            <p className="mb-3 text-xs text-[var(--muted)]">
              หัวข้อที่ได้ต่ำกว่า 70% — คลิกเพื่อกลับไปอ่านบทเรียนของโดเมนนั้น
            </p>
            {resultsAnalytics.weakSubtopics.length === 0 ? (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-700 dark:text-emerald-300">
                เยี่ยมมาก! ไม่มีหัวข้อย่อยใดต่ำกว่า 70% ในการสอบครั้งนี้
              </div>
            ) : (
              <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                {resultsAnalytics.weakSubtopics.map((ws) => {
                  const dm = getDomainMeta(ws.domainId);
                  return (
                    <Link
                      key={`${ws.domainId}-${ws.subtopic}`}
                      to={`/domain/${ws.domainId}`}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 px-3 py-2 text-xs transition hover:border-[var(--brand)]"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <DomainBadge domainId={ws.domainId} />
                          <span className="truncate font-semibold text-[var(--text)]">
                            {ws.subtopic}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-[var(--muted)]">
                          อ่านทบทวน {dm.shortName} →
                        </div>
                      </div>
                      <span className="shrink-0 font-mono font-bold text-rose-600 dark:text-rose-400">
                        ผิด {ws.wrong}/{ws.total}
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Full Answer Review */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-[var(--text)]">
              เฉลยละเอียดรายข้อ ({filteredReview.length} ข้อ)
            </h2>
            <div className="no-print flex gap-1.5">
              {(
                [
                  { id: 'all', label: `ทั้งหมด (${questions.length})` },
                  {
                    id: 'missed',
                    label: `เฉพาะข้อที่ผิด (${resultsAnalytics.missedQuestions.length})`,
                  },
                  {
                    id: 'flagged',
                    label: `ปักธง (${questions.filter((q) => flagged[q.id]).length})`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setReviewFilter(tab.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    reviewFilter === tab.id
                      ? 'bg-[var(--brand)] text-[var(--on-brand)]'
                      : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            {filteredReview.map(({ q, idx }) => (
              <div key={q.id} className="print-break-inside-avoid">
                <QuestionCard
                  question={q}
                  displayOptions={optionOrders[q.id] ?? q.options}
                  selectedIds={answers[q.id] ?? []}
                  onToggleOption={() => {}}
                  revealed={true}
                  isFlagged={Boolean(flagged[q.id])}
                  questionNumber={idx + 1}
                  totalQuestions={questions.length}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return null;
}
