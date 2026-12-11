import { lazy, Suspense } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { AppStateProvider } from './context/AppStateContext';

const HomePage = lazy(() =>
  import('./pages/HomePage').then((m) => ({ default: m.HomePage })),
);
const DomainReaderPage = lazy(() =>
  import('./pages/DomainReaderPage').then((m) => ({ default: m.DomainReaderPage })),
);
const MockExamPage = lazy(() =>
  import('./pages/MockExamPage').then((m) => ({ default: m.MockExamPage })),
);
const QuizPage = lazy(() =>
  import('./pages/QuizPage').then((m) => ({ default: m.QuizPage })),
);
const FlashcardsPage = lazy(() =>
  import('./pages/FlashcardsPage').then((m) => ({ default: m.FlashcardsPage })),
);
const GlossaryPage = lazy(() =>
  import('./pages/GlossaryPage').then((m) => ({ default: m.GlossaryPage })),
);
const CheatSheetPage = lazy(() =>
  import('./pages/CheatSheetPage').then((m) => ({ default: m.CheatSheetPage })),
);
const ReferencesPage = lazy(() =>
  import('./pages/ReferencesPage').then((m) => ({ default: m.ReferencesPage })),
);

function RouteLoadingFallback() {
  return (
    <div
      className="mx-auto max-w-5xl space-y-4 py-8"
      role="status"
      aria-label="กำลังโหลดหน้า..."
    >
      <div className="h-24 w-full animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)]" />
      <div className="h-64 w-full animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)]" />
    </div>
  );
}

export function App() {
  return (
    <HashRouter>
      <AppStateProvider>
        <Layout>
          <Suspense fallback={<RouteLoadingFallback />}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/domain/:id" element={<DomainReaderPage />} />
              <Route path="/mock-exam" element={<MockExamPage />} />
              <Route path="/quiz" element={<QuizPage />} />
              <Route path="/flashcards" element={<FlashcardsPage />} />
              <Route path="/glossary" element={<GlossaryPage />} />
              <Route path="/cheatsheet" element={<CheatSheetPage />} />
              <Route path="/references" element={<ReferencesPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </Layout>
      </AppStateProvider>
    </HashRouter>
  );
}

export default App;
