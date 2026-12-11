import { AlertTriangle, Building2, Cloud, ShieldCheck, Users } from 'lucide-react';
import { useState } from 'react';
import type { WidgetProps } from './types';

type CloudModelId = 'on-prem' | 'iaas' | 'paas' | 'saas';
type OwnerKind = 'customer' | 'shared' | 'csp';

interface LayerRow {
  id: string;
  nameEn: string;
  nameTh: string;
  ownership: Record<CloudModelId, { owner: OwnerKind; noteTh: string }>;
}

interface CloudModelMeta {
  id: CloudModelId;
  label: string;
  examples: string;
  summaryTh: string;
  examTrapTh: string;
}

const MODELS: CloudModelMeta[] = [
  {
    id: 'on-prem',
    label: 'On-Premises',
    examples: 'Datacenter ขององค์กรเอง',
    summaryTh: 'องค์กรควบคุมและรับผิดชอบความปลอดภัยครบทุกชั้นตั้งแต่อาคารจนถึงข้อมูล',
    examTrapTh:
      'On-Premises ให้การควบคุมสูงสุด (Full Control) แต่ต้นทุนลงทุน (CapEx) และการบำรุงรักษาทั้งหมดตกอยู่ที่องค์กรเอง',
  },
  {
    id: 'iaas',
    label: 'IaaS',
    examples: 'AWS EC2 · Azure VM · GCP Compute',
    summaryTh:
      'CSP ดูแลศูนย์ข้อมูล ฮาร์ดแวร์ และ Hypervisor ส่วนลูกค้าต้องดูแล OS, Patching, แอป, IAM และข้อมูลเองทั้งหมด',
    examTrapTh:
      'จุดหลอกข้อสอบ IaaS: ลูกค้ายังต้อง "Patch ระบบปฏิบัติการ (Guest OS)" และตั้งค่า Firewall/Security Group เอง! CSP ไม่ได้อัปเดต Windows/Linux ใน VM ให้เรา',
  },
  {
    id: 'paas',
    label: 'PaaS',
    examples: 'Azure App Service · AWS RDS · Cloud Run',
    summaryTh:
      'CSP ดูแลตั้งแต่อาคาร เครือข่าย จนถึง OS & Patching ส่วนลูกค้าโฟกัสที่โค้ดแอปพลิเคชัน การตั้งค่าสิทธิ์ และข้อมูล',
    examTrapTh:
      'จุดหลอกข้อสอบ PaaS: แม้ CSP จะ Patch OS และดูแล Runtime ให้ แต่หากโค้ดแอปของลูกค้ามีช่องโหว่ (เช่น SQLi) หรือข้อมูลรั่ว ลูกค้ายังต้องรับผิดชอบ!',
  },
  {
    id: 'saas',
    label: 'SaaS',
    examples: 'Microsoft 365 · Google Workspace · Salesforce',
    summaryTh:
      'CSP ดูแลโครงสร้างพื้นฐานและตัวแอปพลิเคชันเกือบทั้งหมด แต่ลูกค้ายังคงรับผิดชอบข้อมูล บัญชีผู้ใช้ สิทธิ์ (MFA/RBAC) และอุปกรณ์ปลายทาง',
    examTrapTh:
      'จุดหลอกข้อสอบยอดฮิต! ต่อให้ใช้ SaaS ลูกค้าก็โอนความรับผิดชอบ "Data & Classification" และ "การจัดการบัญชีผู้ใช้/MFA" ให้ CSP ไม่ได้เด็ดขาด!',
  },
];

// Strictly ordered Customer Top -> CSP Bottom
const LAYERS: LayerRow[] = [
  {
    id: 'data',
    nameEn: 'Data & Classification',
    nameTh: 'ข้อมูล การจัดชั้นความลับ และการเข้ารหัสข้อมูล',
    ownership: {
      'on-prem': { owner: 'customer', noteTh: 'ลูกค้าดูแลทั้งหมด' },
      iaas: { owner: 'customer', noteTh: 'ลูกค้าเป็นเจ้าของข้อมูลเสมอ' },
      paas: { owner: 'customer', noteTh: 'ลูกค้าเป็นเจ้าของข้อมูลเสมอ' },
      saas: { owner: 'customer', noteTh: 'ลูกค้าเป็นเจ้าของข้อมูลเสมอ' },
    },
  },
  {
    id: 'iam',
    nameEn: 'IAM & Endpoints',
    nameTh: 'บัญชีผู้ใช้ สิทธิ์การเข้าถึง MFA และอุปกรณ์ปลายทาง',
    ownership: {
      'on-prem': { owner: 'customer', noteTh: 'ลูกค้าดูแล AD / อุปกรณ์ทั้งหมด' },
      iaas: { owner: 'customer', noteTh: 'ลูกค้ากำหนดสิทธิ์และดูแลอุปกรณ์' },
      paas: { owner: 'shared', noteTh: 'ลูกค้าคุม User/MFA · CSP คุมระบบ Identity พื้นฐาน' },
      saas: { owner: 'shared', noteTh: 'ลูกค้าคุม User/MFA/อุปกรณ์ · CSP คุมโครงสร้าง Auth' },
    },
  },
  {
    id: 'apps',
    nameEn: 'Applications',
    nameTh: 'แอปพลิเคชัน โค้ด และการตั้งค่าซอฟต์แวร์',
    ownership: {
      'on-prem': { owner: 'customer', noteTh: 'ลูกค้าพัฒนาและดูแลเอง' },
      iaas: { owner: 'customer', noteTh: 'ลูกค้าติดตั้งและดูแลแอปบน VM' },
      paas: { owner: 'customer', noteTh: 'ลูกค้าดูแลโค้ดแอปและการตั้งค่า' },
      saas: { owner: 'csp', noteTh: 'CSP พัฒนาและอัปเดตแอปให้' },
    },
  },
  {
    id: 'os',
    nameEn: 'OS & Patching',
    nameTh: 'ระบบปฏิบัติการและการอัปเดตแพตช์ช่องโหว่',
    ownership: {
      'on-prem': { owner: 'customer', noteTh: 'ลูกค้าดูแล OS และ Patch เอง' },
      iaas: { owner: 'customer', noteTh: 'ลูกค้าต้อง Patch Guest OS เอง!' },
      paas: { owner: 'csp', noteTh: 'CSP ดูแลและ Patch OS ให้' },
      saas: { owner: 'csp', noteTh: 'CSP ดูแลและ Patch OS ให้' },
    },
  },
  {
    id: 'virt',
    nameEn: 'Virtualization & Network',
    nameTh: 'Hypervisor และเครือข่ายพื้นฐาน',
    ownership: {
      'on-prem': { owner: 'customer', noteTh: 'ลูกค้าดูแล Switch/Hypervisor เอง' },
      iaas: { owner: 'shared', noteTh: 'CSP คุม Hypervisor/สายหลัก · ลูกค้าคุม VPC/Firewall เสมือน' },
      paas: { owner: 'csp', noteTh: 'CSP ดูแล Virtualization และเครือข่าย' },
      saas: { owner: 'csp', noteTh: 'CSP ดูแล Virtualization และเครือข่าย' },
    },
  },
  {
    id: 'physical',
    nameEn: 'Physical Datacenter',
    nameTh: 'อาคารศูนย์ข้อมูล ไฟฟ้า แอร์ และฮาร์ดแวร์กายภาพ',
    ownership: {
      'on-prem': { owner: 'customer', noteTh: 'ลูกค้าดูแลศูนย์ข้อมูลเอง' },
      iaas: { owner: 'csp', noteTh: 'CSP ดูแลความปลอดภัยกายภาพ' },
      paas: { owner: 'csp', noteTh: 'CSP ดูแลความปลอดภัยกายภาพ' },
      saas: { owner: 'csp', noteTh: 'CSP ดูแลความปลอดภัยกายภาพ' },
    },
  },
];

function getOwnerMeta(owner: OwnerKind): {
  label: string;
  badgeClass: string;
  rowBorder: string;
} {
  if (owner === 'customer') {
    return {
      label: 'Customer (ลูกค้า)',
      badgeClass:
        'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950',
      rowBorder: 'border-emerald-500/45 bg-emerald-500/10',
    };
  }
  if (owner === 'shared') {
    return {
      label: 'Shared (ร่วมกัน)',
      badgeClass:
        'bg-amber-500 text-slate-950 dark:bg-amber-400 dark:text-slate-950',
      rowBorder: 'border-amber-500/45 bg-amber-500/10',
    };
  }
  return {
    label: 'CSP (ผู้ให้บริการ)',
    badgeClass:
      'bg-slate-600 text-white dark:bg-slate-400 dark:text-slate-950',
    rowBorder: 'border-[var(--border)] bg-[var(--surface-2)]/70',
  };
}

export default function CloudSharedRespWidget(_props: WidgetProps) {
  const [modelId, setModelId] = useState<CloudModelId>('iaas');

  const activeModel = MODELS.find((m) => m.id === modelId) ?? MODELS[1];

  const counts = LAYERS.reduce(
    (acc, layer) => {
      acc[layer.ownership[modelId].owner] += 1;
      return acc;
    },
    { customer: 0, shared: 0, csp: 0 },
  );

  return (
    <section
      aria-label="แบบจำลอง Cloud Shared Responsibility (On-Premises, IaaS, PaaS, SaaS)"
      className="my-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 shadow-sm"
    >
      {/* Header & Model Switcher */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-amber-800 dark:text-amber-300">
            Interactive Matrix · Domain 4
          </span>
          <h3 className="mt-1 text-base sm:text-lg font-bold text-[var(--text)]">
            Cloud Shared Responsibility Model (Customer Top → CSP Bottom)
          </h3>
        </div>

        <div
          role="tablist"
          aria-label="เลือกรูปแบบบริการคลาวด์"
          className="grid grid-cols-4 gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-1"
        >
          {MODELS.map((m) => {
            const active = m.id === modelId;
            return (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setModelId(m.id)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                  active
                    ? 'bg-[var(--brand)] text-[var(--on-brand)] shadow-xs'
                    : 'text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Model summary bar & Legend */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/50 px-3.5 py-2.5 text-xs">
        <div className="flex items-center gap-2 text-[var(--text)]">
          {modelId === 'on-prem' ? (
            <Building2 className="h-4 w-4 shrink-0 text-[var(--brand)]" />
          ) : (
            <Cloud className="h-4 w-4 shrink-0 text-[var(--brand)]" />
          )}
          <span>
            <strong>{activeModel.label}</strong> ({activeModel.examples})
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-semibold">
          <span className="inline-flex items-center gap-1 text-emerald-800 dark:text-emerald-300">
            <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600" />
            ลูกค้า ({counts.customer})
          </span>
          <span className="inline-flex items-center gap-1 text-amber-800 dark:text-amber-300">
            <span className="h-2.5 w-2.5 rounded-xs bg-amber-500" />
            ร่วมกัน ({counts.shared})
          </span>
          <span className="inline-flex items-center gap-1 text-[var(--muted)]">
            <span className="h-2.5 w-2.5 rounded-xs bg-slate-500" />
            CSP ({counts.csp})
          </span>
        </div>
      </div>

      {/* 6 Layers Stack (Customer Top -> CSP Bottom) */}
      <div className="space-y-2" aria-live="polite">
        {LAYERS.map((layer, idx) => {
          const cell = layer.ownership[modelId];
          const meta = getOwnerMeta(cell.owner);
          return (
            <div
              key={layer.id}
              className={`flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between rounded-xl border px-3.5 py-2.5 transition ${meta.rowBorder}`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] font-bold text-[var(--muted)]">
                    0{idx + 1}
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-[var(--text)]">
                    {layer.nameEn}
                  </span>
                </div>
                <div className="mt-0.5 pl-6 text-[11px] sm:text-xs text-[var(--muted)]">
                  {layer.nameTh} — <span className="text-[var(--text)]">{cell.noteTh}</span>
                </div>
              </div>

              <span
                className={`self-start sm:self-center shrink-0 rounded-full px-3 py-1 text-[11px] font-bold ${meta.badgeClass}`}
              >
                {meta.label}
              </span>
            </div>
          );
        })}
      </div>

      {/* Live Exam Trap Takeaway */}
      <div
        aria-live="polite"
        className="mt-4 rounded-xl border-2 border-amber-500/45 bg-amber-500/10 p-3.5 space-y-2"
      >
        <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-amber-900 dark:text-amber-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>จุดหลอกข้อสอบ ({activeModel.label})</span>
        </div>
        <p className="text-xs sm:text-sm leading-relaxed text-[var(--text)]">
          {activeModel.examTrapTh}
        </p>
        <div className="flex flex-wrap items-center gap-3 border-t border-amber-500/25 pt-2 text-[11px] text-[var(--muted)]">
          <span className="inline-flex items-center gap-1 font-semibold text-[var(--text)]">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            กฎเหล็ก: Data &amp; Classification เป็นของลูกค้า 100% ทุกโมเดล
          </span>
          <span className="inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
            โอนงานได้ แต่โอน Accountability ไม่ได้
          </span>
        </div>
      </div>
    </section>
  );
}
