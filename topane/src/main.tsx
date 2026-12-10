import { Component, StrictMode, type ErrorInfo, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, MemoryRouter, Route, Routes } from 'react-router';
import '@fontsource/noto-sans/400.css';
import '@fontsource/noto-sans/600.css';
import '@fontsource/noto-sans-arabic/400.css';
import '@fontsource/noto-sans-arabic/600.css';
import './styles.css';
import { AppShell } from './components/AppShell';
import { useTopane } from './lib/store';
import { Home } from './pages/Home';
import { MapPage } from './pages/MapPage';
import { PitchDetail } from './pages/PitchDetail';
import { Review } from './pages/Review';
import { Confirmation } from './pages/Confirmation';
import { Lineup } from './pages/Lineup';
import { Invite } from './pages/Invite';
import { Spectator } from './pages/Spectator';
import { Matches } from './pages/Matches';
import { MyBookingDetail } from './pages/MyBookingDetail';
import { Players } from './pages/Players';
import { OwnerCalendar } from './pages/OwnerCalendar';
import { OwnerDay } from './pages/OwnerDay';
import { OwnerBookingDetail } from './pages/OwnerBookingDetail';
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
      <div className="fallback">
        <h1>Something went wrong</h1>
        <p>Reloading usually fixes it. If it keeps happening, clear the saved demo data.</p>
        <div className="row">
          <button type="button" className="btn primary" onClick={() => window.location.reload()}>
            Reload
          </button>
          <button
            type="button"
            className="btn"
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

// The fifteen wireframe screens, in task order, plus a not-found page.
const routes = (
  <Routes>
    <Route element={<AppShell />}>
      <Route index element={<Home />} />
      <Route path="map" element={<MapPage />} />
      <Route path="pitch/:pitchId" element={<PitchDetail />} />
      <Route path="book/:pitchId/:date/:hour" element={<Review />} />
      <Route path="confirmed/:slug" element={<Confirmation />} />
      <Route path="lineup/:slug" element={<Lineup />} />
      <Route path="invite/:slug" element={<Invite />} />
      <Route path="match/:slug" element={<Spectator />} />
      <Route path="bookings" element={<Matches />} />
      <Route path="bookings/:slug" element={<MyBookingDetail />} />
      <Route path="invites" element={<Players />} />
      <Route path="owner" element={<OwnerCalendar />} />
      <Route path="owner/day/:date" element={<OwnerDay />} />
      <Route path="owner/booking/:slug" element={<OwnerBookingDetail />} />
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
