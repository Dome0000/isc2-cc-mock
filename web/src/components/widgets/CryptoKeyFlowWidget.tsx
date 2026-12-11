import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Hash,
  Key,
  KeyRound,
  Lock,
  ShieldCheck,
  Signature,
  Sparkles,
} from 'lucide-react';
import { useState } from 'react';
import type { WidgetProps } from './types';

type CryptoModeId = 'symmetric' | 'asymmetric' | 'signature' | 'hashing';

interface FlowStep {
  title: string;
  actor: string;
  badge: string;
  badgeHighlight?: 'public' | 'private' | 'secret' | 'salt' | 'neutral';
  detailTh: string;
  sampleOutput: string;
}

interface CryptoModeSpec {
  id: CryptoModeId;
  tabLabel: string;
  titleTh: string;
  algorithms: string;
  goals: string[];
  keyRuleTh: string;
  steps: FlowStep[];
  watchOutTh: string;
}

const MODES: CryptoModeSpec[] = [
  {
    id: 'symmetric',
    tabLabel: 'Symmetric (AES)',
    titleTh: 'การเข้ารหัสแบบกุญแจสมมาตร (ใช้ Secret Key ดอกเดียวกัน)',
    algorithms: 'AES-128 / AES-256 · ChaCha20 · (3DES เก่า)',
    goals: ['Confidentiality (ความลับ)', 'ความเร็วสูง (Bulk Data)'],
    keyRuleTh: 'ผู้ส่งและผู้รับใช้ Shared Secret Key ดอกเดียวกันทั้งเข้ารหัสและถอดรหัส',
    steps: [
      {
        title: '1. ผู้ส่งเตรียมข้อมูล',
        actor: 'Alice (Sender)',
        badge: 'Plaintext',
        badgeHighlight: 'neutral',
        detailTh: 'Alice ต้องการส่งไฟล์ฐานข้อมูลขนาดใหญ่ให้ Bob อย่างรวดเร็ว',
        sampleOutput: '"Payroll_2026.csv"',
      },
      {
        title: '2. เข้ารหัสด้วยกุญแจลับร่วม',
        actor: 'Encrypt (AES-256)',
        badge: '🔑 Shared Secret Key',
        badgeHighlight: 'secret',
        detailTh: 'ใช้กุญแจลับที่ตกลงกันไว้ล่วงหน้าแปลงข้อมูลเป็น Ciphertext',
        sampleOutput: '9f86d081884c7d65...',
      },
      {
        title: '3. ส่งผ่านเครือข่าย',
        actor: 'In Transit',
        badge: 'Ciphertext',
        badgeHighlight: 'neutral',
        detailTh: 'หากผู้โจมตีดักจับข้อมูลได้ระหว่างทาง ก็อ่านไม่ออกเพราะไม่มี Secret Key',
        sampleOutput: '[Encrypted Stream]',
      },
      {
        title: '4. ผู้รับถอดรหัส',
        actor: 'Bob (Receiver)',
        badge: '🔑 Same Shared Secret Key',
        badgeHighlight: 'secret',
        detailTh: 'Bob ใช้ Secret Key ดอกเดียวกันถอดรหัสกลับมาเป็นข้อมูลต้นฉบับ',
        sampleOutput: '"Payroll_2026.csv" ✓',
      },
    ],
    watchOutTh:
      'ข้อเสียสำคัญของ Symmetric คือปัญหาการแจกจ่ายกุญแจ (Key Distribution) และจำนวนกุญแจโตเร็วตามสูตร n(n−1)/2 และไม่ได้ให้ Non-repudiation เพราะถือคีย์เดียวกันทั้งคู่!',
  },
  {
    id: 'asymmetric',
    tabLabel: 'Asymmetric (Confidentiality)',
    titleTh: 'เข้ารหัสลับแบบอสมมาตร (Alice → Bob)',
    algorithms: 'RSA · ECC · Post-Quantum (ML-KEM / FIPS 203)',
    goals: ['Confidentiality (ความลับ)', 'แก้ปัญหา Key Distribution'],
    keyRuleTh:
      'เข้ารหัสด้วย "Bob’s Public Key" (กุญแจสาธารณะของผู้รับ) → ถอดรหัสด้วย "Bob’s Private Key" (กุญแจส่วนตัวของผู้รับ)',
    steps: [
      {
        title: '1. Alice เตรียมข้อความลับ',
        actor: 'Alice (Sender)',
        badge: 'Plaintext',
        badgeHighlight: 'neutral',
        detailTh: 'Alice ต้องการส่งข้อความลับให้มีเพียง Bob คนเดียวที่อ่านได้',
        sampleOutput: '"Meet at 09:00 · Code 742"',
      },
      {
        title: '2. เข้ารหัสด้วย Public Key ของ Bob',
        actor: 'Encrypt',
        badge: "🔑 Bob's Public Key",
        badgeHighlight: 'public',
        detailTh: 'Alice หยิบ Public Key ของ Bob (เปิดเผยได้) มาล็อกข้อความ',
        sampleOutput: '0x4E91A7C2...F80B',
      },
      {
        title: '3. ส่ง Ciphertext',
        actor: 'In Transit',
        badge: 'Locked for Bob Only',
        badgeHighlight: 'neutral',
        detailTh: 'แม้แต่ตัว Alice เองก็ถอดกลับไม่ได้แล้ว เพราะต้องใช้ Private Key ของ Bob เท่านั้น',
        sampleOutput: '[Asymmetric Ciphertext]',
      },
      {
        title: '4. Bob ถอดรหัสด้วย Private Key ของตน',
        actor: 'Bob (Receiver)',
        badge: "🔐 Bob's Private Key",
        badgeHighlight: 'private',
        detailTh: 'Bob ใช้ Private Key ที่เก็บเป็นความลับไว้คนเดียวเปิดอ่านข้อความ',
        sampleOutput: '"Meet at 09:00 · Code 742" ✓',
      },
    ],
    watchOutTh:
      'จำแม่นๆ! อยากรักษาความลับ (Confidentiality) ให้ผู้รับคนเดียวอ่านได้ = เข้ารหัสด้วย Public Key ของ "ผู้รับ (Bob)" เสมอ!',
  },
  {
    id: 'signature',
    tabLabel: 'Digital Signature',
    titleTh: 'ลายเซ็นดิจิทัล (พิสูจน์ตัวผู้ส่ง + ห้ามปฏิเสธ + ตรวจความสมบูรณ์)',
    algorithms: 'RSA-PSS · ECDSA · ML-DSA (FIPS 204)',
    goals: ['Non-repudiation (ห้ามปฏิเสธ)', 'Integrity (ความสมบูรณ์)', 'Authentication'],
    keyRuleTh:
      'เซ็นด้วย "Alice’s Private Key" (กุญแจส่วนตัวของผู้ส่ง) → ตรวจสอบด้วย "Alice’s Public Key" (กุญแจสาธารณะของผู้ส่ง)',
    steps: [
      {
        title: '1. แฮชข้อความต้นฉบับ',
        actor: 'Alice (Sender)',
        badge: 'SHA-256 Digest',
        badgeHighlight: 'neutral',
        detailTh: 'Alice นำเอกสารมาคำนวณค่า Hash (Message Digest) เพื่อเป็นลายนิ้วมือข้อมูล',
        sampleOutput: 'H(msg) = e3b0c442...',
      },
      {
        title: '2. เซ็นค่า Hash ด้วย Private Key ของ Alice',
        actor: 'Sign',
        badge: "🔐 Alice's Private Key",
        badgeHighlight: 'private',
        detailTh: 'Alice เข้ารหัสค่า Hash ด้วย Private Key ของตัวเองเกิดเป็น Digital Signature',
        sampleOutput: 'Signature = Sig(Alice)',
      },
      {
        title: '3. ส่งข้อความ + ลายเซ็น',
        actor: 'In Transit',
        badge: 'Message + Signature',
        badgeHighlight: 'neutral',
        detailTh: 'ส่งข้อความจริงคู่กับ Digital Signature (หมายเหตุ: ไม่ได้ซ่อนเนื้อหาข้อความ!)',
        sampleOutput: '[Doc + Sig(Alice)]',
      },
      {
        title: '4. Bob ตรวจลายเซ็นด้วย Public Key ของ Alice',
        actor: 'Bob (Verifier)',
        badge: "🔑 Alice's Public Key",
        badgeHighlight: 'public',
        detailTh: 'Bob ถอดลายเซ็นด้วย Public Key ของ Alice แล้วเทียบค่า Hash ว่าตรงกับเอกสารหรือไม่',
        sampleOutput: 'Hash Match ✓ (Verified!)',
      },
    ],
    watchOutTh:
      'จุดหลอกข้อสอบสุดคลาสสิก: Digital Signature ให้ Integrity + Authentication + Non-repudiation แต่ "ไม่ได้ให้ Confidentiality"!',
  },
  {
    id: 'hashing',
    tabLabel: 'Hashing + Salt',
    titleTh: 'การแฮช + ใส่ Salt (เก็บรหัสผ่านและตรวจจับการปลอมแปลง)',
    algorithms: 'SHA-256 / SHA-3 (ไฟล์) · Argon2id / bcrypt (รหัสผ่าน)',
    goals: ['Integrity (ความสมบูรณ์)', 'One-way (ย้อนกลับไม่ได้)', 'กัน Rainbow Table'],
    keyRuleTh: 'ไม่ใช้คีย์ถอดรหัส (One-way) — เติม Salt แบบสุ่มเฉพาะแต่ละบัญชีเพื่อกัน Rainbow Table',
    steps: [
      {
        title: '1. ผู้ใช้ตั้งรหัสผ่าน',
        actor: 'User Input',
        badge: 'Plain Password',
        badgeHighlight: 'neutral',
        detailTh: 'ระบบต้องไม่เก็บรหัสผ่านแบบ Plaintext ลงฐานข้อมูลเด็ดขาด',
        sampleOutput: '"S3cur3!Pass"',
      },
      {
        title: '2. สร้าง Salt แบบสุ่มเฉพาะผู้ใช้',
        actor: 'Add Random Salt',
        badge: '🧂 Unique Salt',
        badgeHighlight: 'salt',
        detailTh: 'เติมค่าสุ่มเฉพาะแต่ละบัญชี ทำให้คนสองคนที่ตั้งรหัสเหมือนกันได้ค่า Hash ต่างกัน',
        sampleOutput: 'salt="x9#k2q" + pass',
      },
      {
        title: '3. คำนวณ One-way Hash',
        actor: 'Argon2id / SHA-256',
        badge: 'One-Way Function',
        badgeHighlight: 'neutral',
        detailTh: 'แปลงเป็นค่า Digest ความยาวคงที่ (Fixed-length) ไม่สามารถถอดย้อนกลับเป็นรหัสเดิมได้',
        sampleOutput: '$argon2id$...7a9c1f',
      },
      {
        title: '4. ตรวจสอบตอนล็อกอิน',
        actor: 'Auth Server',
        badge: 'Compare Digest',
        badgeHighlight: 'public',
        detailTh: 'นำรหัสที่กรอกมาเติม Salt เดิมแล้วแฮชใหม่ ถ้า Digest ตรงกับใน DB จึงให้ผ่าน',
        sampleOutput: 'Digest Match ✓',
      },
    ],
    watchOutTh:
      'Hashing เป็น "One-way" (ถอดกลับไม่ได้ จึงไม่ใช่ Encryption) — ถ้าโจทย์ถามวิธีป้องกัน Rainbow Table Attack ให้ตอบ "Salting" ทันที!',
  },
];

function getHighlightBadgeClass(kind?: FlowStep['badgeHighlight']): string {
  switch (kind) {
    case 'public':
      return 'border-sky-500/50 bg-sky-500/15 text-sky-800 dark:text-sky-300';
    case 'private':
      return 'border-rose-500/50 bg-rose-500/15 text-rose-800 dark:text-rose-300';
    case 'secret':
      return 'border-emerald-500/50 bg-emerald-500/15 text-emerald-800 dark:text-emerald-300';
    case 'salt':
      return 'border-violet-500/50 bg-violet-500/15 text-violet-800 dark:text-violet-300';
    default:
      return 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)]';
  }
}

export default function CryptoKeyFlowWidget(_props: WidgetProps) {
  const [modeId, setModeId] = useState<CryptoModeId>('asymmetric');
  const [activeStep, setActiveStep] = useState<number>(1);
  const [showExamCheat, setShowExamCheat] = useState<boolean>(false);

  const mode = MODES.find((m) => m.id === modeId) ?? MODES[1];

  const handleModeChange = (next: CryptoModeId) => {
    setModeId(next);
    setActiveStep(1);
  };

  return (
    <section
      aria-label="แผนภาพการทำงานของกุญแจเข้ารหัส (Symmetric, Asymmetric, Digital Signature, Hashing + Salt)"
      className="my-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 shadow-sm"
    >
      {/* Header */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-rose-800 dark:text-rose-300">
            Interactive Visualizer · Domain 5
          </span>
          <h3 className="mt-1 text-base sm:text-lg font-bold text-[var(--text)]">
            จำลองเส้นทางกุญแจเข้ารหัส (Cryptography Key Flow)
          </h3>
        </div>

        <button
          type="button"
          onClick={() => setShowExamCheat((v) => !v)}
          aria-expanded={showExamCheat}
          className="inline-flex items-center gap-1.5 self-start sm:self-center rounded-xl border border-amber-500/50 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-900 dark:text-amber-200 hover:bg-amber-500/20 transition cursor-pointer"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>ข้อสอบชอบถาม!</span>
          {showExamCheat ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      {/* 1-Click Exam Cheat Summary */}
      {showExamCheat && (
        <div
          aria-live="polite"
          className="mb-4 rounded-xl border-2 border-amber-500/45 bg-amber-500/10 p-3.5 text-xs sm:text-sm"
        >
          <div className="mb-2 font-bold text-amber-900 dark:text-amber-200">
            สรุปสูตรจำ 10 วินาทีก่อนเข้าห้องสอบ ISC2 CC:
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5">
              <strong className="text-sky-700 dark:text-sky-300">
                Confidentiality (Alice → Bob):
              </strong>{' '}
              เข้ารหัสด้วย <strong>Bob’s Public Key</strong> · ถอดด้วย{' '}
              <strong>Bob’s Private Key</strong>
            </div>
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5">
              <strong className="text-rose-700 dark:text-rose-300">
                Digital Signature (Non-repudiation):
              </strong>{' '}
              เซ็นด้วย <strong>Alice’s Private Key</strong> · ตรวจด้วย{' '}
              <strong>Alice’s Public Key</strong>
            </div>
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5">
              <strong className="text-emerald-700 dark:text-emerald-300">
                Symmetric (AES):
              </strong>{' '}
              เร็วที่สุด เหมาะกับไฟล์/ข้อมูลใหญ่ · ใช้คีย์เดียวกัน · จำนวนคีย์ ={' '}
              <span className="font-mono font-bold">n(n−1)/2</span>
            </div>
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5">
              <strong className="text-violet-700 dark:text-violet-300">
                Hashing + Salt:
              </strong>{' '}
              ย้อนกลับไม่ได้ (One-way) · ตรวจ Integrity · ใส่ <strong>Salt</strong> กัน Rainbow Table
            </div>
          </div>
        </div>
      )}

      {/* 4-Mode Selector Tabs */}
      <div
        role="tablist"
        aria-label="เลือกรูปแบบการเข้ารหัส"
        className="mb-4 grid grid-cols-2 lg:grid-cols-4 gap-2"
      >
        {MODES.map((m) => {
          const active = m.id === modeId;
          const Icon =
            m.id === 'symmetric'
              ? Key
              : m.id === 'asymmetric'
                ? KeyRound
                : m.id === 'signature'
                  ? Signature
                  : Hash;
          return (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handleModeChange(m.id)}
              className={`flex items-center gap-2 rounded-xl border-2 px-3 py-2 text-left text-xs font-bold transition cursor-pointer ${
                active
                  ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--text)]'
                  : 'border-[var(--border)] bg-[var(--surface-2)]/50 text-[var(--muted)] hover:border-[var(--brand)]/60 hover:text-[var(--text)]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0 text-[var(--brand-strong)] dark:text-[var(--brand)]" />
              <span className="truncate">{m.tabLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Mode Banner */}
      <div className="mb-4 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/50 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm font-bold text-[var(--text)]">{mode.titleTh}</div>
          <span className="font-mono text-[11px] font-semibold text-[var(--muted)]">
            {mode.algorithms}
          </span>
        </div>
        <div className="mt-1.5 text-xs sm:text-sm font-semibold text-[var(--brand-strong)] dark:text-[var(--brand)]">
          {mode.keyRuleTh}
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {mode.goals.map((g) => (
            <span
              key={g}
              className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:text-emerald-300"
            >
              <CheckCircle2 className="h-3 w-3" />
              {g}
            </span>
          ))}
        </div>
      </div>

      {/* 4-Step Interactive Flow Cards */}
      <div className="grid gap-2.5 md:grid-cols-4" aria-live="polite">
        {mode.steps.map((step, idx) => {
          const isFocused = idx === activeStep;
          return (
            <button
              key={step.title}
              type="button"
              onClick={() => setActiveStep(idx)}
              aria-pressed={isFocused}
              className={`relative flex flex-col justify-between rounded-xl border-2 p-3 text-left transition cursor-pointer ${
                isFocused
                  ? 'border-[var(--brand)] bg-[var(--brand-soft)]/50 shadow-xs'
                  : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--brand)]/50'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-bold uppercase tracking-wide text-[var(--muted)]">
                    {step.actor}
                  </span>
                  {idx < mode.steps.length - 1 && (
                    <ArrowRight className="hidden md:block h-3.5 w-3.5 text-[var(--muted)]" />
                  )}
                </div>
                <div className="mt-1 text-xs sm:text-sm font-bold text-[var(--text)]">
                  {step.title}
                </div>
                <span
                  className={`mt-2 inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-bold ${getHighlightBadgeClass(
                    step.badgeHighlight,
                  )}`}
                >
                  {step.badge}
                </span>
                <p className="mt-2 text-xs leading-relaxed text-[var(--text)]">
                  {step.detailTh}
                </p>
              </div>

              <div className="mt-3 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2 py-1.5 font-mono text-[11px] text-[var(--text)] truncate">
                {step.sampleOutput}
              </div>
            </button>
          );
        })}
      </div>

      {/* Step Controls & Watch-out Footer */}
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 px-3 py-2 text-xs text-[var(--text)] flex-1">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand)]" />
          <span>
            <strong>จุดระวังสอบ:</strong> {mode.watchOutTh}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveStep((s) => (s > 0 ? s - 1 : mode.steps.length - 1))}
            className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 text-xs font-semibold text-[var(--text)] hover:border-[var(--brand)] transition cursor-pointer"
          >
            ← ก่อนหน้า
          </button>
          <button
            type="button"
            onClick={() => setActiveStep((s) => (s + 1) % mode.steps.length)}
            className="inline-flex items-center gap-1 rounded-lg bg-[var(--brand)] px-3 py-1.5 text-xs font-bold text-[var(--on-brand)] hover:opacity-95 transition cursor-pointer"
          >
            <Lock className="h-3.5 w-3.5" />
            ขั้นถัดไป →
          </button>
        </div>
      </div>
    </section>
  );
}
