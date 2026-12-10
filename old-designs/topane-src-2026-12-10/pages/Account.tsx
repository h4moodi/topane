import { useRef, useState, type KeyboardEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ME, POSITION_LABEL, REGULARS } from '../lib/data';
import { useNow } from '../lib/hooks';
import { isUpcoming, useTopane } from '../lib/store';
import { announce } from '../components/AppShell';
import { Avatar, Button, Page, PageHeader, Rating } from '../components/ui';

const ALREADY_IN = new Set([ME.id, ...REGULARS.map((p) => p.id)]);

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="card flex flex-col p-4">
      <span className="numeral text-[34px] leading-none">{value}</span>
      <span className="mt-1 text-[13px] text-mute">{label}</span>
    </div>
  );
}

export function Account() {
  const now = useNow();
  const bookings = useTopane((s) => s.bookings);
  const motionSetting = useTopane((s) => s.motion);
  const setMotion = useTopane((s) => s.setMotion);
  const reset = useTopane((s) => s.reset);
  const [confirming, setConfirming] = useState(false);
  /** Set when the confirmation closes, so focus goes back to "Reset demo data" once it is back on screen. */
  const returnFocus = useRef(false);

  const closeConfirm = () => {
    returnFocus.current = true;
    setConfirming(false);
  };

  // While the confirmation is open, Tab and Shift+Tab cycle between its two buttons, and Escape keeps the data.
  const trapFocus = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeConfirm();
      return;
    }
    if (event.key !== 'Tab') return;
    const buttons = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not([disabled])')];
    const first = buttons[0];
    const last = buttons[buttons.length - 1];
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const upcoming = bookings.filter((b) => isUpcoming(b, now)).length;
  const invites = bookings.reduce(
    (sum, b) => sum + b.lineup.filter((s) => s.playerId && s.status !== 'open' && !ALREADY_IN.has(s.playerId)).length,
    0,
  );
  const reduced = motionSetting === 'reduced';

  return (
    <Page>
      <PageHeader title="Account" />

      <section className="card flex items-center gap-4 p-4">
        <Avatar name={ME.name} size={64} highlight />
        <div>
          <h2 className="text-[19px] font-semibold">{ME.name}</h2>
          <p className="text-[14px] text-mute">
            {POSITION_LABEL[ME.position]} • Erbil, Iraq
          </p>
          <p className="text-[13px] text-mute">
            <Rating value={ME.rating} /> • {ME.played} played
          </p>
        </div>
      </section>

      <div className="mt-3 grid grid-cols-3 gap-3">
        <Stat value={bookings.length} label="Bookings" />
        <Stat value={upcoming} label="Upcoming" />
        <Stat value={invites} label="Players invited" />
      </div>

      <section aria-labelledby="settings-h" className="mt-7">
        <h2 id="settings-h" className="eyebrow mb-2">
          Settings
        </h2>
        <div className="card divide-y divide-line">
          <div className="flex items-center gap-4 p-4">
            <div className="flex-1">
              <p id="motion-label" className="font-semibold">
                Reduce motion
              </p>
              <p id="motion-desc" className="text-[13px] text-mute">
                Holds the 3D camera still and shortens animations. Your device setting is always respected.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={reduced}
              aria-labelledby="motion-label"
              aria-describedby="motion-desc"
              onClick={() => setMotion(reduced ? 'system' : 'reduced')}
              className={`hit-44 h-8 w-14 shrink-0 rounded-full border transition-colors duration-150 ${
                reduced ? 'border-bib bg-bib' : 'border-line-strong bg-panel-2'
              }`}
            >
              <span
                className={`absolute left-0 top-1 size-6 rounded-full bg-chalk transition-transform duration-150 ${reduced ? 'translate-x-7' : 'translate-x-1'}`}
              />
            </button>
          </div>
          <div className="flex items-center justify-between gap-4 p-4">
            <div>
              <p className="font-semibold">Default payment</p>
              <p className="text-[13px] text-mute">Used first on the review screen</p>
            </div>
            <span className="text-[14px]">FastPay</span>
          </div>
        </div>
      </section>

      <section aria-labelledby="demo-h" className="mt-7">
        <h2 id="demo-h" className="eyebrow mb-2">
          About this demo
        </h2>
        <div className="card flex flex-col gap-3 p-4 text-[14px] text-mute">
          <p>
            Venues, players, ratings and prices are sample data. Payments are simulated and nothing leaves this browser:
            bookings are saved on this device only.
          </p>
          <AnimatePresence mode="wait" initial={false}>
            {confirming ? (
              <motion.div
                key="confirm"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col gap-3 rounded-xl border border-danger/50 bg-danger/10 p-3"
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="reset-q"
                onKeyDown={trapFocus}
              >
                <p id="reset-q" className="text-chalk">
                  Delete all {bookings.length} bookings and lineups on this device?
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    className="flex-1"
                    onClick={() => {
                      reset();
                      closeConfirm();
                      announce('Demo data cleared');
                    }}
                  >
                    Yes, clear it
                  </Button>
                  <Button variant="quiet" className="flex-1" onClick={closeConfirm} autoFocus>
                    Keep my data
                  </Button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="ask"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                ref={(el) => {
                  if (!el || !returnFocus.current) return;
                  returnFocus.current = false;
                  el.querySelector('button')?.focus();
                }}
              >
                {/* aria-disabled rather than disabled, so focus can come back here after the data is cleared. */}
                <Button
                  variant="secondary"
                  aria-disabled={bookings.length === 0 || undefined}
                  onClick={() => {
                    if (bookings.length > 0) setConfirming(true);
                  }}
                  className={bookings.length === 0 ? 'cursor-not-allowed opacity-45 active:scale-100' : ''}
                >
                  Reset demo data
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>
    </Page>
  );
}
