import { Component, StrictMode, type ErrorInfo, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, MemoryRouter, Route, Routes } from 'react-router';
import './styles.css';
import { AppShell } from './components/AppShell';
import { useTopane } from './lib/store';
import { Home } from './pages/Home';
import { Pitches } from './pages/Pitches';
import { PitchDetail } from './pages/PitchDetail';
import { Review } from './pages/Review';
import { Confirmation } from './pages/Confirmation';
import { Lineup } from './pages/Lineup';
import { Invite } from './pages/Invite';
import { Spectator } from './pages/Spectator';
import { Matches } from './pages/Matches';
import { MapPage } from './pages/MapPage';
import { Players } from './pages/Players';
import { Account } from './pages/Account';
import { NotFound } from './pages/NotFound';

class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Topane crashed', error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="mx-auto flex min-h-dvh max-w-[480px] flex-col justify-center gap-4 px-6">
        <h1 className="display text-[40px]">Something went wrong</h1>
        <p className="text-mute">The demo hit an error. Reloading usually fixes it. If it keeps happening, clear the demo data.</p>
        <div className="flex gap-2">
          <button type="button" className="min-h-12 rounded-full bg-bib px-5 font-semibold text-bib-ink" onClick={() => window.location.reload()}>
            Reload
          </button>
          <button
            type="button"
            className="min-h-12 rounded-full border border-line px-5 font-semibold"
            onClick={() => {
              useTopane.getState().reset();
              window.location.reload();
            }}
          >
            Clear demo data
          </button>
        </div>
      </div>
    );
  }
}

const routes = (
  <Routes>
    <Route element={<AppShell />}>
      <Route index element={<Home />} />
      <Route path="pitches" element={<Pitches />} />
      <Route path="pitch/:pitchId" element={<PitchDetail />} />
      <Route path="book/:pitchId/:date/:hour" element={<Review />} />
      <Route path="booking/:slug" element={<Confirmation />} />
      <Route path="lineup/:slug" element={<Lineup />} />
      <Route path="invite/:slug" element={<Invite />} />
      <Route path="match/:slug" element={<Spectator />} />
      <Route path="matches" element={<Matches />} />
      <Route path="map" element={<MapPage />} />
      <Route path="players" element={<Players />} />
      <Route path="account" element={<Account />} />
      <Route path="*" element={<NotFound />} />
    </Route>
  </Routes>
);

// The single-file build runs inside a sandboxed viewer that does not sync deep
// hash paths, so it keeps navigation in memory. A normal deploy uses the hash
// so links can be bookmarked on any static host without server rewrites.
const Router = import.meta.env.MODE === 'single' ? MemoryRouter : HashRouter;

const container = document.getElementById('root');
if (container) {
  createRoot(container).render(
    <StrictMode>
      <ErrorBoundary>
        <Router>{routes}</Router>
      </ErrorBoundary>
    </StrictMode>,
  );
}
