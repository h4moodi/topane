import { useCallback, useEffect, useRef, type MouseEvent } from 'react';
import { Link, NavLink, useLocation, useOutlet } from 'react-router';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import Lenis from 'lenis';
import { create } from 'zustand';
import { CalendarDays, CircleUser, House, MapPin, Users, type LucideIcon } from 'lucide-react';
import { gsap, ScrollTrigger } from '../lib/gsap';
import { useReducedMotionPref } from '../lib/hooks';
import { getPlayer } from '../lib/data';
import { useTopane } from '../lib/store';
import { hashString } from '../lib/time';

// --- Short status messages (also read out by screen readers) ------------------

interface Toast {
  id: number;
  text: string;
}

let toastSeq = 0;

const useToasts = create<{ toasts: Toast[]; push: (text: string) => void; drop: (id: number) => void }>((set) => ({
  toasts: [],
  push: (text) => set((s) => ({ toasts: [...s.toasts.slice(-1), { id: (toastSeq += 1), text }] })),
  drop: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

export function announce(text: string): void {
  useToasts.getState().push(text);
}

/** Each message removes itself, so a burst of messages never sticks around. */
function ToastItem({ toast }: { toast: Toast }) {
  const drop = useToasts((s) => s.drop);
  useEffect(() => {
    const id = window.setTimeout(() => drop(toast.id), 2600);
    return () => window.clearTimeout(id);
  }, [toast.id, drop]);
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="rounded-full border border-turf/40 bg-panel px-4 py-2 text-[14px] font-medium shadow-lg shadow-black/40"
    >
      {toast.text}
    </motion.div>
  );
}

function Toasts() {
  const toasts = useToasts((s) => s.toasts);
  // On phones, just below the 56 px top bar (plus any safe-area inset), so a message never
  // covers the wordmark or the location. On desktop, below the 64 px nav.
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-[calc(3.5rem+env(safe-area-inset-top)+0.5rem)] z-50 flex flex-col items-center gap-2 px-4 md:top-20"
    >
      <AnimatePresence>
        {toasts.map((t) => (
          <ToastItem key={t.id} toast={t} />
        ))}
      </AnimatePresence>
    </div>
  );
}

// --- Smooth scrolling ---------------------------------------------------------

let lenis: Lenis | null = null;

export function scrollToTop(): void {
  lenis?.scrollTo(0, { immediate: true, force: true });
  window.scrollTo(0, 0);
}

/** Scrolls to a page position: smoothly (through Lenis where it runs), or in one jump when `smooth` is false. */
export function scrollToY(y: number, smooth: boolean): void {
  if (lenis) {
    lenis.scrollTo(y, { immediate: !smooth });
    return;
  }
  window.scrollTo({ top: y, behavior: smooth ? 'smooth' : 'auto' });
}

/** Inertial wheel scrolling on desktop only. Touch devices keep native scrolling. */
function useSmoothScroll(enabled: boolean): void {
  useEffect(() => {
    if (!enabled || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const instance = new Lenis({ autoRaf: false });
    lenis = instance;
    instance.on('scroll', ScrollTrigger.update);
    const tick = (time: number) => instance.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      gsap.ticker.lagSmoothing(500, 33);
      instance.destroy();
      lenis = null;
    };
  }, [enabled]);
}

// --- Demo behaviour: invited players reply after a few seconds ----------------

function useInviteSimulator(): void {
  const bookings = useTopane((s) => s.bookings);
  const acceptInvite = useTopane((s) => s.acceptInvite);
  useEffect(() => {
    const timers: number[] = [];
    for (const booking of bookings) {
      for (const slot of booking.lineup) {
        const playerId = slot.playerId;
        if (slot.status !== 'invited' || !playerId) continue;
        const replyAfter = 2600 + (hashString(playerId) % 2200);
        const wait = Math.max(0, (slot.invitedAt ?? 0) + replyAfter - Date.now());
        timers.push(
          window.setTimeout(() => {
            acceptInvite(booking.id, playerId);
            const player = getPlayer(playerId);
            if (player) announce(`${player.name} accepted your invite`);
          }, wait),
        );
      }
    }
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [bookings, acceptInvite]);
}

// --- Navigation ---------------------------------------------------------------

type TabId = 'home' | 'matches' | 'map' | 'players' | 'account';

const TABS: ReadonlyArray<{ id: TabId; to: string; label: string; icon: LucideIcon }> = [
  { id: 'home', to: '/', label: 'Home', icon: House },
  { id: 'matches', to: '/matches', label: 'Matches', icon: CalendarDays },
  { id: 'map', to: '/map', label: 'Map', icon: MapPin },
  { id: 'players', to: '/players', label: 'Players', icon: Users },
  { id: 'account', to: '/account', label: 'Account', icon: CircleUser },
];

/** Screens that belong to one tab whatever way they were reached. */
function fixedTab(first: string): TabId {
  if (['matches', 'lineup', 'invite', 'match'].includes(first)) return 'matches';
  if (first === 'map') return 'map';
  if (first === 'players') return 'players';
  if (first === 'account') return 'account';
  return 'home';
}

/** The booking flow can start from Home, Map or Matches, so it is shown under the tab it started from. */
const BOOKING_FLOW = new Set(['pitches', 'pitch', 'book', 'booking']);
const ORIGINS_KEY = 'topane-tab-origin-v1';
const TAB_IDS: readonly string[] = ['home', 'matches', 'map', 'players', 'account'];

/**
 * The starting tab of each booking-flow screen, by history entry, so Back and a refresh
 * show the same tab again. Kept for this browser tab only.
 */
const origins: Record<string, TabId> = (() => {
  try {
    const raw: unknown = JSON.parse(globalThis.sessionStorage?.getItem(ORIGINS_KEY) ?? '{}');
    if (typeof raw !== 'object' || raw === null) return {};
    return Object.fromEntries(Object.entries(raw).filter((e): e is [string, TabId] => TAB_IDS.includes(String(e[1]))));
  } catch {
    return {};
  }
})();
/** The tab shown on the previous screen. A flow opened by a deep link falls back to Home. */
let lastTab: TabId = 'home';

function useActiveTab(pathname: string, key: string): TabId {
  const first = pathname.split('/')[1] ?? '';
  const inFlow = BOOKING_FLOW.has(first);
  const active = inFlow ? (origins[key] ?? lastTab) : fixedTab(first);
  useEffect(() => {
    lastTab = active;
    // The first entry of a tab has no key of its own ("default"), so it is not remembered.
    if (!inFlow || key === 'default' || origins[key] === active) return;
    origins[key] = active;
    try {
      const recent = Object.entries(origins).slice(-100);
      globalThis.sessionStorage?.setItem(ORIGINS_KEY, JSON.stringify(Object.fromEntries(recent)));
    } catch {
      /* the highlight still works until a refresh */
    }
  }, [active, inFlow, key]);
  return active;
}

function TabBar({ active }: { active: TabId }) {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-night/95 backdrop-blur md:hidden"
    >
      <ul className="mx-auto grid h-16 max-w-[560px] grid-cols-5">
        {TABS.map(({ id, to, label, icon: Icon }) => {
          const current = id === active;
          // A plain Link: NavLink would set aria-current from the URL alone, so screen readers
          // heard no current tab on flow screens. Here it follows the highlighted tab.
          return (
            <li key={id} className="relative">
              <Link
                to={to}
                aria-current={current ? 'page' : undefined}
                className={`flex h-full flex-col items-center justify-center gap-1 text-[11px] font-medium ${
                  current ? 'text-chalk' : 'text-mute'
                }`}
              >
                {current && (
                  <motion.span
                    layoutId="tab-marker"
                    className="absolute top-0 h-[3px] w-8 rounded-b-full bg-bib"
                    transition={{ type: 'spring', stiffness: 500, damping: 38 }}
                  />
                )}
                <Icon size={21} strokeWidth={current ? 2.4 : 1.9} aria-hidden="true" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`display text-[26px] tracking-tight ${className}`}>
      Topane<span className="text-bib">.</span>
    </span>
  );
}

function DesktopNav({ active }: { active: TabId }) {
  return (
    <header className="fixed inset-x-0 top-0 z-40 hidden h-16 border-b border-line bg-night/90 backdrop-blur md:block">
      <div className="mx-auto flex h-full max-w-[1120px] items-center gap-8 px-6">
        <NavLink to="/" aria-label="Topane home" className="inline-flex min-h-11 items-center">
          <Wordmark />
        </NavLink>
        <nav aria-label="Main" className="flex gap-1">
          {TABS.map(({ id, to, label }) => (
            <Link
              key={id}
              to={to}
              aria-current={id === active ? 'page' : undefined}
              className={`inline-flex min-h-11 items-center rounded-full px-4 text-[14px] font-medium ${
                id === active ? 'bg-panel-2 text-chalk' : 'text-mute hover:text-chalk'
              }`}
            >
              {label}
            </Link>
          ))}
        </nav>
        <span className="ml-auto flex items-center gap-1.5 text-[13px] text-mute">
          <MapPin size={14} aria-hidden="true" /> Erbil, Iraq
        </span>
      </div>
    </header>
  );
}

// --- Shell --------------------------------------------------------------------

const MAIN_ID = 'main-content';

/** Phones have no side nav, so the brand and location sit in a slim top bar. */
function MobileTopBar() {
  return (
    <header className="fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between border-b border-line bg-night/90 px-4 backdrop-blur md:hidden">
      <NavLink to="/" aria-label="Topane home" className="inline-flex min-h-11 items-center">
        <Wordmark />
      </NavLink>
      <span className="flex items-center gap-1.5 text-[13px] text-mute">
        <MapPin size={14} aria-hidden="true" /> Erbil, Iraq
      </span>
    </header>
  );
}

export function AppShell() {
  const location = useLocation();
  const outlet = useOutlet();
  const reduced = useReducedMotionPref();
  const mounted = useRef(false);

  useSmoothScroll(!reduced);
  useInviteSimulator();

  useEffect(() => {
    mounted.current = true;
  }, []);

  useEffect(() => {
    document.documentElement.dataset.motion = reduced ? 'reduced' : 'full';
  }, [reduced]);

  // Each screen is a freshly mounted <main>. When one mounts after a navigation,
  // move keyboard and screen-reader focus into it.
  const focusOnMount = useCallback((el: HTMLElement | null) => {
    if (el && mounted.current) el.focus({ preventScroll: true });
  }, []);

  const active = useActiveTab(location.pathname, location.key);

  // Skips the top bar and navigation. A plain #anchor would be read as a route by the
  // hash router, so the link moves focus itself.
  const skipToContent = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    document.getElementById(MAIN_ID)?.focus();
  };

  return (
    <MotionConfig reducedMotion={reduced ? 'always' : 'never'}>
      <a
        href={`#${MAIN_ID}`}
        onClick={skipToContent}
        className="fixed left-3 top-[calc(env(safe-area-inset-top)+0.375rem)] z-[60] inline-flex min-h-11 -translate-y-[200%] items-center rounded-full bg-chalk px-4 font-semibold text-night shadow-lg shadow-black/40 focus:translate-y-0"
      >
        Skip to content
      </a>
      <DesktopNav active={active} />
      <MobileTopBar />
      <AnimatePresence mode="wait" initial={false} onExitComplete={scrollToTop}>
        <motion.main
          key={location.pathname}
          id={MAIN_ID}
          ref={focusOnMount}
          tabIndex={-1}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
          className="min-h-dvh pb-16 pt-14 outline-none md:pb-0 md:pt-16"
        >
          {outlet}
        </motion.main>
      </AnimatePresence>
      <TabBar active={active} />
      <Toasts />
    </MotionConfig>
  );
}
