import { FileDown, ShieldAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { loadReferences, type ReferencesContent } from '../lib/data';

export function ReferencesPage() {
  const [references, setReferences] = useState<ReferencesContent | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadReferences().then((data) => {
      if (!cancelled) setReferences(data);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!references) {
    return (
      <div className="mx-auto max-w-4xl space-y-4" role="status" aria-label="กำลังโหลดแหล่งอ้างอิง">
        <div className="h-32 w-full animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)]" />
        <div className="h-64 w-full animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)]" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 shadow-xs">
        <h1 className="text-2xl font-extrabold text-[var(--text)]">
          {references.title}
        </h1>
        <p className="mt-1.5 text-sm text-[var(--muted)]">{references.lead}</p>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/70 p-4">
          <div>
            <div className="text-sm font-bold text-[var(--text)]">
              CC Certification Exam Outline (v01/2026 PDF)
            </div>
            <div className="text-xs text-[var(--muted)]">
              Effective Date: September 1, 2026 — สำเนา PDF เก็บไว้ในโปรเจกต์เพื่อใช้อ้างอิง
            </div>
          </div>
          <a
            href="./reference/CC_Exam_Outline_2026-09-01.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--brand)] px-4 py-2 text-xs font-bold text-[var(--on-brand)] hover:bg-[var(--brand-strong)]"
          >
            <FileDown className="h-4 w-4" />
            <span>เปิด PDF Outline</span>
          </a>
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-7 shadow-xs">
        <div
          className="academy-prose"
          dangerouslySetInnerHTML={{ __html: references.html }}
        />
      </div>

      <div className="flex items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/8 p-4 text-xs text-[var(--text)]">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
        <p className="leading-relaxed">
          <strong>Unofficial Study Material Disclaimer:</strong> เนื้อหาและข้อสอบจำลองทั้งหมดจัดทำขึ้นเพื่อการฝึกฝนเท่านั้น
          ไม่ได้รับการรับรองจาก ISC2 และไม่ถือเป็นข้อสอบจริง (brain dump) หากมีการปรับปรุงนโยบายหรือค่าสอบ
          โปรดยึดข้อมูลล่าสุดจากเว็บไซต์ทางการของ ISC2 เป็นหลัก
        </p>
      </div>
    </div>
  );
}
