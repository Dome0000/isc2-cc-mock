import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  RotateCcw,
  Shuffle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { DomainBadge } from '../components/DomainBadge';
import { DOMAINS_META } from '../constants/domains';
import { useAppState } from '../context/AppStateContext';
import { loadFlashcards, type FlashcardItem } from '../lib/data';
import { cryptoShuffle } from '../utils/exam';

export function FlashcardsPage() {
  const [searchParams] = useSearchParams();
  const { flashcardStatus, setFlashcardMark, resetFlashcards } = useAppState();

  const initialDomain = Number(searchParams.get('domain')) || 0;
  const targetCardId = searchParams.get('id') || '';

  const [flashcards, setFlashcards] = useState<FlashcardItem[] | null>(null);
  const [domainFilter, setDomainFilter] = useState<number>(initialDomain);
  const [reviewUnsureOnly, setReviewUnsureOnly] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadFlashcards().then((cards) => {
      if (!cancelled) setFlashcards(cards);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const paramDomain = searchParams.get('domain');
    if (paramDomain !== null) {
      setDomainFilter(Number(paramDomain) || 0);
    }
  }, [searchParams]);

  const deck = useMemo(() => {
    if (!flashcards) return [];
    const filtered = flashcards.filter((fc) => {
      if (domainFilter > 0 && fc.domain !== domainFilter) return false;
      if (reviewUnsureOnly && flashcardStatus[fc.id] !== 'unsure') return false;
      return true;
    });
    return shuffleSeed > 0 ? cryptoShuffle(filtered) : filtered;
  }, [flashcards, domainFilter, reviewUnsureOnly, shuffleSeed, flashcardStatus]);

  useEffect(() => {
    setFlipped(false);
    if (targetCardId) {
      const idx = deck.findIndex((c) => c.id === targetCardId);
      if (idx >= 0) {
        setCurrentIdx(idx);
        return;
      }
    }
    setCurrentIdx((prev) => (prev >= deck.length ? 0 : prev));
  }, [domainFilter, reviewUnsureOnly, shuffleSeed, targetCardId, deck.length]);

  const currentCard = deck[currentIdx] ?? null;

  const knownCount = (flashcards ?? []).filter((c) => flashcardStatus[c.id] === 'known').length;
  const unsureCount = (flashcards ?? []).filter((c) => flashcardStatus[c.id] === 'unsure').length;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.key === 'ArrowRight') {
        setFlipped(false);
        setCurrentIdx((i) => (deck.length > 0 ? Math.min(deck.length - 1, i + 1) : 0));
      } else if (e.key === 'ArrowLeft') {
        setFlipped(false);
        setCurrentIdx((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [deck.length]);

  const handleMark = (status: 'known' | 'unsure') => {
    if (!currentCard) return;
    const current = flashcardStatus[currentCard.id];
    setFlashcardMark(currentCard.id, current === status ? null : status);
    if (currentIdx < deck.length - 1) {
      setFlipped(false);
      setCurrentIdx((i) => i + 1);
    }
  };

  if (!flashcards) {
    return (
      <div className="mx-auto max-w-4xl space-y-4" role="status" aria-label="กำลังโหลด Flashcards">
        <div className="h-28 w-full animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)]" />
        <div className="h-72 w-full animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)]" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Header & Controls */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-[var(--text)]">
              Flashcards ({flashcards.length} ใบ)
            </h1>
            <p className="mt-1 text-sm text-[var(--muted)]">
              คลิกการ์ดหรือกด Space เพื่อพลิกดูคำตอบ · กด ← / → เพื่อเปลี่ยนใบ
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
            <span className="rounded-lg bg-emerald-500/12 px-2.5 py-1 font-bold text-emerald-700 dark:text-emerald-300">
              รู้แล้ว: {knownCount}
            </span>
            <span className="rounded-lg bg-amber-500/12 px-2.5 py-1 font-bold text-amber-700 dark:text-amber-300">
              ยังไม่แน่ใจ: {unsureCount}
            </span>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-[var(--border)] pt-4">
          <select
            aria-label="กรองการ์ดตามโดเมน"
            value={domainFilter}
            onChange={(e) => {
              setDomainFilter(Number(e.target.value));
              setCurrentIdx(0);
            }}
            className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 text-xs font-semibold text-[var(--text)]"
          >
            <option value={0}>ทุกโดเมน ({flashcards.length} ใบ)</option>
            {DOMAINS_META.map((d) => (
              <option key={d.id} value={d.id}>
                D{d.id}: {d.shortName}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => {
              setReviewUnsureOnly((v) => !v);
              setCurrentIdx(0);
            }}
            aria-pressed={reviewUnsureOnly}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              reviewUnsureOnly
                ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                : 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] hover:border-[var(--brand)]'
            }`}
          >
            <HelpCircle className="h-3.5 w-3.5" />
            <span>ทบทวนเฉพาะที่ยังไม่แน่ใจ ({unsureCount})</span>
          </button>

          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setShuffleSeed((s) => s + 1);
                setCurrentIdx(0);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 text-xs font-semibold text-[var(--text)] hover:border-[var(--brand)]"
            >
              <Shuffle className="h-3.5 w-3.5" />
              <span>สับการ์ด</span>
            </button>
            <button
              type="button"
              onClick={resetFlashcards}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 text-xs font-semibold text-[var(--muted)] hover:border-rose-500/50 hover:text-rose-500"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>ล้างสถิติ</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3D Flip Card Stage */}
      {currentCard ? (
        <div className="space-y-5">
          <div className="flex items-center justify-between text-xs font-mono text-[var(--muted)] px-1">
            <span>
              ใบที่ {currentIdx + 1} / {deck.length}
            </span>
            <span>{currentCard.id}</span>
          </div>

          <div className="perspective-1200 mx-auto max-w-2xl">
            <button
              type="button"
              onClick={() => setFlipped((f) => !f)}
              aria-label={flipped ? 'พลิกกลับด้านหน้า' : 'พลิกดูคำตอบ'}
              className={`preserve-3d relative min-h-[280px] sm:min-h-[300px] w-full cursor-pointer text-left transition-transform duration-500 ${
                flipped ? 'rotate-y-180' : ''
              }`}
            >
              {/* Front */}
              <div className="backface-hidden absolute inset-0 flex flex-col justify-between rounded-3xl border-2 border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 shadow-md">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <DomainBadge domainId={currentCard.domain} showName />
                    <span className="rounded-full bg-[var(--surface-2)] px-2.5 py-0.5 text-xs font-medium text-[var(--muted)]">
                      {currentCard.subtopic}
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                    Question
                  </span>
                </div>

                <div className="my-auto py-4 text-center">
                  <p className="text-lg sm:text-xl font-bold leading-relaxed text-[var(--text)]">
                    {currentCard.front}
                  </p>
                </div>

                <div className="text-center text-xs text-[var(--muted)]">
                  คลิกการ์ดหรือกด Space เพื่อดูคำตอบ
                </div>
              </div>

              {/* Back */}
              <div className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col justify-between rounded-3xl border-2 border-[var(--brand)] bg-gradient-to-br from-emerald-500/10 via-[var(--surface)] to-teal-500/10 p-6 sm:p-8 shadow-md">
                <div className="flex items-center justify-between gap-2">
                  <DomainBadge domainId={currentCard.domain} showName />
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--brand)]">
                    Answer
                  </span>
                </div>

                <div className="my-auto py-4 text-center">
                  <p className="text-base sm:text-lg font-semibold leading-relaxed text-[var(--text)]">
                    {currentCard.back}
                  </p>
                </div>

                <div className="text-center text-xs text-[var(--muted)]">
                  คลิกอีกครั้งเพื่อพลิกกลับ
                </div>
              </div>
            </button>
          </div>

          {/* Action Controls */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              disabled={currentIdx === 0}
              onClick={() => {
                setFlipped(false);
                setCurrentIdx((i) => Math.max(0, i - 1));
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold text-[var(--text)] disabled:opacity-40 hover:border-[var(--brand)]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>ก่อนหน้า</span>
            </button>

            <button
              type="button"
              onClick={() => handleMark('unsure')}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                flashcardStatus[currentCard.id] === 'unsure'
                  ? 'border-amber-500 bg-amber-500 text-white'
                  : 'border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20'
              }`}
            >
              <HelpCircle className="h-4 w-4" />
              <span>ยังไม่แน่ใจ</span>
            </button>

            <button
              type="button"
              onClick={() => handleMark('known')}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                flashcardStatus[currentCard.id] === 'known'
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : 'border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20'
              }`}
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>รู้แล้ว</span>
            </button>

            <button
              type="button"
              disabled={currentIdx >= deck.length - 1}
              onClick={() => {
                setFlipped(false);
                setCurrentIdx((i) => Math.min(deck.length - 1, i + 1));
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold text-[var(--text)] disabled:opacity-40 hover:border-[var(--brand)]"
            >
              <span>ถัดไป</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center text-sm text-[var(--muted)]">
          {reviewUnsureOnly
            ? 'ยังไม่มีการ์ดที่ปักว่า "ยังไม่แน่ใจ" — ปิดโหมดนี้เพื่อดูการ์ดทั้งหมด'
            : 'ไม่พบการ์ดในตัวกรองที่เลือก'}
        </div>
      )}
    </div>
  );
}
