import { Suspense, lazy, memo, useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { ArrowRight, ChevronDown, Pause, Play, Search } from 'lucide-react';
import { scrollToY } from '../components/AppShell';
import { gsap, ScrollTrigger, SplitText, useGSAP } from '../lib/gsap';
import { COARSE_POINTER, supportsWebGL, useNow, useReducedMotionPref } from '../lib/hooks';
import { PITCHES, getPitch } from '../lib/data';
import { OPEN_HOURS, formatHour, formatIQD, relativeDay } from '../lib/time';
import {
  bookingSlug,
  confirmedCount,
  isComplete,
  isUpcoming,
  sortByKickoff,
  unconfirmedPositions,
  useTopane,
} from '../lib/store';
import { PitchCard } from '../components/PitchCard';
import { PitchMap, PitchSheet, ViewSwitch } from '../components/PitchMap';
import { Chip, LinkButton } from '../components/ui';

// three.js is the heaviest part of the app, so it loads after the page is up.
const PitchScene = lazy(() => import('../three/PitchScene'));

const NEAREST = [...PITCHES].sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 4);
const LAST_KICKOFF = Math.max(...OPEN_HOURS);
const CHEAPEST = Math.min(...PITCHES.map((p) => p.pricePerHour));

/** The intro may hide the hero only once it is really running; if it has not started by then, it is skipped. */
const INTRO_START_LIMIT_MS = 1000;
/** Longest the intro may take; anything still mid-way (say, the tab went to the background) is finished. */
const INTRO_FINISH_BY_MS = 2500;

/** Set once the scene has drawn in this session: later visits show it at once instead of fading it in. */
let sceneShownBefore = false;

/** Height of the sheet's top that peeks above the tab bar on the first screen, and of the tab bar itself. */
const PEEK_PX = 72;
const TAB_BAR_PX = 64;

/** Drawn in CSS, shown while the scene loads and wherever WebGL is unavailable. */
function ScenePoster() {
  return (
    <div className="absolute inset-0 overflow-hidden bg-night [perspective:900px]">
      <div className="absolute left-1/2 top-[34%] w-[150%] max-w-[1400px] -translate-x-1/2 [transform:rotateX(58deg)] md:top-[28%] md:w-[95%]">
        <svg viewBox="0 0 360 220" className="w-full" aria-hidden="true">
          <rect width="360" height="220" fill="#1c7446" />
          {[0, 2, 4, 6, 8, 10].map((i) => (
            <rect key={i} x={i * 30} width="30" height="220" fill="#218251" />
          ))}
          <g fill="none" stroke="#f4f2ea" strokeWidth="1.6" strokeOpacity="0.9">
            <rect x="9" y="9" width="342" height="202" />
            <line x1="180" y1="9" x2="180" y2="211" />
            <circle cx="180" cy="110" r="30" />
            <path d="M9 50 a60 60 0 0 1 0 120" />
            <path d="M351 50 a60 60 0 0 0 0 120" />
          </g>
          <circle cx="180" cy="110" r="5" fill="#f7f5ef" />
        </svg>
      </div>
    </div>
  );
}

/**
 * The nearest pitches, as a list or on the map. The view is kept in the URL, so Back from a pitch restores it.
 * Memoised: Home re-renders while you scroll (the sheet docking, the scene being covered), and this section
 * has nothing to change then. Re-rendering it would make the switch's sliding pill measure the page mid-scroll.
 */
const NearYou = memo(function NearYou() {
  const [params, setParams] = useSearchParams();
  const view = params.get('view') === 'map' ? 'map' : 'list';
  const [openId, setOpenId] = useState<string | null>(null);
  const close = useCallback(() => setOpenId(null), []);

  const setView = (next: 'list' | 'map') => {
    const search = new URLSearchParams(params);
    if (next === 'map') search.set('view', 'map');
    else search.delete('view');
    setParams(search, { replace: true });
    setOpenId(null);
  };

  // The sheet below the scene grows or shrinks with the view, so the scroll triggers are measured again.
  useEffect(() => {
    ScrollTrigger.refresh();
  }, [view]);

  return (
    <section aria-labelledby="near-you" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <div>
          <p className="eyebrow">{PITCHES.length} nearby</p>
          <h2 id="near-you" className="display mt-2 text-[36px]">
            Pitches near you
          </h2>
        </div>
        <div className="flex w-full items-center justify-between gap-3 sm:w-auto">
          <ViewSwitch label="Show pitches near you as" value={view} panelId="near-you-panel" onChange={setView} className="w-48" />
          <Link to="/pitches" className="inline-flex min-h-11 items-center gap-1 text-[14px] font-semibold text-chalk hover:text-bib">
            See all <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>
      <div id="near-you-panel" role="tabpanel" aria-label={view === 'map' ? 'Map of pitches near you' : 'List of pitches near you'}>
        {view === 'map' ? (
          <>
            <PitchMap pitches={NEAREST} openId={openId} onOpen={setOpenId} />
            <p className="mx-auto mt-3 max-w-[520px] text-[13px] text-mute">
              Tap a pin for its next free times. Pins show the hourly price in thousands of IQD.
            </p>
          </>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {NEAREST.map((p) => (
              <li key={p.id}>
                <PitchCard pitch={p} />
              </li>
            ))}
          </ul>
        )}
      </div>
      <PitchSheet pitch={view === 'map' ? (NEAREST.find((p) => p.id === openId) ?? null) : null} onClose={close} />
    </section>
  );
});

function NextMatch() {
  const now = useNow();
  const bookings = useTopane((s) => s.bookings);
  const next = sortByKickoff(bookings).find((b) => isUpcoming(b, now));
  if (!next) return null;
  const pitch = getPitch(next.pitchId);
  if (!pitch) return null;
  const complete = isComplete(next);
  const needs = unconfirmedPositions(next);
  return (
    <section aria-labelledby="next-match" className="card flex flex-col gap-3 p-5 md:flex-row md:items-center md:gap-6">
      <div className="min-w-0 flex-1">
        <p className="eyebrow">Your next match</p>
        <h2 id="next-match" className="display mt-2 text-[30px]">
          {relativeDay(next.dateKey, now)}, {formatHour(next.hour)}
        </h2>
        <p className="mt-1 text-mute">{pitch.name}</p>
      </div>
      <div className="flex flex-col items-start gap-3 md:items-end">
        {complete ? (
          <Chip tone="turf">Lineup complete · 5/5</Chip>
        ) : (
          <Chip tone="amber">
            {confirmedCount(next)}/5 confirmed · need {needs.join(', ')}
          </Chip>
        )}
        {/* Secondary: on Home, Search is the one orange-filled action. */}
        <LinkButton to={`/lineup/${bookingSlug(next.id)}`} variant="secondary">
          {complete ? 'View lineup' : 'Fill your lineup'}
        </LinkButton>
      </div>
    </section>
  );
}

const STEPS = [
  {
    n: '01',
    title: 'Book a slot',
    body: 'Pick a pitch near you, choose an hour, and pay with FastPay. Booked times are struck out, so you only see what you can take.',
  },
  {
    n: '02',
    title: 'Fill your starting five',
    body: 'Your lineup opens in a 1-1-2-1 shape. Empty spots show which positions are missing; invite nearby players to fill them.',
  },
  {
    n: '03',
    title: 'Share the lineup',
    body: 'Once everyone accepts, the match gets a read-only page that friends and family can open to see who is playing.',
  },
] as const;

export function Home() {
  const navigate = useNavigate();
  const reduced = useReducedMotionPref();
  const [webgl] = useState(supportsWebGL);
  const [contextLost, setContextLost] = useState(false);
  const [ready, setReady] = useState(false);
  const [covered, setCovered] = useState(false);
  const [hidden, setHidden] = useState(() => document.visibilityState === 'hidden');
  const [userPaused, setUserPaused] = useState(false);
  const [query, setQuery] = useState('');
  const [fadeIn] = useState(() => !sceneShownBefore);
  /** True while the top of the sheet is docked above the tab bar, before the sheet itself scrolls up. */
  const [docked, setDocked] = useState(true);

  const root = useRef<HTMLDivElement>(null);
  /** The sheet's content, just below its docked top. */
  const sheet = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const paused = useRef(false);
  /** Set by the scene: asks it to draw a frame. The scene only renders when something changes. */
  const requestFrame = useRef<(() => void) | null>(null);

  useEffect(() => {
    paused.current = userPaused;
  }, [userPaused]);

  useEffect(() => {
    const onVisibility = () => setHidden(document.visibilityState === 'hidden');
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useGSAP(
    (_context, contextSafe) => {
      // Scroll position drives the camera; the scene reads this ref on each frame it draws,
      // and each scroll update asks it for one. The move ends (the goal) at the sheet's stop point:
      // the moment its docked top lets go of the tab bar and the sheet starts to rise over the scene.
      const sheetStop = () => `top bottom-=${window.matchMedia('(min-width: 768px)').matches ? 0 : TAB_BAR_PX}`;
      ScrollTrigger.create({
        trigger: root.current,
        start: 'top top',
        endTrigger: sheet.current,
        end: sheetStop,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          progress.current = self.progress;
          requestFrame.current?.();
        },
      });
      ScrollTrigger.create({
        trigger: sheet.current,
        start: sheetStop,
        end: 'max',
        invalidateOnRefresh: true,
        onToggle: (self) => setDocked(!self.isActive),
      });
      // Once the sheet (with its top) covers the scene, stop rendering it.
      ScrollTrigger.create({
        trigger: sheet.current,
        start: `top top+=${PEEK_PX}`,
        end: 'max',
        onToggle: (self) => setCovered(self.isActive),
      });

      if (reduced) return;
      // The hero is visible as rendered. The intro is an extra: it hides the text only at the moment it
      // starts animating it (the first frame the browser actually paints), and if no frame arrives within
      // a second (background tab, stalled page) it never starts, so nothing is ever left hidden.
      const intro: gsap.core.Animation[] = [];
      let started = false;
      const play = () => {
        started = true;
        SplitText.create('.hero-title', {
          type: 'lines,words',
          mask: 'lines',
          autoSplit: true,
          onSplit: (self) => {
            const words = gsap.from(self.words, { yPercent: 115, duration: 0.85, ease: 'power3.out', stagger: 0.06, delay: 0.1 });
            intro.push(words);
            return words;
          },
        });
        intro.push(gsap.from('.hero-rise', { y: 14, autoAlpha: 0, duration: 0.6, ease: 'power2.out', stagger: 0.08, delay: 0.45 }));
      };
      const frame = requestAnimationFrame(contextSafe ? contextSafe(play) : play);
      const giveUp = window.setTimeout(() => {
        if (!started) cancelAnimationFrame(frame);
      }, INTRO_START_LIMIT_MS);
      const finish = window.setTimeout(() => intro.forEach((animation) => animation.progress(1)), INTRO_FINISH_BY_MS);
      return () => {
        cancelAnimationFrame(frame);
        window.clearTimeout(giveUp);
        window.clearTimeout(finish);
      };
    },
    { scope: root, dependencies: [reduced], revertOnUpdate: true },
  );

  // Layout can shift once the scene and font have loaded.
  useEffect(() => {
    if (!ready) return;
    sceneShownBefore = true;
    ScrollTrigger.refresh();
  }, [ready]);

  const onSearch = (event: FormEvent) => {
    event.preventDefault();
    const q = query.trim().slice(0, 60);
    navigate(q ? `/pitches?q=${encodeURIComponent(q)}` : '/pitches');
  };

  /** Brings the whole sheet up under the top bar: smooth, or in one jump under reduced motion. */
  const openSheet = () => {
    const body = sheet.current;
    if (!body) return;
    const topBar = window.matchMedia('(min-width: 768px)').matches ? 64 : 56;
    const y = body.getBoundingClientRect().top + window.scrollY - PEEK_PX - topBar;
    scrollToY(Math.max(0, y), !reduced);
  };

  const showScene = webgl && !contextLost;
  // Paused, covered by the sheet, or in a background tab: the scene draws nothing at all.
  const running = showScene && !covered && !hidden && !userPaused;

  return (
    // overflow-x-clip: the text scrim reaches past the sides of the hero. Without clipping, mobile
    // browsers widen the layout viewport to fit it, and the fixed scene behind gets cropped.
    <div ref={root} className="relative overflow-x-clip">
      {/* The pitch sits behind everything; the content sheet scrolls over it. */}
      <div
        className="fixed inset-0 z-0"
        role="img"
        aria-label="A floodlit five-a-side pitch at night with stands along both sides. As you scroll, the camera drops to pitch level while the home side passes the ball from the keeper to the defender, across both midfielders and on to the forward, who scores in the far goal."
      >
        <ScenePoster />
        {showScene && (
          <div className={`absolute inset-0 ${fadeIn ? 'transition-opacity duration-700' : ''} ${ready ? 'opacity-100' : 'opacity-0'}`}>
            <Suspense fallback={null}>
              <PitchScene
                progress={progress}
                paused={paused}
                requestFrame={requestFrame}
                reduced={reduced}
                running={running}
                onFirstFrame={() => setReady(true)}
                onContextLost={() => setContextLost(true)}
              />
            </Suspense>
          </div>
        )}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%] bg-gradient-to-t from-night via-night/75 to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 left-0 hidden w-[55%] bg-gradient-to-r from-night/80 to-transparent md:block" />
      </div>

      {/* On phones the hero stops above the sheet's peeking top (top bar 56 + tab bar 64 + peek 72 = 12rem). */}
      <section className="relative z-10 mx-auto flex min-h-[calc(100svh-12rem)] max-w-[1120px] flex-col justify-end gap-6 px-4 pb-10 pt-24 md:min-h-[86svh] md:px-6 md:pb-16">
        {/* A soft dark pool behind the headline and search, so they stay crisp whatever the camera shows
            behind them. It reaches past the section so it fades out before its own edge, with no visible seam. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-[30vh] -left-[50vw] -right-[50vw] top-0 -z-10"
          style={{
            background:
              'radial-gradient(min(980px, 150vw) min(520px, 46vh) at calc(50vw + min(300px, 42vw)) calc(100% - 30vh - min(230px, 22vh)), rgb(9 17 30 / 0.82) 0%, rgb(9 17 30 / 0.55) 42%, rgb(9 17 30 / 0) 75%)',
          }}
        />
        <p className="eyebrow hero-rise flex items-center gap-2 text-chalk/80">
          <span className="inline-block size-1.5 rounded-full bg-turf" aria-hidden="true" />
          Open in Erbil from {formatHour(OPEN_HOURS[0])} to {formatHour(LAST_KICKOFF + 1)}
        </p>
        <h1 className="hero-title display max-w-[11ch] text-[64px] sm:text-[84px] md:text-[112px]">Find your next pitch</h1>
        <p className="hero-rise max-w-[44ch] text-[17px] text-chalk/85">
          Book a five-a-side slot in minutes, fill your starting five with players nearby, and share the lineup.
        </p>

        <form role="search" onSubmit={onSearch} className="hero-rise flex w-full max-w-[520px] gap-2">
          <label htmlFor="hero-search" className="sr-only">
            Search pitches or areas
          </label>
          <div className="relative flex-1">
            <Search size={18} className="pointer-events-none absolute z-10 left-4 top-1/2 -translate-y-1/2 text-mute" aria-hidden="true" />
            <input
              id="hero-search"
              type="search"
              value={query}
              maxLength={60}
              autoComplete="off"
              enterKeyHint="search"
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search pitches, venues..."
              className="h-12 w-full rounded-full border border-line-strong bg-panel/90 pl-11 pr-4 text-[15px] text-chalk backdrop-blur placeholder:text-mute focus:border-chalk focus:outline-none"
            />
          </div>
          <button type="submit" className="h-12 rounded-full bg-bib px-5 font-semibold text-bib-ink hover:bg-[#ff7d4d]">
            Search
          </button>
        </form>

        <div className="hero-rise flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-chalk/75">
          <span>
            <span className="numeral text-[15px] text-chalk">{PITCHES.length}</span> pitches
          </span>
          <span>
            from <span className="numeral text-[15px] text-chalk">{formatIQD(CHEAPEST)}</span>/hr
          </span>
          <span>5-a-side and 7-a-side</span>
        </div>

        {/* Only desktop has the idle drift, so only desktop needs a way to stop it. */}
        {showScene && !reduced && !COARSE_POINTER && (
          <button
            type="button"
            onClick={() => setUserPaused((v) => !v)}
            aria-pressed={userPaused}
            className="absolute right-4 top-20 inline-flex min-h-11 items-center gap-2 rounded-full border border-line-strong bg-night/70 px-3 text-[13px] text-chalk backdrop-blur hover:border-mute md:right-6 md:top-24"
          >
            {userPaused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
            {userPaused ? 'Resume camera' : 'Pause camera'}
          </button>
        )}
      </section>

      {/* Scroll room for the camera move. The caption sits where the ball lands. */}
      <section aria-hidden="true" className="relative z-10 mx-auto flex h-[70svh] max-w-[1120px] items-end px-4 pb-14 md:px-6">
        <p className="display max-w-[14ch] text-[40px] text-chalk/90 md:text-[64px]">
          Book it. Fill it. Play.
        </p>
      </section>

      {/* The sheet's top. It stays docked above the tab bar while the scene plays, so the first screen
          already shows there is more below; tapping it brings the sheet up. Once the sheet reaches it,
          it rides up as the sheet's rounded edge. */}
      <div className="sticky bottom-16 z-20 rounded-t-[28px] border-t border-line bg-night md:bottom-0" style={{ height: PEEK_PX }}>
        <div className="mx-auto flex h-full max-w-[1120px] flex-col px-4 md:px-6">
          <span aria-hidden="true" className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-line" />
          <button
            type="button"
            onClick={openSheet}
            tabIndex={docked ? 0 : -1}
            aria-hidden={!docked}
            className={`flex min-h-11 flex-1 items-center justify-between gap-3 text-left transition-opacity duration-150 ${
              docked ? 'opacity-100' : 'pointer-events-none opacity-0'
            }`}
          >
            <span className="flex items-baseline gap-2">
              <span className="eyebrow">{PITCHES.length} nearby ·</span>
              <span className="display text-[24px]">Pitches near you</span>
            </span>
            <ChevronDown size={22} className="shrink-0 text-mute" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div ref={sheet} className="relative z-10 bg-night">
        <div className="mx-auto flex max-w-[1120px] flex-col gap-12 px-4 pb-16 pt-0 md:px-6 md:pt-4">
          <NextMatch />

          <NearYou />

          <section aria-labelledby="how" className="flex flex-col gap-5">
            <h2 id="how" className="display text-[36px]">
              How Topane works
            </h2>
            <ol className="grid gap-8 md:grid-cols-3 md:gap-6">
              {STEPS.map((step) => (
                <li key={step.n} className="flex flex-col gap-3 border-t border-line pt-5">
                  <span className="numeral text-[40px] leading-none text-mute" aria-hidden="true">
                    {step.n}
                  </span>
                  <h3 className="text-[18px] font-semibold">{step.title}</h3>
                  <p className="max-w-[40ch] text-[15px] text-mute">{step.body}</p>
                </li>
              ))}
            </ol>
            <LinkButton to="/pitches" variant="secondary" className="self-start">
              Find a pitch
            </LinkButton>
          </section>

          <footer className="border-t border-line pt-6 text-[13px] text-mute">
            Topane demo. Venues, players and prices are sample data, and payments are simulated.
          </footer>
        </div>
      </div>
    </div>
  );
}
