import {
  ArrowRight,
  CheckCircle2,
  KeyRound,
  RotateCcw,
  Shield,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import type { WidgetProps } from './types';

type IamModelId = 'DAC' | 'MAC' | 'RBAC' | 'ABAC' | 'RuBAC';

interface ModelInfo {
  id: IamModelId;
  fullName: string;
  shortTh: string;
  category: 'Discretionary' | 'Non-Discretionary';
}

interface ScenarioItem {
  id: string;
  title: string;
  scenarioTh: string;
  clueEn: string;
  answer: IamModelId;
  rationaleTh: string;
  examTrapTh: string;
}

const MODELS: ModelInfo[] = [
  {
    id: 'DAC',
    fullName: 'Discretionary Access Control',
    shortTh: 'เจ้าของไฟล์กำหนดสิทธิ์เอง',
    category: 'Discretionary',
  },
  {
    id: 'MAC',
    fullName: 'Mandatory Access Control',
    shortTh: 'ป้ายชั้นความลับ (Clearance + Label)',
    category: 'Non-Discretionary',
  },
  {
    id: 'RBAC',
    fullName: 'Role-Based Access Control',
    shortTh: 'สิทธิ์ตามตำแหน่ง/หน้าที่งาน',
    category: 'Non-Discretionary',
  },
  {
    id: 'ABAC',
    fullName: 'Attribute-Based Access Control',
    shortTh: 'เงื่อนไขหลายบริบท (เวลา/อุปกรณ์/พื้นที่)',
    category: 'Non-Discretionary',
  },
  {
    id: 'RuBAC',
    fullName: 'Rule-Based Access Control',
    shortTh: 'กฎตายตัวระดับระบบ (ACL / Firewall)',
    category: 'Non-Discretionary',
  },
];

const SCENARIOS: ScenarioItem[] = [
  {
    id: 's1-mac',
    title: 'สถานการณ์ 1 · ฐานข้อมูลข่าวกรองทางทหาร',
    scenarioTh:
      'หน่วยงานกลาโหมติดป้ายเอกสารทุกฉบับเป็น Confidential, Secret หรือ Top Secret โดยระบบจะอนุญาตให้เจ้าหน้าที่เปิดอ่านได้ก็ต่อเมื่อมี Security Clearance ระดับเดียวกันหรือสูงกว่าเท่านั้น แม้เจ้าของเอกสารเองก็ไม่สามารถแชร์ให้คนอื่นตามใจชอบได้',
    clueEn: 'Security Labels + Clearance Level + System-enforced',
    answer: 'MAC',
    rationaleTh:
      'MAC (Mandatory Access Control) ใช้การจับคู่ระหว่าง Classification Label ของข้อมูลกับ Clearance ของผู้ใช้ โดยระบบกลางเป็นผู้บังคับใช้ทั้งหมด เข้มงวดที่สุดและพบในหน่วยงานทหาร/ความมั่นคง',
    examTrapTh:
      'MAC จัดเป็น Non-Discretionary — แม้ผู้สร้างไฟล์จะสร้างเองก็เปลี่ยนสิทธิ์เองไม่ได้!',
  },
  {
    id: 's2-dac',
    title: 'สถานการณ์ 2 · แชร์ไฟล์งานบน Google Drive / โฟลเดอร์ทีม',
    scenarioTh:
      'พนักงานฝ่ายการตลาดสร้างไฟล์แผนแคมเปญใน Google Docs แล้วคลิกปุ่ม Share เพื่อกำหนดเองว่าเพื่อนร่วมทีมคนใดสามารถ View, Comment หรือ Edit ไฟล์ของตนได้',
    clueEn: 'Resource Owner decides who gets access',
    answer: 'DAC',
    rationaleTh:
      'DAC (Discretionary Access Control) เปิดโอกาสให้เจ้าของข้อมูล (Data/Resource Owner) ใช้ดุลยพินิจกำหนดสิทธิ์การเข้าถึง (เช่น ACL ของไฟล์ใน Windows/Linux/Google Drive) ได้โดยตรง',
    examTrapTh:
      'DAC เป็นโมเดลเดียวใน 5 แบบนี้ที่เป็น Discretionary — ข้อเสียคือเสี่ยงเกิด Privilege Creep หรือแชร์ผิดคน',
  },
  {
    id: 's3-rbac',
    title: 'สถานการณ์ 3 · ระบบเวชระเบียนโรงพยาบาล',
    scenarioTh:
      'โรงพยาบาลตั้งกลุ่มสิทธิ์ตามตำแหน่งงาน เช่น แพทย์ พยาบาลวิชาชีพ เภสัชกร และเจ้าหน้าที่การเงิน เมื่อมีพยาบาลเข้าใหม่ ฝ่าย IT เพียงเพิ่มบัญชีเข้ากลุ่ม "Registered Nurse" ก็จะได้รับสิทธิ์เท่าที่จำเป็นต่องานทันที และเมื่อย้ายแผนกก็เปลี่ยนเพียง Role',
    clueEn: 'Job function / Role assignment (Least Privilege at scale)',
    answer: 'RBAC',
    rationaleTh:
      'RBAC (Role-Based Access Control) ผูกสิทธิ์เข้ากับบทบาทหน้าที่ (Role) ไม่ใช่ตัวบุคคล ทำให้บริหารจัดการองค์กรขนาดใหญ่ได้ง่าย และช่วยบังคับใช้ Principle of Least Privilege และ Separation of Duties',
    examTrapTh:
      'ระวังสับสน RBAC (Role-Based) กับ RuBAC (Rule-Based) — ถ้าโจทย์พูดถึง "ตำแหน่งงาน/แผนก/พนักงานเข้าใหม่" ให้ตอบ RBAC!',
  },
  {
    id: 's4-abac',
    title: 'สถานการณ์ 4 · เงื่อนไขล็อกอินเข้าพอร์ทัลการเงินแบบ Zero Trust',
    scenarioTh:
      'นโยบายเข้าถึงระบบ ERP ระบุว่าผู้ใช้แผนกบัญชีจะเข้าใช้งานได้ก็ต่อเมื่อ "ล็อกอินจากโน้ตบุ๊กที่บริษัทจัดการ (Managed Device)" + "IP อยู่ในประเทศไทย" + "ช่วงเวลาทำงาน 08:00–18:00 น." หากเงื่อนไขใดไม่ครบ ระบบจะบล็อกทันที',
    clueEn: 'Dynamic multi-attribute policy (User + Device + Location + Time)',
    answer: 'ABAC',
    rationaleTh:
      'ABAC (Attribute-Based Access Control) ประเมินคุณลักษณะ (Attributes) หลายมิติร่วมกันแบบไดนามิก ทั้ง Subject (แผนก), Object (ระบบ ERP), และ Environment (เวลา, สถานที่, สถานะอุปกรณ์) จึงยืดหยุ่นและละเอียดที่สุด',
    examTrapTh:
      'คีย์เวิร์ดชี้เป้า ABAC ในข้อสอบ ISC2: เงื่อนไขหลายปัจจัยพร้อมกัน เช่น Department + Time of day + Location + Device posture',
  },
  {
    id: 's5-rubac',
    title: 'สถานการณ์ 5 · ไฟร์วอลล์บล็อกพอร์ต Telnet ทั้งองค์กร',
    scenarioTh:
      'ผู้ดูแลระบบเครือข่ายตั้งค่า Access Control List (ACL) บน Perimeter Firewall ให้ปฏิเสธทราฟฟิกขาเข้า-ออกที่พอร์ต TCP 23 (Telnet) ทุกเครื่องโดยไม่สนว่าผู้ใช้จะเป็นใครหรือตำแหน่งใด',
    clueEn: 'Global If-Then ACL rules (Firewall / Router)',
    answer: 'RuBAC',
    rationaleTh:
      'RuBAC (Rule-Based Access Control) บังคับใช้ชุดกฎตายตัวระดับระบบ (เช่น Firewall ACL, Router filter หรือการล็อกบัญชีอัตโนมัติเมื่อใส่รหัสผิด 5 ครั้ง) กับทุกคนอย่างเท่าเทียมโดยไม่ได้อ้างอิง Role ของบุคคล',
    examTrapTh:
      'RuBAC เป็น Non-Discretionary และมักมาคู่กับอุปกรณ์เครือข่าย (Firewall/Router ACL) หรือเงื่อนไขกฎตายตัวทั้งระบบ',
  },
];

export default function IamModelMatcherWidget(_props: WidgetProps) {
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [picks, setPicks] = useState<Record<string, IamModelId>>({});

  const scenario = SCENARIOS[currentIdx];
  const picked = picks[scenario.id];
  const isAnswered = Boolean(picked);
  const isCorrect = picked === scenario.answer;

  const answeredCount = Object.keys(picks).length;
  const correctCount = SCENARIOS.filter((s) => picks[s.id] === s.answer).length;
  const answerModel = MODELS.find((m) => m.id === scenario.answer)!;

  const handleSelect = (modelId: IamModelId) => {
    setPicks((prev) => ({ ...prev, [scenario.id]: modelId }));
  };

  const handleReset = () => {
    setPicks({});
    setCurrentIdx(0);
  };

  return (
    <section
      aria-label="แบบฝึกหัดจับคู่โมเดล Access Control (DAC, MAC, RBAC, ABAC, RuBAC)"
      className="my-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 shadow-sm"
    >
      {/* Header */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-500/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-violet-700 dark:text-violet-300">
            Interactive Matcher · Domain 3
          </span>
          <h3 className="mt-1 text-base sm:text-lg font-bold text-[var(--text)]">
            จับคู่โมเดล Access Control จากสถานการณ์จริง (5 โมเดลหลัก)
          </h3>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1 font-mono text-xs font-bold text-[var(--text)]">
            คะแนน: {correctCount} / {SCENARIOS.length}
          </span>
          {answeredCount > 0 && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1 text-xs font-semibold text-[var(--muted)] hover:text-[var(--text)] transition cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              เริ่มใหม่
            </button>
          )}
        </div>
      </div>

      {/* Scenario stepper */}
      <div className="mb-4 flex flex-wrap gap-1.5" role="tablist" aria-label="เลือกสถานการณ์">
        {SCENARIOS.map((s, idx) => {
          const userPick = picks[s.id];
          const ok = userPick === s.answer;
          const active = idx === currentIdx;
          return (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setCurrentIdx(idx)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                active
                  ? 'border-[var(--brand)] bg-[var(--brand)] text-[var(--on-brand)]'
                  : userPick
                    ? ok
                      ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
                      : 'border-rose-500/50 bg-rose-500/10 text-rose-800 dark:text-rose-300'
                    : 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              <span>ข้อ {idx + 1}</span>
              {userPick &&
                (ok ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <XCircle className="h-3.5 w-3.5" />
                ))}
            </button>
          );
        })}
      </div>

      {/* Scenario Prompt Card */}
      <div className="mb-4 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 p-4">
        <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-violet-700 dark:text-violet-300">
          <KeyRound className="h-4 w-4" />
          <span>{scenario.title}</span>
        </div>
        <p className="text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
          {scenario.scenarioTh}
        </p>
      </div>

      {/* 5 Model Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
        {MODELS.map((m) => {
          const isPicked = picked === m.id;
          const isRightAnswer = m.id === scenario.answer;

          let btnStyle =
            'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--brand)] hover:bg-[var(--surface-2)]/60';
          if (isAnswered) {
            if (isRightAnswer) {
              btnStyle = 'border-emerald-500 bg-emerald-500/15';
            } else if (isPicked && !isRightAnswer) {
              btnStyle = 'border-rose-500 bg-rose-500/15';
            } else {
              btnStyle = 'border-[var(--border)] bg-[var(--surface)] opacity-70';
            }
          }

          return (
            <button
              key={m.id}
              type="button"
              onClick={() => handleSelect(m.id)}
              aria-pressed={isPicked}
              className={`flex flex-col justify-between rounded-xl border-2 p-3 text-left transition cursor-pointer ${btnStyle}`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-mono text-sm font-extrabold text-[var(--text)]">
                  {m.id}
                </span>
                {isAnswered && isRightAnswer && (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                )}
                {isAnswered && isPicked && !isRightAnswer && (
                  <XCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                )}
              </div>
              <div className="mt-1 text-[11px] font-medium text-[var(--muted)] leading-snug">
                {m.shortTh}
              </div>
            </button>
          );
        })}
      </div>

      {/* Instant Feedback Panel */}
      <div aria-live="polite" className="mt-4">
        {isAnswered ? (
          <div
            className={`rounded-xl border p-4 space-y-2.5 ${
              isCorrect
                ? 'border-emerald-500/45 bg-emerald-500/10'
                : 'border-rose-500/45 bg-rose-500/10'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold">
                {isCorrect ? (
                  <>
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-emerald-800 dark:text-emerald-300">
                      ถูกต้อง! คำตอบคือ {answerModel.id} ({answerModel.fullName})
                    </span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-5 w-5 text-rose-600 dark:text-rose-400" />
                    <span className="text-rose-800 dark:text-rose-300">
                      ยังไม่ตรง — คำตอบที่ถูกคือ {answerModel.id} ({answerModel.fullName})
                    </span>
                  </>
                )}
              </div>

              {/* Discretionary vs Non-Discretionary badge */}
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                  answerModel.category === 'Discretionary'
                    ? 'border-amber-500/50 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                    : 'border-violet-500/50 bg-violet-500/15 text-violet-800 dark:text-violet-300'
                }`}
              >
                <Shield className="h-3 w-3" />
                {answerModel.category}
              </span>
            </div>

            <div className="text-xs font-mono text-[var(--muted)]">
              Clue: {scenario.clueEn}
            </div>

            <p className="text-xs sm:text-sm leading-relaxed text-[var(--text)]">
              {scenario.rationaleTh}
            </p>

            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)]/85 px-3 py-2 text-xs text-[var(--text)]">
              <strong>จุดจำสอบ ISC2:</strong> {scenario.examTrapTh}
            </div>

            <div className="flex justify-end pt-1">
              {currentIdx < SCENARIOS.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIdx((i) => i + 1)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--brand)] px-3.5 py-1.5 text-xs font-bold text-[var(--on-brand)] hover:opacity-95 transition cursor-pointer"
                >
                  <span>สถานการณ์ถัดไป</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <div className="text-xs font-bold text-[var(--brand-strong)] dark:text-[var(--brand)]">
                  ครบทั้ง 5 โมเดลแล้ว! ได้คะแนน {correctCount} / {SCENARIOS.length}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface-2)]/30 px-4 py-3 text-xs text-[var(--muted)]">
            คลิกเลือกโมเดล Access Control ด้านบนเพื่อตรวจคำตอบและดูคำอธิบายแบบ ISC2 CC
          </div>
        )}
      </div>
    </section>
  );
}
