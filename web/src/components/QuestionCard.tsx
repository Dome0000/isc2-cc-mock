import { CheckCircle2, Flag, HelpCircle, Lightbulb, Sparkles, XCircle } from 'lucide-react';
import type { Question, QuestionOption } from '../types/exam';
import { isQuestionCorrect } from '../utils/exam';
import { DomainBadge } from './DomainBadge';

interface QuestionCardProps {
  question: Question;
  displayOptions: QuestionOption[];
  selectedIds: string[];
  onToggleOption: (optionId: string) => void;
  revealed: boolean;
  isFlagged?: boolean;
  onToggleFlag?: () => void;
  questionNumber?: number;
  totalQuestions?: number;
}

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export function QuestionCard({
  question,
  displayOptions,
  selectedIds,
  onToggleOption,
  revealed,
  isFlagged = false,
  onToggleFlag,
  questionNumber,
  totalQuestions,
}: QuestionCardProps) {
  const isMulti = question.question_type === 'multiple' || question.correct_answers.length > 1;
  const correctSet = new Set(question.correct_answers);
  const selectedSet = new Set(selectedIds);
  const isAllCorrect = revealed ? isQuestionCorrect(question, selectedIds) : false;

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 shadow-sm">
      {/* Meta header */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {typeof questionNumber === 'number' && (
            <span className="inline-flex items-center rounded-lg bg-[var(--surface-2)] px-2.5 py-1 font-mono text-xs font-bold text-[var(--text)]">
              ข้อ {questionNumber}
              {typeof totalQuestions === 'number' ? ` / ${totalQuestions}` : ''}
            </span>
          )}
          <DomainBadge domainId={question.domain_id} showName />
          <span className="rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-0.5 text-xs font-medium text-[var(--muted)]">
            {question.subtopic}
          </span>
          <span className="rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-2 py-0.5 font-mono text-[11px] uppercase text-[var(--muted)]">
            {question.difficulty}
          </span>
          {question.is_scenario && (
            <span className="inline-flex items-center gap-1 rounded-full border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-[11px] font-semibold text-sky-700 dark:text-sky-300">
              <Sparkles className="h-3 w-3" />
              Scenario
            </span>
          )}
          {isMulti && (
            <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
              เลือกได้หลายข้อ ({question.correct_answers.length} คำตอบ)
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] text-[var(--muted)]">{question.id}</span>
          {onToggleFlag && (
            <button
              type="button"
              onClick={onToggleFlag}
              aria-pressed={isFlagged}
              title="ปักธงทบทวน (คีย์ลัด F)"
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                isFlagged
                  ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                  : 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)] hover:border-amber-500/60 hover:text-[var(--text)]'
              }`}
            >
              <Flag className={`h-3.5 w-3.5 ${isFlagged ? 'fill-current' : ''}`} />
              <span>{isFlagged ? 'ปักธงแล้ว' : 'ปักธง (F)'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Stem */}
      <h2 className="mb-5 text-base sm:text-lg font-semibold leading-relaxed text-[var(--text)]">
        {question.question}
      </h2>

      {/* Options */}
      <div className="space-y-2.5" role={isMulti ? 'group' : 'radiogroup'} aria-label="ตัวเลือกคำตอบ">
        {displayOptions.map((opt, idx) => {
          const letter = LETTERS[idx] ?? String(idx + 1);
          const isSelected = selectedSet.has(opt.id);
          const isCorrectOption = correctSet.has(opt.id);

          let containerClass =
            'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--brand)] hover:bg-[var(--surface-2)]/60';
          let badgeClass =
            'border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)]';

          if (!revealed && isSelected) {
            containerClass =
              'border-[var(--brand)] bg-[var(--brand-soft)] shadow-xs';
            badgeClass =
              'border-[var(--brand)] bg-[var(--brand)] text-[var(--on-brand)]';
          } else if (revealed) {
            if (isCorrectOption) {
              containerClass =
                'border-emerald-500 bg-emerald-500/10 text-[var(--text)]';
              badgeClass =
                'border-emerald-600 bg-emerald-600 text-white';
            } else if (isSelected && !isCorrectOption) {
              containerClass =
                'border-rose-500 bg-rose-500/10 text-[var(--text)]';
              badgeClass =
                'border-rose-600 bg-rose-600 text-white';
            } else {
              containerClass =
                'border-[var(--border)] bg-[var(--surface)] opacity-75';
            }
          }

          return (
            <button
              key={opt.id}
              type="button"
              disabled={revealed}
              onClick={() => onToggleOption(opt.id)}
              aria-pressed={isSelected}
              className={`flex w-full items-start gap-3 rounded-xl border-2 px-4 py-3 text-left transition ${containerClass} ${
                revealed ? 'cursor-default' : 'cursor-pointer'
              }`}
            >
              <span
                className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border font-mono text-xs font-bold transition ${badgeClass}`}
              >
                {letter}
              </span>
              <span className="flex-1 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
                {opt.text}
              </span>
              {revealed && isCorrectOption && (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              )}
              {revealed && isSelected && !isCorrectOption && (
                <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
              )}
            </button>
          );
        })}
      </div>

      {/* Explanation panel */}
      {revealed && (
        <div
          className={`mt-5 rounded-xl border p-4 sm:p-5 ${
            isAllCorrect
              ? 'border-emerald-500/40 bg-emerald-500/5'
              : 'border-rose-500/40 bg-rose-500/5'
          }`}
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-bold">
              {isAllCorrect ? (
                <>
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-emerald-700 dark:text-emerald-300">
                    ถูกต้อง!
                  </span>
                </>
              ) : (
                <>
                  <XCircle className="h-5 w-5 text-rose-600 dark:text-rose-400" />
                  <span className="text-rose-700 dark:text-rose-300">
                    {selectedIds.length === 0 ? 'ยังไม่ได้ตอบ' : 'ยังไม่ถูกต้อง'}
                  </span>
                </>
              )}
            </div>
            <div className="font-mono text-xs text-[var(--muted)]">
              คำตอบที่ถูก:{' '}
              {displayOptions
                .map((o, i) => (correctSet.has(o.id) ? LETTERS[i] : null))
                .filter(Boolean)
                .join(', ')}
            </div>
          </div>

          <p className="text-sm leading-relaxed text-[var(--text)]">
            {question.explanation_th.correct_reason}
          </p>

          {Object.keys(question.explanation_th.option_explanations ?? {}).length > 0 && (
            <ul className="mt-3 space-y-1.5 border-t border-[var(--border)] pt-3 text-sm">
              {displayOptions.map((opt, idx) => {
                const expl = question.explanation_th.option_explanations[opt.id];
                if (!expl) return null;
                const letter = LETTERS[idx] ?? String(idx + 1);
                const isCorrectOpt = correctSet.has(opt.id);
                return (
                  <li key={opt.id} className="flex items-start gap-2 text-[var(--text)]">
                    <span
                      className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded font-mono text-[11px] font-bold ${
                        isCorrectOpt
                          ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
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
            <div className="mt-3 flex items-start gap-2 rounded-lg bg-[var(--surface)]/80 px-3 py-2 text-xs sm:text-sm border border-[var(--border)]">
              <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
              <div>
                <span className="font-semibold text-[var(--text)]">Key Takeaway: </span>
                <span className="text-[var(--muted)]">{question.explanation_th.key_takeaway}</span>
              </div>
            </div>
          )}

          {question.explanation_th.exam_tip && (
            <div className="mt-2 flex items-start gap-2 rounded-lg bg-[var(--surface)]/80 px-3 py-2 text-xs sm:text-sm border border-[var(--border)]">
              <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-sky-500" />
              <div>
                <span className="font-semibold text-[var(--text)]">Exam Tip: </span>
                <span className="text-[var(--muted)]">{question.explanation_th.exam_tip}</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
