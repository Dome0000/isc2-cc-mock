import { Printer } from 'lucide-react';
import { useEffect, useState } from 'react';
import { loadCheatsheet, type CheatsheetContent } from '../lib/data';

export function CheatSheetPage() {
  const [cheatsheet, setCheatsheet] = useState<CheatsheetContent | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadCheatsheet().then((data) => {
      if (!cancelled) setCheatsheet(data);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!cheatsheet) {
    return (
      <div className="mx-auto max-w-6xl space-y-4" role="status" aria-label="กำลังโหลด Cheat Sheet">
        <div className="h-28 w-full animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)]" />
        <div className="h-72 w-full animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)]" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl min-w-0 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-6 shadow-xs">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-[var(--brand-soft)] px-2.5 py-0.5 text-xs font-bold text-[var(--brand-strong)] dark:text-[var(--brand)]">
            สรุป 1–2 หน้า · พิมพ์ได้
          </div>
          <h1 className="mt-2 text-2xl font-extrabold text-[var(--text)]">
            {cheatsheet.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">{cheatsheet.lead}</p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="no-print inline-flex items-center gap-2 rounded-xl bg-[var(--brand)] px-4 py-2.5 text-sm font-bold text-[var(--on-brand)] shadow-xs hover:bg-[var(--brand-strong)]"
        >
          <Printer className="h-4 w-4" />
          <span>พิมพ์ / Save PDF (Ctrl+P)</span>
        </button>
      </div>

      <div className="cheatsheet-cols academy-prose">
        {cheatsheet.sections.map((sec) => (
          <section
            key={sec.id}
            id={sec.id}
            dangerouslySetInnerHTML={{ __html: sec.html }}
          />
        ))}
      </div>
    </div>
  );
}
