import { Search, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { DomainBadge } from '../components/DomainBadge';
import { DOMAINS_META } from '../constants/domains';
import { loadGlossary, type GlossaryItem } from '../lib/data';

export function GlossaryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [glossary, setGlossary] = useState<GlossaryItem[] | null>(null);
  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [letter, setLetter] = useState('ALL');
  const [domainFilter, setDomainFilter] = useState(0);

  useEffect(() => {
    let cancelled = false;
    loadGlossary().then((items) => {
      if (!cancelled) setGlossary(items);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const qParam = searchParams.get('q');
    if (qParam !== null) {
      setQuery(qParam);
    }
  }, [searchParams]);

  const letters = useMemo(() => {
    const set = new Set<string>();
    for (const g of glossary ?? []) {
      if (g.letter) set.add(g.letter.toUpperCase());
    }
    return ['ALL', ...Array.from(set).sort()];
  }, [glossary]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (glossary ?? []).filter((g) => {
      if (domainFilter > 0 && g.domain !== domainFilter) return false;
      if (letter !== 'ALL' && g.letter.toUpperCase() !== letter) return false;
      if (q) {
        return (
          g.term.toLowerCase().includes(q) ||
          g.th.toLowerCase().includes(q) ||
          g.def.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [glossary, query, letter, domainFilter]);

  const handleQueryChange = (val: string) => {
    setQuery(val);
    if (val.trim()) {
      setSearchParams({ q: val });
    } else {
      setSearchParams({});
    }
  };

  if (!glossary) {
    return (
      <div className="mx-auto max-w-5xl space-y-4" role="status" aria-label="กำลังโหลดคำศัพท์">
        <div className="h-32 w-full animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)]" />
        <div className="h-64 w-full animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)]" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl min-w-0 space-y-6">
      <div className="min-w-0 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-2xl font-extrabold text-[var(--text)]">
              Glossary A–Z ({glossary.length} คำศัพท์)
            </h1>
            <p className="mt-1 text-sm text-[var(--muted)]">
              พจนานุกรมคำศัพท์ Cybersecurity สำหรับเตรียมสอบ ISC2 CC พร้อมคำแปลและคำอธิบายภาษาไทย
            </p>
          </div>
          <span className="font-mono text-xs font-semibold text-[var(--brand-strong)] dark:text-[var(--brand)]">
            แสดง {filtered.length} / {glossary.length} คำ
          </span>
        </div>

        {/* Search + Domain Filter */}
        <div className="flex flex-wrap gap-3">
          <div className="relative min-w-0 flex-1 basis-60">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => handleQueryChange(e.target.value)}
              placeholder="ค้นหาคำศัพท์ภาษาอังกฤษ หรือภาษาไทย..."
              aria-label="ค้นหาคำศัพท์"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] py-2 pl-9 pr-9 text-sm text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--brand)] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => handleQueryChange('')}
                aria-label="ล้างคำค้นหา"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-[var(--muted)] hover:text-[var(--text)]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <select
            aria-label="กรองตามโดเมน"
            value={domainFilter}
            onChange={(e) => setDomainFilter(Number(e.target.value))}
            className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-xs font-semibold text-[var(--text)]"
          >
            <option value={0}>ทุกโดเมน</option>
            {DOMAINS_META.map((d) => (
              <option key={d.id} value={d.id}>
                D{d.id}: {d.shortName}
              </option>
            ))}
          </select>
        </div>

        {/* A-Z Letter pills */}
        <div className="flex flex-wrap gap-1">
          {letters.map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLetter(l)}
              className={`min-w-[2rem] rounded-lg px-2 py-1 font-mono text-xs font-bold transition ${
                letter === l
                  ? 'bg-[var(--brand)] text-[var(--on-brand)]'
                  : 'bg-[var(--surface-2)] text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      {/* Terms Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center text-sm text-[var(--muted)]">
          ไม่พบคำศัพท์ที่ตรงกับการค้นหา
        </div>
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2">
          {filtered.map((item) => (
            <div
              key={`${item.term}-${item.domain}`}
              className="min-w-0 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs transition hover:border-[var(--brand)]/60"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="break-words text-base font-bold text-[var(--text)]">{item.term}</h2>
                  <div className="break-words text-xs font-semibold text-[var(--brand)]">{item.th}</div>
                </div>
                <DomainBadge domainId={item.domain} className="shrink-0" />
              </div>
              <p className="mt-2 break-words text-sm leading-relaxed text-[var(--muted)]">{item.def}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
