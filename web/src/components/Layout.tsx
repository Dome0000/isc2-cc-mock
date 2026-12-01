import {
  BookOpen,
  BookText,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  ExternalLink,
  FileText,
  GraduationCap,
  Home,
  Layers,
  Menu,
  Moon,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { DOMAINS_META } from '../constants/domains';
import { useAppState } from '../context/AppStateContext';
import { domainsData, TOTAL_DOMAIN_SECTIONS } from '../lib/data';
import { SearchModal } from './SearchModal';

export function Layout({ children }: { children: React.ReactNode }) {
  const { theme, toggleTheme, readSections, openSearch } = useAppState();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.hash]);

  const completedCount = domainsData.reduce(
    (sum, d) => sum + d.sections.filter((s) => Boolean(readSections[s.id])).length,
    0,
  );
  const overallPercent =
    TOTAL_DOMAIN_SECTIONS > 0
      ? Math.round((completedCount / TOTAL_DOMAIN_SECTIONS) * 100)
      : 0;

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `group flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition ${
      isActive
        ? 'bg-[var(--brand-soft)] text-[var(--brand-strong)] dark:text-[var(--brand)] font-semibold'
        : 'text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'
    }`;

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col gap-5">
      {/* Overall reading progress */}
      {(!sidebarCollapsed || isMobile) && (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/70 p-3">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-semibold text-[var(--text)]">ความคืบหน้าการอ่าน</span>
            <span className="font-mono font-bold text-[var(--brand)]">
              {completedCount}/{TOTAL_DOMAIN_SECTIONS} ({overallPercent}%)
            </span>
          </div>
          <div
            className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-3)]"
            role="progressbar"
            aria-valuenow={overallPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="ความคืบหน้าการอ่านโดยรวม"
          >
            <div
              className="h-full rounded-full bg-[var(--brand)] transition-all duration-300"
              style={{ width: `${overallPercent}%` }}
            />
          </div>
        </div>
      )}

      {/* Main navigation */}
      <div className="space-y-1">
        {(!sidebarCollapsed || isMobile) && (
          <div className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
            ภาพรวม & สอบจำลอง
          </div>
        )}
        <NavLink to="/" end className={navLinkClass} title="หน้าหลัก Dashboard">
          <Home className="h-4 w-4 shrink-0" />
          {(!sidebarCollapsed || isMobile) && <span>หน้าหลัก Dashboard</span>}
        </NavLink>
        <NavLink to="/mock-exam" className={navLinkClass} title="Mock Exam Simulator">
          <ClipboardCheck className="h-4 w-4 shrink-0" />
          {(!sidebarCollapsed || isMobile) && (
            <span className="flex flex-1 items-center justify-between">
              <span>Mock Exam</span>
              <span className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                100Q
              </span>
            </span>
          )}
        </NavLink>
        <NavLink to="/quiz" className={navLinkClass} title="Quiz รายโดเมน">
          <Sparkles className="h-4 w-4 shrink-0" />
          {(!sidebarCollapsed || isMobile) && <span>Quiz ฝึกทำรายข้อ</span>}
        </NavLink>
      </div>

      {/* Domains D1 - D5 */}
      <div className="space-y-1">
        {(!sidebarCollapsed || isMobile) && (
          <div className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
            เนื้อหา 5 โดเมน (Outline 2026)
          </div>
        )}
        {DOMAINS_META.map((dm) => {
          const domainObj = domainsData.find((d) => d.id === dm.id);
          const total = domainObj?.sections.length ?? 0;
          const done =
            domainObj?.sections.filter((s) => Boolean(readSections[s.id])).length ?? 0;
          return (
            <NavLink
              key={dm.id}
              to={`/domain/${dm.id}`}
              className={navLinkClass}
              title={`Domain ${dm.id}: ${dm.shortName}`}
            >
              <span
                className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md font-mono text-[10px] font-bold text-white"
                style={{ backgroundColor: dm.barColor }}
              >
                {dm.code}
              </span>
              {(!sidebarCollapsed || isMobile) && (
                <span className="flex min-w-0 flex-1 items-center justify-between gap-2">
                  <span className="truncate">{dm.shortName}</span>
                  <span className="shrink-0 font-mono text-[11px] opacity-75">
                    {done}/{total}
                  </span>
                </span>
              )}
            </NavLink>
          );
        })}
      </div>

      {/* Study Tools */}
      <div className="space-y-1">
        {(!sidebarCollapsed || isMobile) && (
          <div className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
            เครื่องมือทบทวน
          </div>
        )}
        <NavLink to="/flashcards" className={navLinkClass} title="Flashcards">
          <Layers className="h-4 w-4 shrink-0" />
          {(!sidebarCollapsed || isMobile) && <span>Flashcards (208)</span>}
        </NavLink>
        <NavLink to="/glossary" className={navLinkClass} title="Glossary A-Z">
          <BookText className="h-4 w-4 shrink-0" />
          {(!sidebarCollapsed || isMobile) && <span>Glossary A–Z (156)</span>}
        </NavLink>
        <NavLink to="/cheatsheet" className={navLinkClass} title="Cheat Sheet">
          <FileText className="h-4 w-4 shrink-0" />
          {(!sidebarCollapsed || isMobile) && <span>Cheat Sheet (พิมพ์ได้)</span>}
        </NavLink>
        <NavLink to="/references" className={navLinkClass} title="แหล่งอ้างอิง">
          <ExternalLink className="h-4 w-4 shrink-0" />
          {(!sidebarCollapsed || isMobile) && <span>แหล่งอ้างอิงทางการ</span>}
        </NavLink>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--text)]">
      {/* Topbar */}
      <header className="no-print sticky top-0 z-40 h-14 border-b border-[var(--border)] bg-[var(--surface)]/85 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-[1440px] items-center gap-3 px-4">
          {/* Mobile drawer toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="เปิดเมนูนำทาง"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] hover:border-[var(--brand)] lg:hidden"
          >
            <Menu className="h-4 w-4" />
          </button>

          {/* Brand */}
          <Link to="/" className="flex items-center gap-2.5 text-decoration-none">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm">
              <ShieldCheck className="h-4.5 w-4.5" />
            </div>
            <div className="leading-tight">
              <div className="flex items-center gap-1.5 font-bold text-sm sm:text-base tracking-tight text-[var(--text)]">
                <span>ISC2 CC Academy</span>
                <span className="hidden sm:inline-flex items-center rounded-md bg-[var(--brand-soft)] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[var(--brand)]">
                  2026-09
                </span>
              </div>
            </div>
          </Link>

          {/* Quick desktop links */}
          <nav className="ml-4 hidden xl:flex items-center gap-1" aria-label="เมนูหลัก">
            <NavLink
              to="/domain/1"
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  isActive || location.pathname.startsWith('/domain/')
                    ? 'bg-[var(--brand-soft)] text-[var(--brand)]'
                    : 'text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'
                }`
              }
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>บทเรียน 5 โดเมน</span>
            </NavLink>
            <NavLink
              to="/mock-exam"
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  isActive
                    ? 'bg-[var(--brand-soft)] text-[var(--brand)]'
                    : 'text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'
                }`
              }
            >
              <GraduationCap className="h-3.5 w-3.5" />
              <span>Mock Exam</span>
            </NavLink>
            <NavLink
              to="/flashcards"
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  isActive
                    ? 'bg-[var(--brand-soft)] text-[var(--brand)]'
                    : 'text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'
                }`
              }
            >
              <Layers className="h-3.5 w-3.5" />
              <span>Flashcards</span>
            </NavLink>
          </nav>

          <div className="flex-1" />

          {/* Global search trigger */}
          <button
            type="button"
            onClick={openSearch}
            aria-label="ค้นหาทั่วเว็บ (Ctrl+K)"
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 text-xs sm:text-sm text-[var(--muted)] transition hover:border-[var(--brand)] hover:text-[var(--text)]"
          >
            <Search className="h-4 w-4 text-[var(--brand)]" />
            <span className="hidden sm:inline">ค้นหาเนื้อหา / ศัพท์...</span>
            <kbd className="hidden md:inline-flex items-center rounded border border-[var(--border)] bg-[var(--surface)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--muted)]">
              Ctrl+K
            </kbd>
          </button>

          {/* Theme toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-pressed={theme === 'dark'}
            aria-label={theme === 'dark' ? 'สลับเป็นโหมดสว่าง' : 'สลับเป็นโหมดมืด'}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1.5 text-xs sm:text-sm font-medium text-[var(--text)] transition hover:border-[var(--brand)]"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="h-4 w-4 text-amber-400" />
                <span className="hidden sm:inline">สว่าง</span>
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 text-slate-600" />
                <span className="hidden sm:inline">มืด</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Main container */}
      <div className="mx-auto flex w-full max-w-[1440px] flex-1">
        {/* Desktop Collapsible Sidebar */}
        <aside
          aria-label="แถบนำทางด้านข้าง"
          className={`no-print hidden lg:flex flex-col shrink-0 border-r border-[var(--border)] bg-[var(--surface)]/60 transition-all duration-200 ${
            sidebarCollapsed ? 'w-[70px]' : 'w-72'
          }`}
        >
          <div className="sticky top-14 flex h-[calc(100vh-3.5rem)] flex-col justify-between overflow-y-auto p-3">
            {renderSidebarContent(false)}
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              aria-label={sidebarCollapsed ? 'ขยายแถบเมนู' : 'ย่อแถบเมนู'}
              className="mt-4 flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] py-2 text-xs font-medium text-[var(--muted)] hover:border-[var(--brand)] hover:text-[var(--text)]"
            >
              {sidebarCollapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <>
                  <ChevronLeft className="h-4 w-4" />
                  <span>ย่อแถบเมนู</span>
                </>
              )}
            </button>
          </div>
        </aside>

        {/* Mobile Slide-Over Drawer */}
        {mobileMenuOpen && (
          <div className="no-print fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col overflow-y-auto border-r border-[var(--border)] bg-[var(--surface)] p-4 shadow-2xl">
              <div className="mb-4 flex items-center justify-between border-b border-[var(--border)] pb-3">
                <div className="flex items-center gap-2 font-bold text-[var(--text)]">
                  <ShieldCheck className="h-5 w-5 text-[var(--brand)]" />
                  <span>ISC2 CC Academy</span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="ปิดเมนู"
                  className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-[var(--surface-2)]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {renderSidebarContent(true)}
            </div>
          </div>
        )}

        {/* Main Content */}
        <div className="flex min-w-0 flex-1 flex-col overflow-x-clip">
          <main id="main" className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
            {children}
          </main>

          {/* Footer */}
          <footer className="no-print mt-12 border-t border-[var(--border)] bg-[var(--surface)]/50 px-4 py-5 text-center text-xs text-[var(--muted)]">
            <p className="mx-auto max-w-4xl leading-relaxed">
              <strong className="text-[var(--text)]">Disclaimer:</strong> เว็บไซต์นี้เป็นสื่อการเรียนรู้แบบไม่เป็นทางการ (Unofficial practice material) ไม่ใช่เอกสารหรือข้อสอบจริงของ ISC2 · ISC2 CC® เป็นเครื่องหมายการค้าของ International Information System Security Certification Consortium, Inc.
            </p>
            <p className="mt-1">
              อัปเดตข้อมูลทางการล่าสุด: 2026-11-20 · อ้างอิง CC Exam Outline Effective 2026-09-01 ·{' '}
              <Link to="/references" className="text-[var(--brand)] underline">
                แหล่งอ้างอิงทั้งหมด
              </Link>
            </p>
          </footer>
        </div>
      </div>

      <SearchModal />
    </div>
  );
}
