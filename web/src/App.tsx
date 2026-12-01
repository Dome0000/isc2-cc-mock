import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { AppStateProvider } from './context/AppStateContext';
import { CheatSheetPage } from './pages/CheatSheetPage';
import { DomainReaderPage } from './pages/DomainReaderPage';
import { FlashcardsPage } from './pages/FlashcardsPage';
import { GlossaryPage } from './pages/GlossaryPage';
import { HomePage } from './pages/HomePage';
import { MockExamPage } from './pages/MockExamPage';
import { QuizPage } from './pages/QuizPage';
import { ReferencesPage } from './pages/ReferencesPage';

export function App() {
  return (
    <HashRouter>
      <AppStateProvider>
        <Layout>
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
        </Layout>
      </AppStateProvider>
    </HashRouter>
  );
}

export default App;
