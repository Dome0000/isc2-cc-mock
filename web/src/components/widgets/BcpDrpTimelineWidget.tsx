import {
  AlertOctagon,
  CheckCircle2,
  Clock,
  Flame,
  Server,
  Snowflake,
  Thermometer,
} from 'lucide-react';
import { useState } from 'react';
import type { WidgetProps } from './types';

type SiteType = 'hot' | 'warm' | 'cold';

interface SiteOption {
  id: SiteType;
  name: string;
  nameTh: string;
  costLabel: string;
  costDots: number;
  speedLabel: string;
  rtoRangeLabel: string;
  minRtoH: number;
  maxRtoH: number;
  readiness: string;
  descTh: string;
  examTipTh: string;
}

const SITE_OPTIONS: SiteOption[] = [
  {
    id: 'hot',
    name: 'Hot Site',
    nameTh: 'ศูนย์สำรองพร้อมทำงานทันที',
    costLabel: 'สูงมาก ($$$)',
    costDots: 3,
    speedLabel: 'เร็วที่สุด (นาที – 2 ชม.)',
    rtoRangeLabel: 'RTO ≤ 2 ชม.',
    minRtoH: 0,
    maxRtoH: 4,
    readiness: 'ฮาร์ดแวร์ + เครือข่าย + ซอฟต์แวร์ + ซิงก์ข้อมูลเกือบ Real-time',
    descTh:
      'พร้อมสลับระบบ (Failover) ได้เกือบจะทันที เหมาะกับระบบ Mission-Critical เช่น ธนาคาร ชำระเงิน หรือโรงพยาบาลที่ยอมรับ Downtime ได้น้อยมาก',
    examTipTh: 'ข้อสอบชอบถาม: แพงที่สุดแต่ RTO และ RPO ต่ำที่สุด!',
  },
  {
    id: 'warm',
    name: 'Warm Site',
    nameTh: 'ศูนย์สำรองกึ่งพร้อมใช้งาน',
    costLabel: 'ปานกลาง ($$)',
    costDots: 2,
    speedLabel: 'ปานกลาง (หลายชั่วโมง – 1–2 วัน)',
    rtoRangeLabel: 'RTO 4 – 24 ชม.',
    minRtoH: 4,
    maxRtoH: 24,
    readiness: 'มีอาคาร ไฟฟ้า เครือข่าย และฮาร์ดแวร์หลัก แต่ต้อง Restore ข้อมูลจาก Backup',
    descTh:
      'สมดุลระหว่างค่าใช้จ่ายกับความเร็วในการกู้คืน เมื่อเกิดภัยพิบัติทีม DR ต้องนำข้อมูลสำรองล่าสุดมา Restore และตั้งค่าเพิ่มเติมก่อนเปิดใช้งาน',
    examTipTh: 'ข้อสอบชอบถาม: ตัวเลือกสายกลาง (Balanced Cost vs Recovery Time) ต้อง Restore Backup เอง',
  },
  {
    id: 'cold',
    name: 'Cold Site',
    nameTh: 'ศูนย์สำรองพื้นที่เปล่า',
    costLabel: 'ต่ำที่สุด ($)',
    costDots: 1,
    speedLabel: 'ช้าที่สุด (หลายวัน – สัปดาห์)',
    rtoRangeLabel: 'RTO > 24 ชม.',
    minRtoH: 24,
    maxRtoH: 72,
    readiness: 'มีแค่อาคาร ไฟฟ้า แอร์ และสายสัญญาณ (ไม่มีเซิร์ฟเวอร์และข้อมูลติดตั้งไว้)',
    descTh:
      'ประหยัดงบที่สุด แต่เมื่อเกิดเหตุต้องขนย้าย/จัดซื้อฮาร์ดแวร์ ติดตั้ง OS แอป และ Restore ข้อมูลทั้งหมดใหม่ตั้งแต่ต้น',
    examTipTh: 'ข้อสอบชอบถาม: ถูกที่สุดแต่ใช้เวลากู้คืนนานที่สุด (Highest RTO)',
  },
];

const PRESETS = [
  { label: 'Core Banking', rpo: 1, rto: 2, wrt: 2, mtd: 6 },
  { label: 'E-Commerce', rpo: 4, rto: 6, wrt: 4, mtd: 16 },
  { label: 'องค์กรทั่วไป', rpo: 12, rto: 12, wrt: 6, mtd: 24 },
  { label: 'เกิน MTD (ตัวอย่างพลาด)', rpo: 8, rto: 18, wrt: 10, mtd: 20 },
];

export default function BcpDrpTimelineWidget(_props: WidgetProps) {
  const [rpo, setRpo] = useState<number>(4);
  const [rto, setRto] = useState<number>(8);
  const [wrt, setWrt] = useState<number>(4);
  const [mtd, setMtd] = useState<number>(16);
  const [selectedSite, setSelectedSite] = useState<SiteType>('warm');

  const totalRecovery = rto + wrt;
  const isExceedingMtd = totalRecovery > mtd;
  const marginHours = mtd - totalRecovery;

  // Timeline scaling: Left side max = 24h (RPO), Right side max = max(48, totalRecovery, mtd)
  const maxLeft = 24;
  const maxRight = Math.max(48, totalRecovery, mtd);

  const rpoPct = Math.min(100, (rpo / maxLeft) * 100);
  const rtoPct = Math.min(100, (rto / maxRight) * 100);
  const wrtPct = Math.min(100 - rtoPct, (wrt / maxRight) * 100);
  const mtdPct = Math.min(100, (mtd / maxRight) * 100);

  const siteMeta =
    SITE_OPTIONS.find((s) => s.id === selectedSite) ?? SITE_OPTIONS[1];

  const siteMatchesRto =
    rto >= siteMeta.minRtoH && rto <= siteMeta.maxRtoH;

  return (
    <section
      aria-label="จำลองไทม์ไลน์ BCP/DRP (RPO, RTO, WRT, MTD) และ DR Site"
      className="my-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 shadow-sm"
    >
      {/* Header */}
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-blue-700 dark:text-blue-300">
            Interactive Lab · Domain 2
          </span>
          <h3 className="mt-1 text-base sm:text-lg font-bold text-[var(--text)]">
            BCP / DRP Recovery Timeline (RPO · RTO · WRT · MTD)
          </h3>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                setRpo(p.rpo);
                setRto(p.rto);
                setWrt(p.wrt);
                setMtd(p.mtd);
              }}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text)] hover:border-[var(--brand)] transition cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Live Formula & Warning Banner */}
      <div
        aria-live="polite"
        className={`mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between rounded-xl border-2 px-3.5 py-3 ${
          isExceedingMtd
            ? 'border-rose-500/60 bg-rose-500/10'
            : 'border-emerald-500/45 bg-emerald-500/10'
        }`}
      >
        <div className="flex items-start gap-2.5">
          {isExceedingMtd ? (
            <AlertOctagon className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          )}
          <div className="text-xs sm:text-sm">
            <div
              className={`font-bold ${
                isExceedingMtd
                  ? 'text-rose-800 dark:text-rose-300'
                  : 'text-emerald-800 dark:text-emerald-300'
              }`}
            >
              {isExceedingMtd
                ? `คำเตือน! RTO + WRT (${totalRecovery} ชม.) เกิน MTD (${mtd} ชม.) อยู่ ${Math.abs(
                    marginHours,
                  )} ชม.`
                : `ผ่านเกณฑ์! RTO + WRT (${totalRecovery} ชม.) ≤ MTD (${mtd} ชม.) · เหลือเผื่อ ${marginHours} ชม.`}
            </div>
            <p className="mt-0.5 text-[var(--text)]">
              {isExceedingMtd
                ? 'ระบบหยุดชะงักนานเกินกว่าที่ธุรกิจรับไหว (Exceeds MTD) ต้องลด RTO/WRT หรือขยับไปใช้ Warm/Hot Site!'
                : 'แผน DR สามารถกู้ระบบและตรวจสอบข้อมูลกลับมาให้บริการได้ทันก่อนถึงขีดจำกัดความเสียหายของธุรกิจ'}
            </p>
          </div>
        </div>

        <div className="shrink-0 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 font-mono text-xs font-bold text-[var(--text)]">
          RTO ({rto}h) + WRT ({wrt}h) {isExceedingMtd ? '>' : '≤'} MTD ({mtd}h)
        </div>
      </div>

      {/* Visual Horizontal Timeline centered on Incident (t = 0) */}
      <div className="mb-5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/50 p-3.5 sm:p-4">
        <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-[var(--muted)]">
          <span>← ย้อนอดีต (Data Loss Window)</span>
          <span className="rounded-full bg-rose-600 px-2.5 py-0.5 text-white font-bold">
            จุดเกิดเหตุ (Incident · t = 0)
          </span>
          <span>อนาคต (Downtime &amp; Recovery) →</span>
        </div>

        {/* Two-sided track */}
        <div className="grid grid-cols-[1fr_4px_2fr] items-stretch gap-0 py-3">
          {/* Left Side: RPO going backward from Incident */}
          <div className="relative flex flex-col justify-center pr-2">
            <div className="h-9 w-full rounded-l-lg bg-[var(--surface)] border border-r-0 border-[var(--border)] flex justify-end overflow-hidden">
              <div
                className="flex h-full items-center justify-center bg-violet-600 text-[11px] font-bold text-white transition-all px-1 truncate"
                style={{ width: `${Math.max(rpo === 0 ? 0 : 12, rpoPct)}%` }}
                title={`RPO: ${rpo} ชม.`}
              >
                {rpo > 0 ? `RPO ${rpo}h` : ''}
              </div>
            </div>
            <div className="mt-1.5 text-right text-[11px] text-[var(--muted)]">
              Backup ล่าสุดก่อนเหตุ <strong className="text-[var(--text)]">-{rpo} ชม.</strong>
            </div>
          </div>

          {/* Center Incident Line */}
          <div className="relative bg-rose-600 rounded-full" aria-hidden="true" />

          {/* Right Side: RTO + WRT going forward + MTD Marker */}
          <div className="relative flex flex-col justify-center pl-2">
            <div className="relative h-9 w-full rounded-r-lg bg-[var(--surface)] border border-l-0 border-[var(--border)] flex overflow-hidden">
              <div
                className="flex h-full items-center justify-center bg-blue-600 text-[11px] font-bold text-white transition-all px-1 truncate"
                style={{ width: `${rtoPct}%` }}
                title={`RTO: ${rto} ชม.`}
              >
                RTO {rto}h
              </div>
              <div
                className={`flex h-full items-center justify-center text-[11px] font-bold text-white transition-all px-1 truncate ${
                  isExceedingMtd ? 'bg-rose-600' : 'bg-amber-600'
                }`}
                style={{ width: `${wrtPct}%` }}
                title={`WRT: ${wrt} ชม.`}
              >
                WRT {wrt}h
              </div>

              {/* MTD vertical limit marker */}
              <div
                className="pointer-events-none absolute top-0 bottom-0 border-r-2 border-dashed border-[var(--text)]"
                style={{ left: `${mtdPct}%` }}
                title={`MTD: ${mtd} ชม.`}
              />
            </div>

            {/* MTD label bar underneath */}
            <div className="relative mt-1.5 h-5 w-full text-[11px]">
              <div
                className="inline-flex items-center gap-1 font-mono font-bold text-[var(--text)]"
                style={{
                  marginLeft: `min(calc(${mtdPct}% - 36px), calc(100% - 86px))`,
                }}
              >
                ▲ MTD {mtd}h
              </div>
            </div>
          </div>
        </div>

        {/* Legend */}
        <div className="mt-1 flex flex-wrap gap-3 border-t border-[var(--border)] pt-2.5 text-[11px] text-[var(--muted)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-violet-600" />
            <strong className="text-[var(--text)]">RPO</strong> = ข้อมูลที่ยอมให้หายได้ (ความถี่ Backup)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-blue-600" />
            <strong className="text-[var(--text)]">RTO</strong> = เวลากู้ระบบ/ฮาร์ดแวร์
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-amber-600" />
            <strong className="text-[var(--text)]">WRT</strong> = เวลากู้ข้อมูล/ทดสอบก่อนเปิดใช้
          </span>
        </div>
      </div>

      {/* 4 Sliders */}
      <div className="mb-5 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/40 p-3">
          <div className="mb-1 flex items-center justify-between text-xs">
            <label htmlFor="bcp-rpo" className="font-semibold text-[var(--text)]">
              RPO (Recovery Point Objective)
            </label>
            <span className="font-mono font-bold text-violet-700 dark:text-violet-300">
              {rpo} ชม.
            </span>
          </div>
          <input
            id="bcp-rpo"
            type="range"
            min={0}
            max={24}
            step={1}
            value={rpo}
            onChange={(e) => setRpo(Number(e.target.value))}
            className="w-full accent-violet-600 cursor-pointer"
          />
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/40 p-3">
          <div className="mb-1 flex items-center justify-between text-xs">
            <label htmlFor="bcp-rto" className="font-semibold text-[var(--text)]">
              RTO (Recovery Time Objective)
            </label>
            <span className="font-mono font-bold text-blue-700 dark:text-blue-300">
              {rto} ชม.
            </span>
          </div>
          <input
            id="bcp-rto"
            type="range"
            min={1}
            max={36}
            step={1}
            value={rto}
            onChange={(e) => setRto(Number(e.target.value))}
            className="w-full accent-blue-600 cursor-pointer"
          />
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/40 p-3">
          <div className="mb-1 flex items-center justify-between text-xs">
            <label htmlFor="bcp-wrt" className="font-semibold text-[var(--text)]">
              WRT (Work Recovery Time)
            </label>
            <span className="font-mono font-bold text-amber-700 dark:text-amber-300">
              {wrt} ชม.
            </span>
          </div>
          <input
            id="bcp-wrt"
            type="range"
            min={1}
            max={24}
            step={1}
            value={wrt}
            onChange={(e) => setWrt(Number(e.target.value))}
            className="w-full accent-amber-600 cursor-pointer"
          />
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/40 p-3">
          <div className="mb-1 flex items-center justify-between text-xs">
            <label htmlFor="bcp-mtd" className="font-semibold text-[var(--text)]">
              MTD / MTPD (Downtime สูงสุดที่รับได้)
            </label>
            <span className="font-mono font-bold text-[var(--text)]">
              {mtd} ชม.
            </span>
          </div>
          <input
            id="bcp-mtd"
            type="range"
            min={4}
            max={48}
            step={1}
            value={mtd}
            onChange={(e) => setMtd(Number(e.target.value))}
            className="w-full accent-[var(--brand)] cursor-pointer"
          />
        </div>
      </div>

      {/* Bottom Quick Selector: Hot / Warm / Cold Site */}
      <div className="border-t border-[var(--border)] pt-4">
        <div className="mb-2.5 flex items-center justify-between">
          <h4 className="flex items-center gap-1.5 text-sm font-bold text-[var(--text)]">
            <Server className="h-4 w-4 text-[var(--brand)]" />
            เปรียบเทียบศูนย์สำรองฉุกเฉิน (DR Site Selection)
          </h4>
          <span className="text-[11px] text-[var(--muted)]">
            เทียบกับ RTO ปัจจุบัน: <strong className="font-mono text-[var(--text)]">{rto} ชม.</strong>
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 mb-3">
          {SITE_OPTIONS.map((site) => {
            const active = site.id === selectedSite;
            const Icon =
              site.id === 'hot' ? Flame : site.id === 'warm' ? Thermometer : Snowflake;
            return (
              <button
                key={site.id}
                type="button"
                onClick={() => setSelectedSite(site.id)}
                aria-pressed={active}
                className={`flex flex-col items-start rounded-xl border-2 p-2.5 sm:p-3 text-left transition cursor-pointer ${
                  active
                    ? 'border-[var(--brand)] bg-[var(--brand-soft)]'
                    : 'border-[var(--border)] bg-[var(--surface-2)]/40 hover:border-[var(--brand)]/60'
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <span className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[var(--text)]">
                    <Icon className="h-4 w-4 shrink-0 text-[var(--brand-strong)] dark:text-[var(--brand)]" />
                    {site.name}
                  </span>
                  <span className="hidden sm:inline font-mono text-[11px] font-semibold text-[var(--muted)]">
                    {site.costLabel}
                  </span>
                </div>
                <span className="mt-1 font-mono text-[11px] text-[var(--muted)]">
                  {site.rtoRangeLabel}
                </span>
              </button>
            );
          })}
        </div>

        {/* Selected Site Detail */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 p-3.5 text-xs sm:text-sm space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-bold text-[var(--text)]">
              {siteMeta.name} — {siteMeta.nameTh}
            </div>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                siteMatchesRto
                  ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
                  : 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
              }`}
            >
              <Clock className="h-3 w-3" />
              {siteMatchesRto
                ? `เหมาะกับ RTO ${rto} ชม. ที่ตั้งไว้`
                : `RTO ${rto} ชม. อาจเหมาะกับ Site อื่นมากกว่า (${siteMeta.rtoRangeLabel})`}
            </span>
          </div>

          <div className="grid gap-2 sm:grid-cols-3 text-xs">
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2">
              <div className="text-[var(--muted)]">ค่าใช้จ่ายสัมพัทธ์</div>
              <div className="mt-0.5 font-bold text-[var(--text)]">{siteMeta.costLabel}</div>
            </div>
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2">
              <div className="text-[var(--muted)]">ความเร็วในการกู้คืน</div>
              <div className="mt-0.5 font-bold text-[var(--text)]">{siteMeta.speedLabel}</div>
            </div>
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2">
              <div className="text-[var(--muted)]">ช่วง RTO ที่เหมาะสม</div>
              <div className="mt-0.5 font-mono font-bold text-[var(--text)]">
                {siteMeta.rtoRangeLabel}
              </div>
            </div>
          </div>

          <p className="text-[var(--text)] leading-relaxed">
            <strong>ความพร้อม:</strong> {siteMeta.readiness} — {siteMeta.descTh}
          </p>
          <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">
            💡 {siteMeta.examTipTh}
          </p>
        </div>
      </div>
    </section>
  );
}
