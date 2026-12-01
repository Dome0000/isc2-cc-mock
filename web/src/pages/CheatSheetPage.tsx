import { Printer } from 'lucide-react';
import { cheatsheetData } from '../lib/data';

export function CheatSheetPage() {
  return (
    <div className="mx-auto max-w-6xl min-w-0 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-6 shadow-xs">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-[var(--brand-soft)] px-2.5 py-0.5 text-xs font-bold text-[var(--brand)]">
            สรุป 1–2 หน้า · พิมพ์ได้
          </div>
          <h1 className="mt-2 text-2xl font-extrabold text-[var(--text)]">
            {cheatsheetData.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">{cheatsheetData.lead}</p>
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
        {cheatsheetData.sections.map((sec) => (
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
