import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  Grid3X3,
  Info,
  ShieldCheck,
  TrendingDown,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { WidgetProps } from './types';

type TabMode = 'matrix' | 'ale';
type TreatmentKey = 'mitigate' | 'transfer' | 'avoid' | 'accept';

interface RiskLevelMeta {
  label: string;
  labelTh: string;
  badgeClass: string;
  barClass: string;
}

interface TreatmentMeta {
  key: TreatmentKey;
  titleEn: string;
  titleTh: string;
  shortDesc: string;
  exampleTh: string;
  examTipTh: string;
  calcResidual: (likelihood: number, impact: number) => {
    likelihood: number;
    impact: number;
    score: number;
    noteTh: string;
  };
}

const LIKELIHOOD_LABELS = [
  '1 · ยากมาก (Rare)',
  '2 · น้อย (Unlikely)',
  '3 · ปานกลาง (Possible)',
  '4 · บ่อย (Likely)',
  '5 · เกือบแน่นอน (Almost Certain)',
];

const IMPACT_LABELS = [
  '1 · น้อยมาก (Negligible)',
  '2 · ต่ำ (Minor)',
  '3 · ปานกลาง (Moderate)',
  '4 · สูง (Major)',
  '5 · วิกฤต (Catastrophic)',
];

function getRiskLevel(score: number): RiskLevelMeta {
  if (score === 0) {
    return {
      label: 'Eliminated',
      labelTh: 'ไม่มีความเสี่ยง (0)',
      badgeClass:
        'border-emerald-500/40 bg-emerald-500/15 text-emerald-800 dark:text-emerald-300',
      barClass: 'bg-emerald-500',
    };
  }
  if (score <= 4) {
    return {
      label: 'Low',
      labelTh: 'ต่ำ (Low)',
      badgeClass:
        'border-emerald-500/40 bg-emerald-500/15 text-emerald-800 dark:text-emerald-300',
      barClass: 'bg-emerald-500',
    };
  }
  if (score <= 9) {
    return {
      label: 'Medium',
      labelTh: 'ปานกลาง (Medium)',
      badgeClass:
        'border-amber-500/40 bg-amber-500/15 text-amber-800 dark:text-amber-300',
      barClass: 'bg-amber-500',
    };
  }
  if (score <= 15) {
    return {
      label: 'High',
      labelTh: 'สูง (High)',
      badgeClass:
        'border-orange-500/40 bg-orange-500/15 text-orange-800 dark:text-orange-300',
      barClass: 'bg-orange-500',
    };
  }
  return {
    label: 'Critical',
    labelTh: 'วิกฤต (Critical)',
    badgeClass:
      'border-rose-500/40 bg-rose-500/15 text-rose-800 dark:text-rose-300',
    barClass: 'bg-rose-600',
  };
}

function getCellColor(score: number, selected: boolean): string {
  const ring = selected
    ? 'ring-2 ring-[var(--text)] ring-offset-2 ring-offset-[var(--surface)] scale-[1.03] font-extrabold'
    : 'hover:opacity-90';
  if (score <= 4) {
    return `bg-emerald-100 text-emerald-950 border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-200 dark:border-emerald-700/70 ${ring}`;
  }
  if (score <= 9) {
    return `bg-amber-100 text-amber-950 border-amber-300 dark:bg-amber-950/70 dark:text-amber-200 dark:border-amber-700/70 ${ring}`;
  }
  if (score <= 15) {
    return `bg-orange-200 text-orange-950 border-orange-400 dark:bg-orange-950/75 dark:text-orange-200 dark:border-orange-700/70 ${ring}`;
  }
  return `bg-rose-200 text-rose-950 border-rose-400 dark:bg-rose-950/80 dark:text-rose-200 dark:border-rose-700/70 ${ring}`;
}

const TREATMENTS: TreatmentMeta[] = [
  {
    key: 'mitigate',
    titleEn: 'Mitigate / Reduce',
    titleTh: 'ลดความเสี่ยง',
    shortDesc: 'ติดตั้ง Security Controls เพื่อลดโอกาสเกิด (Likelihood) หรือผลกระทบ (Impact)',
    exampleTh:
      'ตัวอย่าง: บังคับใช้ MFA, เข้ารหัสฐานข้อมูลลูกค้า (AES-256), ทำ Offline Immutable Backup และแพตช์ช่องโหว่สม่ำเสมอเพื่อลดโอกาสและผลกระทบจาก Ransomware',
    examTipTh:
      'ISC2 เน้นว่า Mitigation ไม่ได้ทำให้ความเสี่ยงเป็น 0 — ความเสี่ยงที่เหลืออยู่หลังติด Control เรียกว่า Residual Risk',
    calcResidual: (l, i) => {
      const nl = Math.max(1, Math.ceil(l * 0.45));
      const ni = Math.max(1, Math.ceil(i * 0.6));
      return {
        likelihood: nl,
        impact: ni,
        score: nl * ni,
        noteTh: `Controls ช่วยลด Likelihood เหลือ ${nl} และลด Impact เหลือ ${ni}`,
      };
    },
  },
  {
    key: 'transfer',
    titleEn: 'Transfer / Share',
    titleTh: 'โอนย้ายความเสี่ยง',
    shortDesc: 'โอนภาระความเสียหายทางการเงินให้บุคคลที่สาม เช่น ประกันภัยไซเบอร์ หรือ Outsource พร้อม SLA',
    exampleTh:
      'ตัวอย่าง: ซื้อกรมธรรม์ Cyber Insurance คุ้มครองค่าเสียหายจาก Data Breach หรือจ้างผู้ให้บริการ Payment Gateway (PCI DSS) จัดการข้อมูลบัตรเครดิตแทน',
    examTipTh:
      'จุดหลอกข้อสอบ: Transfer โอนได้เฉพาะภาระทางการเงิน/การดำเนินงาน แต่ "Accountability (ความรับผิดชอบสูงสุด)" และชื่อเสียงองค์กรโอนไม่ได้!',
    calcResidual: (l, i) => {
      const ni = Math.max(1, Math.ceil(i * 0.5));
      return {
        likelihood: l,
        impact: ni,
        score: l * ni,
        noteTh: `โอกาสเกิดเหตุยังคงเดิม (${l}) แต่ผลกระทบทางการเงินลดเหลือ ${ni} (ยังเหลือความเสี่ยงด้านชื่อเสียง)`,
      };
    },
  },
  {
    key: 'avoid',
    titleEn: 'Avoid',
    titleTh: 'หลีกเลี่ยงความเสี่ยง',
    shortDesc: 'ยกเลิกกิจกรรม ระบบ หรือฟีเจอร์ที่สร้างความเสี่ยงนั้นโดยสิ้นเชิง',
    exampleTh:
      'ตัวอย่าง: ปิดให้บริการระบบ Legacy Web App ที่หยุดซัปพอร์ตแล้ว หรือเลือกไม่จัดเก็บเลขบัตรเครดิตลูกค้าไว้ในเซิร์ฟเวอร์ขององค์กรเลย',
    examTipTh:
      'Avoid เป็นวิธีเดียวที่ลดความเสี่ยงของกิจกรรมนั้นจนเกือบเป็น 0 แต่ต้องแลกกับการเสียโอกาสทางธุรกิจ (Business Opportunity)',
    calcResidual: () => ({
      likelihood: 0,
      impact: 0,
      score: 0,
      noteTh: 'ยุติกิจกรรมที่มีความเสี่ยง ทำให้ความเสี่ยงเฉพาะจุดนี้ลดลงเป็น 0',
    }),
  },
  {
    key: 'accept',
    titleEn: 'Accept',
    titleTh: 'ยอมรับความเสี่ยง',
    shortDesc: 'ไม่ติด Control เพิ่มเพราะความเสี่ยงอยู่ใน Risk Appetite หรือค่าป้องกันแพงกว่าความเสียหาย',
    exampleTh:
      'ตัวอย่าง: เซิร์ฟเวอร์ทดสอบภายในไม่มีข้อมูลสำคัญ ค่าซื้ออุปกรณ์ป้องกันปีละ 500,000 บาท แพงกว่าความเสียหายที่อาจเกิด ผู้บริหารจึงลงนามยอมรับความเสี่ยงอย่างเป็นทางการ',
    examTipTh:
      'การ Accept ต้องได้รับการอนุมัติจากผู้บริหารระดับสูง (Senior Management / Risk Owner) เป็นลายลักษณ์อักษร ไม่ใช่ทีม IT ตัดสินใจเงียบๆ เอง',
    calcResidual: (l, i) => ({
      likelihood: l,
      impact: i,
      score: l * i,
      noteTh:
        l * i >= 10
          ? 'คำเตือน: คะแนนความเสี่ยงอยู่ระดับสูง/วิกฤต ปกติจะเกิน Risk Appetite ไม่ควร Accept โดยไม่มีเหตุผลระดับผู้บริหาร!'
          : 'คะแนนความเสี่ยงยังคงเดิม แต่อยู่ในเกณฑ์ที่องค์กรอาจพิจารณาอนุมัติยอมรับได้',
    }),
  },
];

function formatBaht(val: number): string {
  return `${Math.round(val).toLocaleString('th-TH')} บาท`;
}

export default function RiskMatrixSimWidget(_props: WidgetProps) {
  const [tab, setTab] = useState<TabMode>('matrix');

  // Tab 1 state
  const [likelihood, setLikelihood] = useState<number>(4);
  const [impact, setImpact] = useState<number>(4);
  const [treatmentKey, setTreatmentKey] = useState<TreatmentKey>('mitigate');

  // Tab 2 state (SLE / ALE)
  const [assetValue, setAssetValue] = useState<number>(2000000);
  const [efPercent, setEfPercent] = useState<number>(40);
  const [aro, setAro] = useState<number>(0.5);
  const [controlEffectiveness, setControlEffectiveness] = useState<number>(80);
  const [annualControlCost, setAnnualControlCost] = useState<number>(250000);

  const inherentScore = likelihood * impact;
  const inherentMeta = getRiskLevel(inherentScore);
  const selectedTreatment =
    TREATMENTS.find((t) => t.key === treatmentKey) ?? TREATMENTS[0];
  const residual = useMemo(
    () => selectedTreatment.calcResidual(likelihood, impact),
    [selectedTreatment, likelihood, impact],
  );
  const residualMeta = getRiskLevel(residual.score);

  // SLE / ALE math
  const sle = assetValue * (efPercent / 100);
  const aleBefore = sle * aro;
  const aleReduction = aleBefore * (controlEffectiveness / 100);
  const aleAfter = aleBefore - aleReduction;
  const netBenefit = aleReduction - annualControlCost;
  const isCostEffective = annualControlCost < aleReduction;

  return (
    <section
      aria-label="Risk Matrix และเครื่องคำนวณ SLE/ALE"
      className="my-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 shadow-sm"
    >
      {/* Header & Mode Switcher */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--brand-soft)] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[var(--brand-strong)] dark:text-[var(--brand)]">
            Interactive Lab · Domain 1
          </span>
          <h3 className="mt-1 text-base sm:text-lg font-bold text-[var(--text)]">
            จำลอง Risk Matrix, การจัดการความเสี่ยง &amp; คำนวณ SLE / ALE
          </h3>
        </div>

        <div
          role="tablist"
          aria-label="โหมดการจำลองความเสี่ยง"
          className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'matrix'}
            onClick={() => setTab('matrix')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs sm:text-sm font-semibold transition cursor-pointer ${
              tab === 'matrix'
                ? 'bg-[var(--brand)] text-[var(--on-brand)] shadow-xs'
                : 'text-[var(--muted)] hover:text-[var(--text)]'
            }`}
          >
            <Grid3X3 className="h-4 w-4" />
            <span>5×5 Risk Matrix</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'ale'}
            onClick={() => setTab('ale')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs sm:text-sm font-semibold transition cursor-pointer ${
              tab === 'ale'
                ? 'bg-[var(--brand)] text-[var(--on-brand)] shadow-xs'
                : 'text-[var(--muted)] hover:text-[var(--text)]'
            }`}
          >
            <Calculator className="h-4 w-4" />
            <span>SLE / ALE Calculator</span>
          </button>
        </div>
      </div>

      {tab === 'matrix' ? (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Left: 5x5 Heatmap */}
          <div className="lg:col-span-6">
            <div className="mb-2 flex items-center justify-between text-xs text-[var(--muted)]">
              <span className="font-semibold text-[var(--text)]">
                คลิกเลือกช่องบนตาราง (Likelihood × Impact)
              </span>
              <span className="font-mono">Score = L × I</span>
            </div>

            <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/50 p-3">
              <div className="min-w-[270px]">
                <div className="mb-1.5 grid grid-cols-[56px_repeat(5,1fr)] gap-1.5 text-center text-[11px] font-semibold text-[var(--muted)]">
                  <div className="flex items-end justify-center pb-0.5">L \ I</div>
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div key={i} className="truncate">
                      I={i}
                    </div>
                  ))}
                </div>

                {[5, 4, 3, 2, 1].map((l) => (
                  <div
                    key={l}
                    className="mb-1.5 grid grid-cols-[56px_repeat(5,1fr)] gap-1.5 last:mb-0"
                  >
                    <div className="flex items-center justify-center rounded-lg bg-[var(--surface)] px-1 text-[11px] font-semibold text-[var(--muted)] border border-[var(--border)]">
                      L={l}
                    </div>
                    {[1, 2, 3, 4, 5].map((i) => {
                      const score = l * i;
                      const isSelected = l === likelihood && i === impact;
                      return (
                        <button
                          key={`${l}-${i}`}
                          type="button"
                          onClick={() => {
                            setLikelihood(l);
                            setImpact(i);
                          }}
                          aria-pressed={isSelected}
                          aria-label={`Likelihood ${l}, Impact ${i}, Score ${score}`}
                          className={`flex h-10 sm:h-11 items-center justify-center rounded-lg border font-mono text-sm font-bold transition cursor-pointer ${getCellColor(
                            score,
                            isSelected,
                          )}`}
                        >
                          {score}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] text-[var(--muted)]">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-emerald-400" /> 1–4 Low
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-amber-400" /> 5–9 Med
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-orange-400" /> 10–15 High
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-rose-500" /> 16–25 Critical
              </span>
            </div>
          </div>

          {/* Right: Inherent Risk -> Treatment -> Residual Risk */}
          <div className="lg:col-span-6 flex flex-col gap-3.5" aria-live="polite">
            {/* Inherent vs Residual summary */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 p-3">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
                  Inherent Risk (ก่อนจัดการ)
                </div>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-mono text-2xl font-extrabold text-[var(--text)]">
                    {inherentScore}
                  </span>
                  <span className="text-xs text-[var(--muted)]">/ 25</span>
                </div>
                <span
                  className={`mt-1.5 inline-flex rounded-full border px-2 py-0.5 text-[11px] font-bold ${inherentMeta.badgeClass}`}
                >
                  {inherentMeta.labelTh}
                </span>
                <div className="mt-1.5 text-[11px] text-[var(--muted)]">
                  {LIKELIHOOD_LABELS[likelihood - 1]} × {IMPACT_LABELS[impact - 1]}
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 p-3">
                <div className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
                  <TrendingDown className="h-3.5 w-3.5 text-[var(--brand)]" />
                  Residual Risk (หลังจัดการ)
                </div>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-mono text-2xl font-extrabold text-[var(--text)]">
                    {residual.score}
                  </span>
                  <span className="text-xs text-[var(--muted)]">/ 25</span>
                </div>
                <span
                  className={`mt-1.5 inline-flex rounded-full border px-2 py-0.5 text-[11px] font-bold ${residualMeta.badgeClass}`}
                >
                  {residualMeta.labelTh}
                </span>
                <div className="mt-1.5 text-[11px] text-[var(--muted)]">
                  {residual.noteTh}
                </div>
              </div>
            </div>

            {/* Visual comparison bar */}
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
              <div className="mb-1.5 flex justify-between text-xs font-semibold text-[var(--text)]">
                <span>ระดับความเสี่ยงเทียบก่อน–หลัง</span>
                <span className="font-mono text-[var(--brand-strong)] dark:text-[var(--brand)]">
                  ลดลง {inherentScore - residual.score} คะแนน (
                  {inherentScore > 0
                    ? Math.round(((inherentScore - residual.score) / inherentScore) * 100)
                    : 0}
                  %)
                </span>
              </div>
              <div className="space-y-1.5">
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
                  <div
                    className={`h-full rounded-full transition-all ${inherentMeta.barClass}`}
                    style={{ width: `${(inherentScore / 25) * 100}%` }}
                  />
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
                  <div
                    className={`h-full rounded-full transition-all ${residualMeta.barClass}`}
                    style={{ width: `${(residual.score / 25) * 100}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Treatment Selector */}
            <div>
              <div className="mb-1.5 text-xs font-semibold text-[var(--text)]">
                เลือกวิธีจัดการความเสี่ยง (Risk Treatment):
              </div>
              <div className="grid grid-cols-2 gap-2">
                {TREATMENTS.map((t) => {
                  const active = t.key === treatmentKey;
                  return (
                    <button
                      key={t.key}
                      type="button"
                      onClick={() => setTreatmentKey(t.key)}
                      aria-pressed={active}
                      className={`rounded-xl border-2 px-3 py-2 text-left transition cursor-pointer ${
                        active
                          ? 'border-[var(--brand)] bg-[var(--brand-soft)]'
                          : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--brand)]/60'
                      }`}
                    >
                      <div className="text-xs font-bold text-[var(--text)]">
                        {t.titleEn}
                      </div>
                      <div className="text-[11px] text-[var(--muted)]">{t.titleTh}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Concrete example + Exam Tip */}
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/70 p-3.5 text-xs sm:text-sm space-y-2">
              <div className="font-semibold text-[var(--text)]">
                {selectedTreatment.titleEn} ({selectedTreatment.titleTh}):{' '}
                <span className="font-normal text-[var(--muted)]">
                  {selectedTreatment.shortDesc}
                </span>
              </div>
              <p className="text-[var(--text)] leading-relaxed">
                {selectedTreatment.exampleTh}
              </p>
              <div className="flex items-start gap-2 rounded-lg border border-amber-500/35 bg-amber-500/10 p-2.5 text-xs text-[var(--text)]">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>{selectedTreatment.examTipTh}</span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Tab 2: SLE / ALE & Cost-Benefit Mini-Calculator */
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Sliders */}
          <div className="lg:col-span-6 space-y-4 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/50 p-4">
            <div>
              <div className="mb-1 flex items-center justify-between text-xs sm:text-sm">
                <label htmlFor="risk-av" className="font-semibold text-[var(--text)]">
                  Asset Value (AV · มูลค่าทรัพย์สิน)
                </label>
                <span className="font-mono font-bold text-[var(--brand-strong)] dark:text-[var(--brand)]">
                  {formatBaht(assetValue)}
                </span>
              </div>
              <input
                id="risk-av"
                type="range"
                min={100000}
                max={10000000}
                step={100000}
                value={assetValue}
                onChange={(e) => setAssetValue(Number(e.target.value))}
                className="w-full accent-[var(--brand)] cursor-pointer"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-xs sm:text-sm">
                <label htmlFor="risk-ef" className="font-semibold text-[var(--text)]">
                  Exposure Factor (EF · สัดส่วนความเสียหายต่อครั้ง)
                </label>
                <span className="font-mono font-bold text-[var(--brand-strong)] dark:text-[var(--brand)]">
                  {efPercent}% ({(efPercent / 100).toFixed(2)})
                </span>
              </div>
              <input
                id="risk-ef"
                type="range"
                min={5}
                max={100}
                step={5}
                value={efPercent}
                onChange={(e) => setEfPercent(Number(e.target.value))}
                className="w-full accent-[var(--brand)] cursor-pointer"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-xs sm:text-sm">
                <label htmlFor="risk-aro" className="font-semibold text-[var(--text)]">
                  ARO (ความถี่ที่คาดว่าจะเกิดต่อปี)
                </label>
                <span className="font-mono font-bold text-[var(--brand-strong)] dark:text-[var(--brand)]">
                  {aro.toFixed(1)} ครั้ง/ปี
                </span>
              </div>
              <input
                id="risk-aro"
                type="range"
                min={0.1}
                max={5}
                step={0.1}
                value={aro}
                onChange={(e) => setAro(Number(e.target.value))}
                className="w-full accent-[var(--brand)] cursor-pointer"
              />
              <div className="mt-0.5 text-[11px] text-[var(--muted)]">
                เช่น 0.2 = เกิด 1 ครั้งทุก 5 ปี · 0.5 = 1 ครั้งทุก 2 ปี · 2.0 = ปีละ 2 ครั้ง
              </div>
            </div>

            <div className="border-t border-[var(--border)] pt-3 space-y-3">
              <div>
                <div className="mb-1 flex items-center justify-between text-xs sm:text-sm">
                  <label htmlFor="risk-eff" className="font-semibold text-[var(--text)]">
                    ประสิทธิภาพของ Control (ลด ALE ได้)
                  </label>
                  <span className="font-mono font-bold text-[var(--brand-strong)] dark:text-[var(--brand)]">
                    {controlEffectiveness}%
                  </span>
                </div>
                <input
                  id="risk-eff"
                  type="range"
                  min={10}
                  max={95}
                  step={5}
                  value={controlEffectiveness}
                  onChange={(e) => setControlEffectiveness(Number(e.target.value))}
                  className="w-full accent-[var(--brand)] cursor-pointer"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between text-xs sm:text-sm">
                  <label htmlFor="risk-cost" className="font-semibold text-[var(--text)]">
                    Annual Control Cost (ค่าดูแลมาตรการ/ปี)
                  </label>
                  <span className="font-mono font-bold text-[var(--brand-strong)] dark:text-[var(--brand)]">
                    {formatBaht(annualControlCost)}
                  </span>
                </div>
                <input
                  id="risk-cost"
                  type="range"
                  min={50000}
                  max={3000000}
                  step={25000}
                  value={annualControlCost}
                  onChange={(e) => setAnnualControlCost(Number(e.target.value))}
                  className="w-full accent-[var(--brand)] cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Results */}
          <div className="lg:col-span-6 flex flex-col gap-3" aria-live="polite">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 p-3.5">
                <div className="font-mono text-[11px] font-semibold text-[var(--muted)]">
                  SLE = AV × EF
                </div>
                <div className="mt-1 font-mono text-lg sm:text-xl font-extrabold text-[var(--text)]">
                  {formatBaht(sle)}
                </div>
                <div className="mt-0.5 text-[11px] text-[var(--muted)]">
                  ความเสียหายต่อการเกิดเหตุ 1 ครั้ง (Single Loss Expectancy)
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 p-3.5">
                <div className="font-mono text-[11px] font-semibold text-[var(--muted)]">
                  ALE = SLE × ARO
                </div>
                <div className="mt-1 font-mono text-lg sm:text-xl font-extrabold text-[var(--text)]">
                  {formatBaht(aleBefore)}
                </div>
                <div className="mt-0.5 text-[11px] text-[var(--muted)]">
                  ความเสียหายคาดการณ์ต่อปีก่อนติด Control
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 space-y-2 text-xs sm:text-sm">
              <div className="flex justify-between">
                <span className="text-[var(--muted)]">ALE หลังติด Control (Residual ALE)</span>
                <span className="font-mono font-semibold text-[var(--text)]">
                  {formatBaht(aleAfter)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--muted)]">มูลค่าความเสี่ยงที่ลดได้ (ALE Reduction)</span>
                <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300">
                  {formatBaht(aleReduction)} / ปี
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--muted)]">ต้นทุนมาตรการ (Annual Control Cost)</span>
                <span className="font-mono font-bold text-[var(--text)]">
                  {formatBaht(annualControlCost)} / ปี
                </span>
              </div>
              <div className="flex justify-between border-t border-[var(--border)] pt-2 font-bold">
                <span className="text-[var(--text)]">ความคุ้มค่าสุทธิ (ALE Reduction − Cost)</span>
                <span
                  className={`font-mono ${
                    isCostEffective
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-rose-700 dark:text-rose-300'
                  }`}
                >
                  {netBenefit >= 0 ? '+' : ''}
                  {formatBaht(netBenefit)} / ปี
                </span>
              </div>
            </div>

            {/* Recommendation Box */}
            <div
              className={`rounded-xl border-2 p-3.5 ${
                isCostEffective
                  ? 'border-emerald-500/50 bg-emerald-500/10'
                  : 'border-rose-500/50 bg-rose-500/10'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {isCostEffective ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
                )}
                <div className="text-xs sm:text-sm">
                  <div
                    className={`font-bold ${
                      isCostEffective
                        ? 'text-emerald-800 dark:text-emerald-300'
                        : 'text-rose-800 dark:text-rose-300'
                    }`}
                  >
                    {isCostEffective
                      ? 'คุ้มค่าต่อการลงทุน (Cost-Effective Control)'
                      : 'ไม่คุ้มค่าทางเศรษฐศาสตร์ (Control Cost แพงเกินไป)'}
                  </div>
                  <p className="mt-1 text-[var(--text)] leading-relaxed">
                    {isCostEffective
                      ? 'ต้นทุนมาตรการต่ำกว่ามูลค่าความเสี่ยงที่ลดลงต่อปี (Control Cost < ALE Reduction) ควรอนุมัติติดตั้งมาตรการนี้'
                      : 'ต้นทุนมาตรการสูงกว่าหรือเท่ากับความเสี่ยงที่ลดได้! ตามหลัก ISC2 ไม่ควรจ่ายค่าป้องกันแพงกว่าความเสียหายที่คาดว่าจะประหยัดได้ (เว้นแต่มีข้อบังคับกฎหมายหรือ Life Safety)'}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-2)]/60 px-3 py-2 text-xs text-[var(--muted)]">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--brand)]" />
              <span>
                สูตรจำสอบ: <strong className="text-[var(--text)]">SLE = AV × EF</strong> ·{' '}
                <strong className="text-[var(--text)]">ALE = SLE × ARO</strong> ·{' '}
                คุ้มเมื่อ <strong className="text-[var(--text)]">Cost &lt; (ALE₁ − ALE₂)</strong>
              </span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
