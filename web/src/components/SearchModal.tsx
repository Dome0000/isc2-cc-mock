import { BookOpen, BookText, Layers, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppState } from '../context/AppStateContext';
import { loadSearchIndex, type SearchIndexItem } from '../lib/data';
import { DomainBadge } from './DomainBadge';

type FilterKind = 'all' | 'domain' | 'glossary' | 'flashcard';

export function SearchModal() {
  const { isSearchOpen, closeSearch } = useAppState();
  const [query, setQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<FilterKind>('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const [searchIndex, setSearchIndex] = useState<SearchIndexItem[] | null>(null);
  const [loadingIndex, setLoadingIndex] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!isSearchOpen) return;
    setQuery('');
    setActiveIndex(0);
    if (!searchIndex) {
      let cancelled = false;
      setLoadingIndex(true);
      loadSearchIndex()
        .then((items) => {
          if (!cancelled) setSearchIndex(items);
        })
        .finally(() => {
          if (!cancelled) setLoadingIndex(false);
        });
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 20);
      return () => {
        cancelled = true;
        window.clearTimeout(timer);
      };
    }
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 20);
    return () => window.clearTimeout(timer);
  }, [isSearchOpen, searchIndex]);

  const results = useMemo(() => {
    if (!searchIndex) return [];
    const q = query.trim().toLowerCase();
    const pool =
      kindFilter === 'all'
        ? searchIndex
        : searchIndex.filter((item) => item.kind === kindFilter);

    if (!q) {
      return pool.slice(0, 12);
    }

    const scored: { item: SearchIndexItem; score: number }[] = [];
    for (const item of pool) {
      const titleLow = item.title.toLowerCase();
      const subLow = item.subtitle.toLowerCase();
      const textLow = item.text.toLowerCase();

      let score = 0;
      if (titleLow === q) score += 100;
      else if (titleLow.startsWith(q)) score += 60;
      else if (titleLow.includes(q)) score += 40;
      if (subLow.includes(q)) score += 20;
      if (textLow.includes(q)) score += 10;

      if (score > 0) {
        scored.push({ item, score });
      }
    }

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 24).map((s) => s.item);
  }, [searchIndex, query, kindFilter]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, kindFilter]);

  if (!isSearchOpen) return null;

  const handleSelect = (item: SearchIndexItem) => {
    closeSearch();
    navigate(item.route);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      closeSearch();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (results.length === 0 ? 0 : (prev + 1) % results.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        results.length === 0 ? 0 : (prev - 1 + results.length) % results.length,
      );
    } else if (e.key === 'Enter' && results[activeIndex]) {
      e.preventDefault();
      handleSelect(results[activeIndex]);
    }
  };

  const getKindIcon = (kind: SearchIndexItem['kind']) => {
    switch (kind) {
      case 'domain':
        return <BookOpen className="h-4 w-4 text-emerald-500" />;
      case 'glossary':
        return <BookText className="h-4 w-4 text-blue-500" />;
      case 'flashcard':
        return <Layers className="h-4 w-4 text-violet-500" />;
    }
  };

  const getKindLabel = (kind: SearchIndexItem['kind']) => {
    switch (kind) {
      case 'domain':
        return 'เนื้อหาโดเมน';
      case 'glossary':
        return 'คำศัพท์';
      case 'flashcard':
        return 'Flashcard';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/60 px-4 pt-[10vh] backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="ค้นหาทั่วเว็บ"
      onClick={closeSearch}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Search Input */}
        <div className="flex items-center gap-3 border-b border-[var(--border)] px-4 py-3">
          <Search className="h-5 w-5 shrink-0 text-[var(--muted)]" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ค้นหาเนื้อหาโดเมน คำศัพท์ (Glossary) หรือ Flashcards..."
            aria-label="ค้นหาทั่วเว็บ"
            className="w-full bg-transparent text-sm sm:text-base text-[var(--text)] placeholder:text-[var(--muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={closeSearch}
            aria-label="ปิดหน้าต่างค้นหา"
            className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Filter tabs */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-[var(--border)] bg-[var(--surface-2)]/60 px-4 py-2">
          {(
            [
              { id: 'all', label: 'ทั้งหมด' },
              { id: 'domain', label: 'โดเมน' },
              { id: 'glossary', label: 'Glossary' },
              { id: 'flashcard', label: 'Flashcards' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setKindFilter(tab.id)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                kindFilter === tab.id
                  ? 'bg-[var(--brand)] text-[var(--on-brand)]'
                  : 'text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--text)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
          <span className="ml-auto font-mono text-[11px] text-[var(--muted)]">
            ↑↓ เลือก · Enter เปิด · Esc ปิด
          </span>
        </div>

        {/* Results */}
        <div className="max-h-[55vh] overflow-y-auto divide-y divide-[var(--border)]" role="listbox">
          {loadingIndex && !searchIndex ? (
            <div className="px-6 py-10 text-center text-sm text-[var(--muted)]">
              กำลังโหลดดัชนีค้นหา...
            </div>
          ) : results.length === 0 ? (
            <div className="px-6 py-10 text-center text-sm text-[var(--muted)]">
              ไม่พบผลลัพธ์สำหรับ “{query}” — ลองค้นด้วยคำภาษาอังกฤษ เช่น CIA, RBAC, SIEM, RTO
            </div>
          ) : (
            results.map((item, idx) => {
              const isActive = idx === activeIndex;
              const snippet =
                item.text.length > 130 ? `${item.text.slice(0, 130).trim()}…` : item.text;
              return (
                <button
                  key={`${item.kind}-${item.id}`}
                  type="button"
                  role="option"
                  aria-selected={isActive}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => handleSelect(item)}
                  className={`flex w-full items-start gap-3 px-4 py-3 text-left transition ${
                    isActive ? 'bg-[var(--brand-soft)]' : 'hover:bg-[var(--surface-2)]/70'
                  }`}
                >
                  <span className="mt-1 shrink-0">{getKindIcon(item.kind)}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-[var(--text)]">
                        {item.title}
                      </span>
                      <span className="rounded bg-[var(--surface-2)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--muted)]">
                        {getKindLabel(item.kind)}
                      </span>
                      {item.domain_id > 0 && <DomainBadge domainId={item.domain_id} />}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-[var(--muted)]">
                      {item.subtitle ? `${item.subtitle} — ` : ''}
                      {snippet}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
