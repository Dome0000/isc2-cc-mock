import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronsDownUp,
  ChevronsUpDown,
  Circle,
  Clock,
  ExternalLink,
  ListChecks,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { DomainBadge } from '../components/DomainBadge';
import { WidgetHost } from '../components/widgets/WidgetHost';
import { getDomainMeta } from '../constants/domains';
import { useAppState } from '../context/AppStateContext';
import {
  domainsMeta,
  loadDomain,
  loadGlossary,
  type DomainContent,
  type GlossaryItem,
} from '../lib/data';

interface ActiveTermPopover {
  item: GlossaryItem;
  triggerRect: DOMRect;
  triggerEl: HTMLElement;
}

interface LightboxMedia {
  kind: 'svg' | 'img';
  svgHtml?: string;
  imgSrc?: string;
  imgAlt?: string;
  captionHtml: string;
  triggerEl: HTMLElement | null;
}

const ZOOM_STEPS = [1, 1.5, 2] as const;

export function DomainReaderPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const domainId = Math.min(5, Math.max(1, Number(id) || 1));

  const domainMetaEntry = useMemo(
    () => domainsMeta.find((d) => d.id === domainId) ?? domainsMeta[0],
    [domainId],
  );
  const meta = getDomainMeta(domainMetaEntry.id);
  const { readSections, toggleSectionRead } = useAppState();

  const [domain, setDomain] = useState<DomainContent | null>(null);
  const [loadingDomain, setLoadingDomain] = useState(true);
  const [glossaryItems, setGlossaryItems] = useState<GlossaryItem[]>([]);

  const [activeSectionId, setActiveSectionId] = useState<string>(
    domainMetaEntry.sections[0]?.id ?? '',
  );
  const [quickChecksExpanded, setQuickChecksExpanded] = useState(false);

  // Glossary popover state
  const [termPopover, setTermPopover] = useState<ActiveTermPopover | null>(null);
  const [popoverCoords, setPopoverCoords] = useState<{ left: number; top: number } | null>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  // Lightbox modal state
  const [lightbox, setLightbox] = useState<LightboxMedia | null>(null);
  const [zoomIdx, setZoomIdx] = useState(0);
  const lightboxCloseBtnRef = useRef<HTMLButtonElement>(null);

  const contentRef = useRef<HTMLDivElement>(null);
  const mobilePillRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const skipNextHashScrollRef = useRef(false);

  // Lazy-load domain content
  useEffect(() => {
    let cancelled = false;
    setLoadingDomain(true);
    setQuickChecksExpanded(false);
    setTermPopover(null);
    setLightbox(null);
    loadDomain(domainId).then((loaded) => {
      if (!cancelled) {
        setDomain(loaded);
        setLoadingDomain(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [domainId]);

  // Lazy-load glossary once for inline term popovers
  useEffect(() => {
    let cancelled = false;
    loadGlossary().then((items) => {
      if (!cancelled) setGlossaryItems(items);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const glossaryMap = useMemo(() => {
    const map = new Map<string, GlossaryItem>();
    for (const g of glossaryItems) {
      map.set(g.term.toLowerCase(), g);
    }
    return map;
  }, [glossaryItems]);

  // Scroll to hash when switching domains or navigating to a #section-id
  useEffect(() => {
    setTermPopover(null);
    if (skipNextHashScrollRef.current) {
      skipNextHashScrollRef.current = false;
      return;
    }
    const hashId = location.hash.replace(/^#/, '');
    if (hashId) {
      setActiveSectionId(hashId);
      if (loadingDomain) return;
      const timer = window.setTimeout(() => {
        const el = document.getElementById(hashId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 60);
      return () => window.clearTimeout(timer);
    }
    setActiveSectionId(domainMetaEntry.sections[0]?.id ?? '');
    window.scrollTo({ top: 0 });
  }, [domainId, domainMetaEntry.sections, location.hash, loadingDomain]);

  // Cumulative visibility scroll-spy
  useEffect(() => {
    if (!domain || loadingDomain) return;
    const ids = domain.sections.map((s) => s.id);
    const sectionEls = ids
      .map((secId) => document.getElementById(secId))
      .filter((el): el is HTMLElement => el !== null);
    if (sectionEls.length === 0) return;

    const visibleMap: Record<string, boolean> = {};
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          visibleMap[entry.target.id] = entry.isIntersecting;
        }
        let current: string | null = null;
        for (const secId of ids) {
          if (visibleMap[secId]) {
            current = secId;
            break;
          }
        }
        if (!current) {
          for (let i = ids.length - 1; i >= 0; i -= 1) {
            const el = document.getElementById(ids[i]);
            if (el && el.getBoundingClientRect().top < 140) {
              current = ids[i];
              break;
            }
          }
        }
        if (current) {
          setActiveSectionId(current);
        }
      },
      {
        rootMargin: '-96px 0px -65% 0px',
        threshold: 0,
      },
    );

    sectionEls.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [domain, loadingDomain]);

  // Auto-scroll active mobile pill into horizontal view
  useEffect(() => {
    const pill = mobilePillRefs.current[activeSectionId];
    if (pill && pill.offsetParent !== null) {
      pill.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [activeSectionId]);

  const scrollToSection = useCallback(
    (sectionId: string) => {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setActiveSectionId(sectionId);
        skipNextHashScrollRef.current = true;
        navigate(`/domain/${domainId}#${sectionId}`, { replace: true });
      }
    },
    [domainId, navigate],
  );

  // Close glossary popover cleanly (optionally returning focus to trigger)
  const closeTermPopover = useCallback((restoreFocus = false) => {
    setTermPopover((prev) => {
      if (restoreFocus && prev?.triggerEl) {
        window.requestAnimationFrame(() => prev.triggerEl.focus());
      }
      return null;
    });
  }, []);

  // Compute flip-aware popover coordinates after mount
  useLayoutEffect(() => {
    if (!termPopover) {
      setPopoverCoords(null);
      return;
    }
    const { triggerRect } = termPopover;
    const popEl = popoverRef.current;
    const popWidth = popEl?.offsetWidth ?? 320;
    const popHeight = popEl?.offsetHeight ?? 170;
    const margin = 12;

    const left = Math.min(
      window.innerWidth - popWidth - margin,
      Math.max(margin, triggerRect.left),
    );
    const fitsBelow = triggerRect.bottom + 8 + popHeight <= window.innerHeight - margin;
    const top = fitsBelow
      ? triggerRect.bottom + 8
      : Math.max(margin, triggerRect.top - popHeight - 8);

    setPopoverCoords({ left, top });
  }, [termPopover]);

  // Dismiss glossary popover on scroll or Escape
  useEffect(() => {
    if (!termPopover) return;
    const onScroll = () => setTermPopover(null);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeTermPopover(true);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [termPopover, closeTermPopover]);

  // Lightbox keyboard & focus management
  const closeLightbox = useCallback(() => {
    setLightbox((prev) => {
      const trigger = prev?.triggerEl;
      if (trigger) {
        window.requestAnimationFrame(() => trigger.focus());
      }
      return null;
    });
    setZoomIdx(0);
  }, []);

  useEffect(() => {
    if (!lightbox) return;
    lightboxCloseBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeLightbox();
      } else if (e.key === '+' || e.key === '=') {
        setZoomIdx((i) => Math.min(ZOOM_STEPS.length - 1, i + 1));
      } else if (e.key === '-') {
        setZoomIdx((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightbox, closeLightbox]);

  // Delegated click handler inside reader prose:
  // 1) button.term[data-term] -> Glossary Popover
  // 2) a[href^="domain"] / #anchor -> HashRouter-safe navigation
  // 3) figure.diagram-figure / figure.illustration-figure -> Lightbox Zoom modal
  useEffect(() => {
    const container = contentRef.current;
    if (!container) return;

    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;

      // 1) Glossary term button
      const termBtn = target.closest('button.term[data-term]') as HTMLElement | null;
      if (termBtn) {
        e.stopPropagation();
        const termKey = termBtn.getAttribute('data-term')?.trim().toLowerCase() ?? '';
        const found =
          glossaryMap.get(termKey) ??
          glossaryItems.find((g) => g.term.toLowerCase().includes(termKey));
        if (!found) return;
        setTermPopover({
          item: found,
          triggerRect: termBtn.getBoundingClientRect(),
          triggerEl: termBtn,
        });
        return;
      }

      // 2) Cross-domain & intra-domain anchor links (HashRouter safe)
      const anchor = target.closest('a[href]') as HTMLAnchorElement | null;
      if (anchor) {
        const href = anchor.getAttribute('href')?.trim() ?? '';
        const domainMatch = href.match(
          /^(?:\.\.\/domains\/|\.\/)?domain([1-5])\.html(?:#([^#]+))?$/i,
        );
        if (domainMatch) {
          e.preventDefault();
          const targetDom = domainMatch[1];
          const targetHash = domainMatch[2] ? `#${domainMatch[2]}` : '';
          setTermPopover(null);
          navigate(`/domain/${targetDom}${targetHash}`);
          return;
        }
        if (href.startsWith('#') && href.length > 1) {
          e.preventDefault();
          setTermPopover(null);
          scrollToSection(href.slice(1));
          return;
        }
      }

      // 3) Lightbox zoom on diagram/illustration figures (ignore clicks inside figcaption links/buttons)
      if (!target.closest('figcaption')) {
        const fig = target.closest(
          'figure.diagram-figure, figure.illustration-figure',
        ) as HTMLElement | null;
        if (fig) {
          const svgEl = fig.querySelector('svg');
          const imgEl = fig.querySelector('img');
          const captionEl = fig.querySelector('figcaption');
          const captionHtml = captionEl?.innerHTML ?? '';
          if (svgEl) {
            setTermPopover(null);
            setZoomIdx(0);
            setLightbox({
              kind: 'svg',
              svgHtml: svgEl.outerHTML,
              captionHtml,
              triggerEl: fig,
            });
            return;
          }
          if (imgEl) {
            setTermPopover(null);
            setZoomIdx(0);
            setLightbox({
              kind: 'img',
              imgSrc: imgEl.getAttribute('src') ?? '',
              imgAlt: imgEl.getAttribute('alt') ?? '',
              captionHtml,
              triggerEl: fig,
            });
            return;
          }
        }
      }

      setTermPopover(null);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const target = e.target as HTMLElement | null;
      if (!target || !target.matches('figure.diagram-figure, figure.illustration-figure')) {
        return;
      }
      e.preventDefault();
      target.click();
    };

    container.addEventListener('click', handleClick);
    container.addEventListener('keydown', handleKeyDown);
    const closeOnDocClick = () => setTermPopover(null);
    document.addEventListener('click', closeOnDocClick);
    return () => {
      container.removeEventListener('click', handleClick);
      container.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('click', closeOnDocClick);
    };
  }, [glossaryMap, glossaryItems, navigate, scrollToSection]);

  const handleToggleAllQuickChecks = () => {
    const next = !quickChecksExpanded;
    setQuickChecksExpanded(next);
    const container = contentRef.current;
    if (!container) return;
    container.querySelectorAll<HTMLDetailsElement>('.quickcheck details').forEach((d) => {
      d.open = next;
    });
  };

  const sectionList = domain?.sections ?? domainMetaEntry.sections;
  const completedCount = sectionList.filter((s) => Boolean(readSections[s.id])).length;
  const pct =
    sectionList.length > 0 ? Math.round((completedCount / sectionList.length) * 100) : 0;

  const prevDomain =
    domainMetaEntry.id > 1
      ? domainsMeta.find((d) => d.id === domainMetaEntry.id - 1)
      : null;
  const nextDomain =
    domainMetaEntry.id < 5
      ? domainsMeta.find((d) => d.id === domainMetaEntry.id + 1)
      : null;

  const currentZoom = ZOOM_STEPS[zoomIdx];

  return (
    <div className="mx-auto max-w-6xl min-w-0">
      {/* Header Banner */}
      <div className="mb-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/"
              className="text-xs font-medium text-[var(--muted)] hover:text-[var(--brand-strong)] dark:hover:text-[var(--brand)]"
            >
              หน้าหลัก
            </Link>
            <span className="text-xs text-[var(--muted)]">/</span>
            <DomainBadge domainId={domainMetaEntry.id} showWeight />
            {domainMetaEntry.estimatedMinutes > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--muted)]">
                <Clock className="h-3 w-3" />
                <span>~{domainMetaEntry.estimatedMinutes} นาที</span>
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={handleToggleAllQuickChecks}
              className="no-print inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1 text-xs font-semibold text-[var(--text)] transition hover:border-[var(--brand)]"
            >
              {quickChecksExpanded ? (
                <>
                  <ChevronsDownUp className="h-3.5 w-3.5" />
                  <span>พับ Quick Check</span>
                </>
              ) : (
                <>
                  <ChevronsUpDown className="h-3.5 w-3.5" />
                  <span>เปิด Quick Check ทั้งหมด</span>
                </>
              )}
            </button>
            <span className="font-mono font-bold text-[var(--brand-strong)] dark:text-[var(--brand)]">
              อ่านจบ {completedCount}/{sectionList.length} หัวข้อ ({pct}%)
            </span>
          </div>
        </div>

        <h1 className="mt-3 text-2xl sm:text-3xl font-extrabold text-[var(--text)]">
          Domain {domainMetaEntry.id}: {domainMetaEntry.title}
        </h1>
        <p className="mt-1.5 text-sm text-[var(--muted)]">{meta.summary}</p>
        <p className="mt-2 text-xs text-[var(--muted)]">
          💡 คลิกคำศัพท์ขีดเส้นใต้จุดไข่ปลาเพื่อดูคำอธิบายภาษาไทย · คลิกที่แผนภาพ/ภาพประกอบเพื่อขยายซูมได้
        </p>

        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{ width: `${pct}%`, backgroundColor: meta.barColor }}
          />
        </div>
      </div>

      {/* Sticky Mobile / Tablet Quick Section Pills */}
      <div className="no-print sticky top-14 z-30 -mx-4 mb-5 border-b border-[var(--border)] bg-[var(--bg)]/95 px-4 py-2.5 backdrop-blur-md sm:-mx-6 sm:px-6 xl:hidden">
        <div className="flex w-full max-w-full gap-2 overflow-x-auto pb-0.5">
          {domainMetaEntry.sections.map((sec) => {
            const isDone = Boolean(readSections[sec.id]);
            const isActive = activeSectionId === sec.id;
            return (
              <button
                key={sec.id}
                ref={(el) => {
                  mobilePillRefs.current[sec.id] = el;
                }}
                type="button"
                onClick={() => scrollToSection(sec.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  isActive
                    ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand-strong)] dark:text-[var(--brand)]'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]'
                }`}
              >
                {isDone && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />}
                <span>{sec.title}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Reader Grid: Main Sections + Sticky Scrollable TOC */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_270px]">
        <div ref={contentRef} className="min-w-0 space-y-6">
          {loadingDomain || !domain ? (
            <div className="space-y-6" role="status" aria-label="กำลังโหลดเนื้อหาโดเมน">
              {domainMetaEntry.sections.slice(0, 2).map((sec) => (
                <div
                  key={sec.id}
                  className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-xs"
                >
                  <div className="h-6 w-2/3 animate-pulse rounded bg-[var(--surface-2)]" />
                  <div className="mt-4 space-y-2.5">
                    <div className="h-4 w-full animate-pulse rounded bg-[var(--surface-2)]" />
                    <div className="h-4 w-5/6 animate-pulse rounded bg-[var(--surface-2)]" />
                    <div className="h-32 w-full animate-pulse rounded-xl bg-[var(--surface-2)]" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            domain.sections.map((sec) => {
              const isDone = Boolean(readSections[sec.id]);
              const blocks =
                sec.blocks && sec.blocks.length > 0
                  ? sec.blocks
                  : [{ type: 'html' as const, html: sec.html }];

              return (
                <article
                  key={sec.id}
                  id={sec.id}
                  data-domain={domain.id}
                  className="min-w-0 max-w-full scroll-mt-28 xl:scroll-mt-20 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-7 shadow-xs"
                >
                  {sec.estimatedMinutes ? (
                    <div className="mb-2 flex items-center justify-end">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-2)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--muted)]">
                        <Clock className="h-3 w-3" />
                        <span>เวลาอ่านโดยประมาณ ~{sec.estimatedMinutes} นาที</span>
                      </span>
                    </div>
                  ) : null}

                  <div className="mx-auto max-w-[740px] min-w-0">
                    {blocks.map((block, idx) =>
                      block.type === 'widget' ? (
                        <WidgetHost
                          key={`${sec.id}-widget-${block.widgetId}-${idx}`}
                          widgetId={block.widgetId}
                          config={block.config}
                          sectionId={sec.id}
                          fallbackHtml={block.fallbackHtml}
                        />
                      ) : (
                        <div
                          key={`${sec.id}-html-${idx}`}
                          className="academy-prose"
                          dangerouslySetInnerHTML={{ __html: block.html }}
                        />
                      ),
                    )}
                  </div>

                  {/* Section completion toggle */}
                  <div className="no-print mx-auto mt-6 flex max-w-[740px] flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/70 p-4">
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
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--brand-strong)] dark:text-[var(--brand)] hover:border-[var(--brand)]"
                    >
                      <ListChecks className="h-3.5 w-3.5" />
                      <span>ฝึกทำ Quiz โดเมน {domain.id}</span>
                    </Link>
                  </div>
                </article>
              );
            })
          )}

          {/* Domain Pager */}
          <div className="no-print flex flex-wrap items-center justify-between gap-3 pt-2">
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

        {/* Sticky Scrollable TOC Sidebar (Desktop xl+) */}
        <aside className="no-print hidden xl:block">
          <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
                สารบัญ Domain {domainMetaEntry.id}
              </h2>
              <span className="font-mono text-xs font-bold text-[var(--brand-strong)] dark:text-[var(--brand)]">
                {completedCount}/{sectionList.length}
              </span>
            </div>
            <nav aria-label="สารบัญหัวข้อย่อย" className="space-y-1">
              {domainMetaEntry.sections.map((sec) => {
                const isDone = Boolean(readSections[sec.id]);
                const isActive = activeSectionId === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => scrollToSection(sec.id)}
                    aria-current={isActive ? 'location' : undefined}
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
                    <span className="flex-1 leading-snug">{sec.title}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </aside>
      </div>

      {/* Inline Glossary Term Popover (Esc, scroll dismiss, viewport-flip, glossary link) */}
      {termPopover && (
        <div
          ref={popoverRef}
          role="dialog"
          aria-label={termPopover.item.term}
          onClick={(e) => e.stopPropagation()}
          style={{
            left: popoverCoords?.left ?? 16,
            top: popoverCoords?.top ?? 16,
            visibility: popoverCoords ? 'visible' : 'hidden',
          }}
          className="no-print fixed z-50 w-80 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-2xl"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="font-bold text-sm text-[var(--brand-strong)] dark:text-[var(--brand)]">
                {termPopover.item.term}
              </div>
              <div className="text-xs font-semibold text-[var(--muted)]">
                {termPopover.item.th}
              </div>
            </div>
            <button
              type="button"
              onClick={() => closeTermPopover(true)}
              className="rounded-lg p-1 text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
              aria-label="ปิดคำอธิบายศัพท์"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[var(--text)]">
            {termPopover.item.def}
          </p>
          <div className="mt-3 flex items-center justify-between border-t border-[var(--border)] pt-2">
            <span className="text-[10px] text-[var(--muted)]">กด Esc เพื่อปิด</span>
            <Link
              to={`/glossary?q=${encodeURIComponent(termPopover.item.term)}`}
              onClick={() => setTermPopover(null)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--brand-strong)] dark:text-[var(--brand)] hover:underline"
            >
              <span>เปิดดูใน Glossary เต็ม</span>
              <ExternalLink className="h-3 w-3" />
            </Link>
          </div>
        </div>
      )}

      {/* Accessible Lightbox Zoom Modal for SVG Diagrams & WebP Illustrations */}
      {lightbox && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-3 sm:p-6 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="ขยายดูแผนภาพหรือภาพประกอบ"
          onClick={closeLightbox}
        >
          <div
            className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Lightbox Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface-2)]/70 px-4 py-2.5">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setZoomIdx((i) => Math.max(0, i - 1))}
                  disabled={zoomIdx === 0}
                  aria-label="ย่อขนาด"
                  className="inline-flex items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] p-1.5 text-[var(--text)] hover:border-[var(--brand)] disabled:opacity-40"
                >
                  <ZoomOut className="h-4 w-4" />
                </button>
                <span className="min-w-12 text-center font-mono text-xs font-bold text-[var(--text)]">
                  {Math.round(currentZoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setZoomIdx((i) => Math.min(ZOOM_STEPS.length - 1, i + 1))
                  }
                  disabled={zoomIdx === ZOOM_STEPS.length - 1}
                  aria-label="ขยายขนาด"
                  className="inline-flex items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] p-1.5 text-[var(--text)] hover:border-[var(--brand)] disabled:opacity-40"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>
                {zoomIdx > 0 && (
                  <button
                    type="button"
                    onClick={() => setZoomIdx(0)}
                    aria-label="รีเซ็ตขนาดเป็น 100%"
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-xs font-medium text-[var(--muted)] hover:border-[var(--brand)] hover:text-[var(--text)]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>รีเซ็ต</span>
                  </button>
                )}
              </div>
              <button
                ref={lightboxCloseBtnRef}
                type="button"
                onClick={closeLightbox}
                aria-label="ปิดหน้าต่างขยายภาพ"
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-semibold text-[var(--text)] hover:border-[var(--brand)]"
              >
                <X className="h-4 w-4" />
                <span>ปิด (Esc)</span>
              </button>
            </div>

            {/* Scrollable Zoom Canvas */}
            <div className="flex-1 overflow-auto bg-[var(--diag-bg)] p-4 sm:p-6">
              <div
                className="mx-auto transition-all duration-200"
                style={{ width: `${currentZoom * 100}%`, maxWidth: currentZoom === 1 ? '920px' : 'none' }}
              >
                {lightbox.kind === 'svg' && lightbox.svgHtml ? (
                  <div
                    className="w-full [&>svg]:h-auto [&>svg]:w-full"
                    dangerouslySetInnerHTML={{ __html: lightbox.svgHtml }}
                  />
                ) : (
                  <img
                    src={lightbox.imgSrc}
                    alt={lightbox.imgAlt}
                    className="mx-auto h-auto w-full rounded-xl border border-[var(--border)]"
                  />
                )}
              </div>
            </div>

            {/* Caption */}
            {lightbox.captionHtml && (
              <div
                className="border-t border-[var(--border)] bg-[var(--surface)] px-5 py-3 text-center text-xs sm:text-sm leading-relaxed text-[var(--muted)] [&_strong]:text-[var(--text)]"
                dangerouslySetInnerHTML={{ __html: lightbox.captionHtml }}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
