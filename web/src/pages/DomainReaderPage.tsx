import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Circle,
  ListChecks,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { DomainBadge } from '../components/DomainBadge';
import { getDomainMeta } from '../constants/domains';
import { useAppState } from '../context/AppStateContext';
import { domainsData, glossaryData, type GlossaryItem } from '../lib/data';

interface ActiveTermPopover {
  item: GlossaryItem;
  x: number;
  y: number;
}

export function DomainReaderPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const domainId = Math.min(5, Math.max(1, Number(id) || 1));

  const domain = useMemo(
    () => domainsData.find((d) => d.id === domainId) ?? domainsData[0],
    [domainId],
  );
  const meta = getDomainMeta(domain.id);
  const { readSections, toggleSectionRead } = useAppState();

  const [activeSectionId, setActiveSectionId] = useState<string>(
    domain.sections[0]?.id ?? '',
  );
  const [termPopover, setTermPopover] = useState<ActiveTermPopover | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  const glossaryMap = useMemo(() => {
    const map = new Map<string, GlossaryItem>();
    for (const g of glossaryData) {
      map.set(g.term.toLowerCase(), g);
    }
    return map;
  }, []);

  // Reset active section when switching domains & scroll to hash if present
  useEffect(() => {
    setTermPopover(null);
    const hashId = location.hash.replace(/^#/, '');
    if (hashId) {
      setActiveSectionId(hashId);
      const timer = window.setTimeout(() => {
        const el = document.getElementById(hashId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 60);
      return () => window.clearTimeout(timer);
    } else {
      setActiveSectionId(domain.sections[0]?.id ?? '');
      window.scrollTo({ top: 0 });
    }
  }, [domain.id, domain.sections, location.hash]);

  // Scroll-spy using IntersectionObserver
  useEffect(() => {
    const sectionEls = domain.sections
      .map((s) => document.getElementById(s.id))
      .filter((el): el is HTMLElement => el !== null);

    if (sectionEls.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) {
          setActiveSectionId(visible[0].target.id);
        }
      },
      {
        rootMargin: '-90px 0px -65% 0px',
        threshold: 0.01,
      },
    );

    sectionEls.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [domain]);

  // Handle click on inline glossary term buttons (button.term[data-term])
  useEffect(() => {
    const container = contentRef.current;
    if (!container) return;

    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const btn = target?.closest('button.term[data-term]') as HTMLElement | null;
      if (!btn) {
        setTermPopover(null);
        return;
      }
      e.stopPropagation();
      const termKey = btn.getAttribute('data-term')?.trim().toLowerCase() ?? '';
      const found =
        glossaryMap.get(termKey) ??
        glossaryData.find((g) => g.term.toLowerCase().includes(termKey));
      if (!found) return;

      const rect = btn.getBoundingClientRect();
      const x = Math.min(window.innerWidth - 336, Math.max(16, rect.left));
      const y = Math.min(window.innerHeight - 180, rect.bottom + 8);
      setTermPopover({ item: found, x, y });
    };

    container.addEventListener('click', handleClick);
    const closeOnDocClick = () => setTermPopover(null);
    document.addEventListener('click', closeOnDocClick);
    return () => {
      container.removeEventListener('click', handleClick);
      document.removeEventListener('click', closeOnDocClick);
    };
  }, [glossaryMap]);

  const completedCount = domain.sections.filter((s) => Boolean(readSections[s.id])).length;
  const pct =
    domain.sections.length > 0
      ? Math.round((completedCount / domain.sections.length) * 100)
      : 0;

  const prevDomain = domain.id > 1 ? domainsData.find((d) => d.id === domain.id - 1) : null;
  const nextDomain = domain.id < 5 ? domainsData.find((d) => d.id === domain.id + 1) : null;

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setActiveSectionId(sectionId);
    }
  };

  return (
    <div className="mx-auto max-w-6xl min-w-0">
      {/* Header Banner */}
      <div className="mb-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/"
              className="text-xs font-medium text-[var(--muted)] hover:text-[var(--brand)]"
            >
              หน้าหลัก
            </Link>
            <span className="text-xs text-[var(--muted)]">/</span>
            <DomainBadge domainId={domain.id} showWeight />
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className="font-mono font-bold text-[var(--brand)]">
              อ่านจบ {completedCount}/{domain.sections.length} หัวข้อ ({pct}%)
            </span>
          </div>
        </div>

        <h1 className="mt-3 text-2xl sm:text-3xl font-extrabold text-[var(--text)]">
          Domain {domain.id}: {domain.title}
        </h1>
        <p className="mt-1.5 text-sm text-[var(--muted)]">{meta.summary}</p>
        <p className="mt-2 text-xs text-[var(--muted)]">
          💡 คำศัพท์ที่ขีดเส้นใต้จุดไข่ปลาในเนื้อหาสามารถคลิกเพื่อดูคำอธิบายภาษาไทยได้ทันที
        </p>

        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{ width: `${pct}%`, backgroundColor: meta.barColor }}
          />
        </div>
      </div>

      {/* Mobile / Tablet Quick Section Pills */}
      <div className="mb-5 flex w-full max-w-full gap-2 overflow-x-auto pb-2 xl:hidden">
        {domain.sections.map((sec) => {
          const isDone = Boolean(readSections[sec.id]);
          const isActive = activeSectionId === sec.id;
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => scrollToSection(sec.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                isActive
                  ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)]'
                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]'
              }`}
            >
              {isDone && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />}
              <span>{sec.title}</span>
            </button>
          );
        })}
      </div>

      {/* Reader Grid: Main Sections + Sticky TOC */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_270px]">
        <div ref={contentRef} className="min-w-0 space-y-6">
          {domain.sections.map((sec) => {
            const isDone = Boolean(readSections[sec.id]);
            return (
              <article
                key={sec.id}
                id={sec.id}
                className="min-w-0 max-w-full scroll-mt-20 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-7 shadow-xs"
              >
                <div
                  className="academy-prose"
                  dangerouslySetInnerHTML={{ __html: sec.html }}
                />

                {/* Section completion toggle */}
                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/70 p-4">
                  <button
                    type="button"
                    onClick={() => toggleSectionRead(sec.id)}
                    aria-pressed={isDone}
                    className="inline-flex items-center gap-2.5 text-sm font-semibold text-[var(--text)] cursor-pointer"
                  >
                    {isDone ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                    ) : (
                      <Circle className="h-5 w-5 text-[var(--muted)]" />
                    )}
                    <span>
                      {isDone
                        ? 'อ่านจบหัวข้อนี้แล้ว (บันทึกอัตโนมัติ)'
                        : 'ติ๊กเมื่ออ่านจบหัวข้อนี้แล้ว'}
                    </span>
                  </button>
                  <Link
                    to={`/quiz?domain=${domain.id}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--brand)] hover:border-[var(--brand)]"
                  >
                    <ListChecks className="h-3.5 w-3.5" />
                    <span>ฝึกทำ Quiz โดเมน {domain.id}</span>
                  </Link>
                </div>
              </article>
            );
          })}

          {/* Domain Pager */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            {prevDomain ? (
              <Link
                to={`/domain/${prevDomain.id}`}
                className="inline-flex max-w-full min-w-0 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold text-[var(--text)] hover:border-[var(--brand)]"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" />
                <span className="truncate">
                  Domain {prevDomain.id}: {prevDomain.title}
                </span>
              </Link>
            ) : (
              <Link
                to="/"
                className="inline-flex max-w-full min-w-0 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold text-[var(--text)] hover:border-[var(--brand)]"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" />
                <span>กลับหน้าหลัก</span>
              </Link>
            )}

            {nextDomain ? (
              <Link
                to={`/domain/${nextDomain.id}`}
                className="inline-flex max-w-full min-w-0 items-center gap-2 rounded-xl bg-[var(--brand)] px-4 py-2.5 text-sm font-semibold text-[var(--on-brand)] hover:bg-[var(--brand-strong)]"
              >
                <span className="truncate">
                  Domain {nextDomain.id}: {nextDomain.title}
                </span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </Link>
            ) : (
              <Link
                to="/mock-exam"
                className="inline-flex max-w-full min-w-0 items-center gap-2 rounded-xl bg-[var(--brand)] px-4 py-2.5 text-sm font-semibold text-[var(--on-brand)] hover:bg-[var(--brand-strong)]"
              >
                <span>พร้อมทำ Mock Exam 100 ข้อ</span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </Link>
            )}
          </div>
        </div>

        {/* Sticky TOC Sidebar (Desktop xl+) */}
        <aside className="hidden xl:block">
          <div className="sticky top-20 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
                สารบัญ Domain {domain.id}
              </h2>
              <span className="font-mono text-xs font-bold text-[var(--brand)]">
                {completedCount}/{domain.sections.length}
              </span>
            </div>
            <nav aria-label="สารบัญหัวข้อย่อย" className="space-y-1">
              {domain.sections.map((sec) => {
                const isDone = Boolean(readSections[sec.id]);
                const isActive = activeSectionId === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => scrollToSection(sec.id)}
                    className={`flex w-full items-start gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition ${
                      isActive
                        ? 'bg-[var(--brand-soft)] font-semibold text-[var(--brand-strong)] dark:text-[var(--brand)]'
                        : 'text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'
                    }`}
                  >
                    {isDone ? (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                    ) : (
                      <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 opacity-40" />
                    )}
                    <span className="leading-snug">{sec.title}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </aside>
      </div>

      {/* Inline Glossary Term Popover */}
      {termPopover && (
        <div
          role="dialog"
          aria-label={termPopover.item.term}
          onClick={(e) => e.stopPropagation()}
          style={{ left: termPopover.x, top: termPopover.y }}
          className="fixed z-50 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-2xl"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="font-bold text-sm text-[var(--brand)]">
                {termPopover.item.term}
              </div>
              <div className="text-xs font-semibold text-[var(--muted)]">
                {termPopover.item.th}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setTermPopover(null)}
              className="rounded-lg p-1 text-[var(--muted)] hover:bg-[var(--surface-2)]"
              aria-label="ปิดคำอธิบายศัพท์"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[var(--text)]">
            {termPopover.item.def}
          </p>
        </div>
      )}
    </div>
  );
}
