import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router-dom'
import { StoreProvider } from './state/store'
import { ThemeProvider, ToastProvider } from './state/ui'
import { LanguageProvider, useI18n } from './i18n'
import Home from './pages/Home'
import MapPage from './pages/MapPage'
import PitchDetail from './pages/PitchDetail'
import Review from './pages/Review'
import Booked from './pages/Booked'
import Lineup from './pages/Lineup'
import FillSpot from './pages/FillSpot'
import Spectator from './pages/Spectator'
import Account from './pages/Account'
import NotFound from './pages/NotFound'
import { PhoneFrameSync } from './components/PhoneFrame'

/**
 * Four tabs: Home, Map, Lineup, Account.
 * Task 1, find and book: / or /map  ->  /pitch/:id  ->  /pitch/:id/review  ->  /booked
 * Task 2, lineup:        /lineup  ->  /lineup/fill/:spot  ->  /watch/:bookingId
 * Account holds Preferences (language, light or dark).
 */
export default function App() {
  return (
    <LanguageProvider>
      <ThemeProvider>
        <ToastProvider>
          <StoreProvider>
            <BrowserRouter>
              <PhoneFrameSync />
              <SkipLink />
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/map" element={<MapPage />} />
                <Route path="/pitch/:id" element={<PitchDetail />} />
                <Route path="/pitch/:id/review" element={<Review />} />
                <Route path="/booked" element={<Booked />} />
                <Route path="/lineup" element={<Lineup />} />
                <Route path="/lineup/fill/:spot" element={<FillSpot />} />
                <Route path="/watch/:id" element={<Spectator />} />
                <Route path="/account" element={<Account />} />
                {/* Old addresses from the first build keep working. */}
                <Route path="/match" element={<Navigate to="/lineup" replace />} />
                <Route path="/match/fill/:spot" element={<OldFill />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </BrowserRouter>
          </StoreProvider>
        </ToastProvider>
      </ThemeProvider>
    </LanguageProvider>
  )
}

function SkipLink() {
  const { t } = useI18n()
  return (
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:fixed focus:start-2 focus:top-2 focus:z-[2000] focus:rounded-md focus:bg-action focus:px-4 focus:py-3 focus:font-semibold focus:text-on-action"
    >
      {t('skip')}
    </a>
  )
}

function OldFill() {
  const { spot } = useParams()
  return <Navigate to={`/lineup/fill/${spot ?? ''}`} replace />
}
