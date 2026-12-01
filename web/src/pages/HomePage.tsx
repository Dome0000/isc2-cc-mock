import {
  ArrowRight,
  Award,
  BookOpen,
  BookText,
  CalendarCheck2,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  FileText,
  Layers,
  Shield,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  DOMAINS_META,
  OFFICIAL_EXAM_FACTS,
  STUDY_PLAN_WEEKS,
} from '../constants/domains';
import { useAppState } from '../context/AppStateContext';
import { domainsData, TOTAL_DOMAIN_SECTIONS } from '../lib/data';

export function HomePage() {
  const { readSections, studyPlan, toggleStudyPlanWeek, mockHistory } = useAppState();

  const completedSections = domainsData.reduce(
    (sum, d) => sum + d.sections.filter((s) => Boolean(readSections[s.id])).length,
    0,
  );
  const overallPercent =
    TOTAL_DOMAIN_SECTIONS > 0
      ? Math.round((completedSections / TOTAL_DOMAIN_SECTIONS) * 100)
      : 0;

  const latestMock = mockHistory[0] ?? null;
  const completedWeeks = STUDY_PLAN_WEEKS.filter((w) => Boolean(studyPlan[w.id])).length;

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      {/* Hero Readiness Card */}
      <section className="relative overflow-hidden rounded-3xl border border-[var(--border)] bg-gradient-to-br from-emerald-600 via-emerald-700 to-slate-900 p-6 sm:p-8 text-white shadow-lg">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-emerald-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 left-1/3 h-64 w-64 rounded-full bg-teal-300/15 blur-3xl" />

        <div className="relative z-10 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold backdrop-blur-xs">
              <Shield className="h-3.5 w-3.5 text-emerald-300" />
              <span>ISC2 Certified in Cybersecurity (CC) · Outline 2026-09-01</span>
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight">
              เตรียมสอบ ISC2 CC ภาษาไทย
              <span className="block text-emerald-200 text-lg sm:text-xl font-semibold mt-1">
                ครบทุก 5 โดเมน · Mock Exam จับเวลาจริง · Flashcards · Glossary
              </span>
            </h1>
            <p className="text-sm sm:text-base text-emerald-50/90 max-w-2xl leading-relaxed">
              ออกแบบสำหรับผู้เริ่มต้นจนถึงพร้อมสอบจริง อธิบายแนวคิดจากง่ายไปยาก พร้อมแผนภาพ, Quick Check,
              ข้อสอบจำลองถ่วงน้ำหนักตามข้อสอบจริง และวิเคราะห์จุดอ่อนรายหัวข้อ
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/mock-exam"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-emerald-800 shadow-sm transition hover:bg-emerald-50"
              >
                <ClipboardCheck className="h-4 w-4" />
                <span>ทำ Mock Exam 100 ข้อ</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/domain/1"
                className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-xs transition hover:bg-white/20"
              >
                <BookOpen className="h-4 w-4" />
                <span>เริ่มอ่าน Domain 1 (24%)</span>
              </Link>
            </div>
          </div>

          {/* Readiness Metrics */}
          <div className="min-w-0 lg:col-span-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
            <div className="rounded-2xl border border-white/15 bg-slate-950/35 p-4 backdrop-blur-sm">
              <div className="flex items-center justify-between text-xs text-emerald-100/80">
                <span className="font-semibold">ความพร้อมด้านเนื้อหา (Reading)</span>
                <span className="font-mono font-bold text-emerald-300">
                  {completedSections}/{TOTAL_DOMAIN_SECTIONS} หัวข้อ
                </span>
              </div>
              <div className="mt-2 flex items-end justify-between gap-3">
                <div className="text-3xl font-extrabold font-mono">{overallPercent}%</div>
                <div className="text-xs text-emerald-100/75">
                  แผน 4 สัปดาห์: {completedWeeks}/{STUDY_PLAN_WEEKS.length}
                </div>
              </div>
              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-emerald-400 transition-all duration-300"
                  style={{ width: `${overallPercent}%` }}
                />
              </div>
            </div>

            <div className="rounded-2xl border border-white/15 bg-slate-950/35 p-4 backdrop-blur-sm">
              <div className="flex items-center justify-between text-xs text-emerald-100/80">
                <span className="font-semibold">คะแนน Mock Exam ล่าสุด</span>
                <TrendingUp className="h-4 w-4 text-emerald-300" />
              </div>
              {latestMock ? (
                <div className="mt-1.5 flex items-baseline justify-between gap-2">
                  <div>
                    <span className="font-mono text-2xl font-extrabold">
                      ~{latestMock.scaledScore}
                    </span>
                    <span className="text-xs text-emerald-100/80"> / 1000</span>
                    <span className="ml-2 font-mono text-xs text-emerald-200">
                      ({latestMock.correct}/{latestMock.total} · {latestMock.percent}%)
                    </span>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      latestMock.passed
                        ? 'bg-emerald-400/25 text-emerald-200'
                        : 'bg-rose-400/25 text-rose-200'
                    }`}
                  >
                    {latestMock.passed ? 'ผ่านเกณฑ์ ~700' : 'ต่ำกว่า ~700'}
                  </span>
                </div>
              ) : (
                <div className="mt-1.5 text-sm text-emerald-100/85">
                  ยังไม่มีประวัติการสอบ — ลองทำชุด 100 ข้อหรือชุดย่อยเพื่อวัดระดับเริ่มต้น
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 5 Domain Weight Cards */}
      <section aria-labelledby="domains-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="domains-heading" className="text-xl font-bold text-[var(--text)]">
              น้ำหนัก 5 โดเมน (Effective 2026-09-01)
            </h2>
            <p className="text-sm text-[var(--muted)]">
              คลิกที่แต่ละโดเมนเพื่อเข้าสู่บทเรียนพร้อมแผนภาพ ตารางเปรียบเทียบ และ Quick Check
            </p>
          </div>
          <span className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-medium text-[var(--muted)]">
            D1 + D4 รวมกัน 45.3% ของข้อสอบทั้งหมด
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {DOMAINS_META.map((dm) => {
            const domainObj = domainsData.find((d) => d.id === dm.id);
            const total = domainObj?.sections.length ?? 0;
            const done =
              domainObj?.sections.filter((s) => Boolean(readSections[s.id])).length ?? 0;
            const pct = total > 0 ? Math.round((done / total) * 100) : 0;

            return (
              <Link
                key={dm.id}
                to={`/domain/${dm.id}`}
                className="group flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-[var(--brand)] hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold ${dm.badgeClass}`}
                    >
                      <span>Domain {dm.id}</span>
                    </span>
                    <span className="font-mono text-sm font-extrabold text-[var(--text)]">
                      {dm.weight}
                      <span className="ml-1 text-xs font-normal text-[var(--muted)]">
                        (~{dm.targetQuestions100} ข้อ)
                      </span>
                    </span>
                  </div>
                  <h3 className="mt-3 text-base font-bold text-[var(--text)] group-hover:text-[var(--brand)] transition">
                    {dm.name}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
                    {dm.summary}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-[var(--border)]">
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="text-[var(--muted)]">{dm.thaiSubtitle}</span>
                    <span className="font-mono font-semibold text-[var(--text)]">
                      {done}/{total} ({pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${pct}%`, backgroundColor: dm.barColor }}
                    />
                  </div>
                </div>
              </Link>
            );
          })}

          {/* Quick Tools Card */}
          <div className="flex flex-col justify-between rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface-2)]/50 p-5">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--brand)]">
                <Sparkles className="h-4 w-4" />
                <span>เครื่องมือฝึกสอบครบชุด</span>
              </div>
              <h3 className="mt-2 text-base font-bold text-[var(--text)]">
                ฝึกทำข้อสอบและทบทวนคำศัพท์
              </h3>
              <p className="mt-1 text-xs text-[var(--muted)]">
                สลับใช้ Quiz รายโดเมน, Flashcards 208 ใบ, Glossary A–Z และ Cheat Sheet ได้ทันที
              </p>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Link
                to="/quiz"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--text)] hover:border-[var(--brand)]"
              >
                <Sparkles className="h-3.5 w-3.5 text-emerald-500" />
                Quiz รายโดเมน
              </Link>
              <Link
                to="/flashcards"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--text)] hover:border-[var(--brand)]"
              >
                <Layers className="h-3.5 w-3.5 text-violet-500" />
                Flashcards
              </Link>
              <Link
                to="/glossary"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--text)] hover:border-[var(--brand)]"
              >
                <BookText className="h-3.5 w-3.5 text-blue-500" />
                Glossary A–Z
              </Link>
              <Link
                to="/cheatsheet"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--text)] hover:border-[var(--brand)]"
              >
                <FileText className="h-3.5 w-3.5 text-amber-500" />
                Cheat Sheet
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Official ISC2 CC Exam Facts */}
      <section aria-labelledby="facts-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-[var(--brand)]" />
            <h2 id="facts-heading" className="text-xl font-bold text-[var(--text)]">
              ข้อมูลข้อสอบ ISC2 CC อย่างเป็นทางการ
            </h2>
          </div>
          <span className="font-mono text-xs text-[var(--muted)]">
            ตรวจสอบจาก isc2.org เมื่อ 2026-11-20
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {OFFICIAL_EXAM_FACTS.map((fact) => (
            <div
              key={fact.label}
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs"
            >
              <div className="text-xs font-semibold text-[var(--muted)]">{fact.label}</div>
              <div className="mt-1 font-mono text-lg font-extrabold text-[var(--brand)]">
                {fact.value}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--muted)]">{fact.detail}</p>
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-amber-500/30 bg-amber-500/8 px-4 py-3 text-xs text-[var(--text)]">
          <strong className="text-amber-700 dark:text-amber-300">หมายเหตุสำคัญ:</strong>{' '}
          คะแนนจำลองในหน้า Mock Exam ของเว็บนี้เป็นการเทียบสัดส่วนเชิงเส้นเป็นค่าประมาณ (~700/1000)
          ไม่ใช่คะแนนทางการและไม่ใช่การจำลองระบบ Computerized Adaptive Testing (CAT) จริงของ ISC2
        </div>
      </section>

      {/* Interactive 4-Week Study Plan */}
      <section aria-labelledby="plan-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarCheck2 className="h-5 w-5 text-[var(--brand)]" />
            <h2 id="plan-heading" className="text-xl font-bold text-[var(--text)]">
              แผนอ่าน 4 สัปดาห์ (Checklist)
            </h2>
          </div>
          <span className="font-mono text-xs font-semibold text-[var(--brand)]">
            สำเร็จแล้ว {completedWeeks} / {STUDY_PLAN_WEEKS.length} สัปดาห์
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {STUDY_PLAN_WEEKS.map((week) => {
            const checked = Boolean(studyPlan[week.id]);
            return (
              <div
                key={week.id}
                className={`rounded-2xl border p-4 sm:p-5 transition ${
                  checked
                    ? 'border-emerald-500/50 bg-emerald-500/5'
                    : 'border-[var(--border)] bg-[var(--surface)]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => toggleStudyPlanWeek(week.id)}
                    aria-pressed={checked}
                    className="flex items-start gap-3 text-left"
                  >
                    {checked ? (
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" />
                    ) : (
                      <Circle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--muted)]" />
                    )}
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-[var(--surface-2)] px-2 py-0.5 font-mono text-xs font-bold text-[var(--text)]">
                          Week {week.week}
                        </span>
                        <span className="text-xs font-semibold text-[var(--brand)]">
                          {week.domainsLabel}
                        </span>
                      </div>
                      <h3
                        className={`mt-1 text-base font-bold ${
                          checked ? 'line-through opacity-75' : 'text-[var(--text)]'
                        }`}
                      >
                        {week.title}
                      </h3>
                    </div>
                  </button>
                  <Link
                    to={week.targetRoute}
                    className="shrink-0 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1 text-xs font-semibold text-[var(--text)] hover:border-[var(--brand)]"
                  >
                    ไปหน้านี้ →
                  </Link>
                </div>

                <ul className="mt-3 space-y-1 pl-8 text-xs text-[var(--muted)] list-disc">
                  {week.tasks.map((task) => (
                    <li key={task}>{task}</li>
                  ))}
                </ul>
                <div className="mt-3 ml-8 rounded-lg bg-[var(--surface-2)]/70 px-3 py-1.5 text-xs">
                  <span className="font-semibold text-[var(--text)]">เกณฑ์ผ่าน: </span>
                  <span className="text-[var(--muted)]">{week.passCriteria}</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
