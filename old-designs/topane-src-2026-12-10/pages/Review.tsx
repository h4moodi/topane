import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { Banknote, Clock, LoaderCircle, Wallet } from 'lucide-react';
import { PAYMENT_METHODS, getPitch, type PaymentMethod } from '../lib/data';
import { useNow } from '../lib/hooks';
import { bookingSlug, useTopane } from '../lib/store';
import { formatIQD, formatSlot, isBookableDate, longDate, parseDateKey, parseHour, slotState } from '../lib/time';
import { ActionBar, Button, DemoNote, EmptyState, LinkButton, Page, PageHeader, PitchThumb } from '../components/ui';
import { NotFound } from './NotFound';

const METHOD_ICON = { FastPay: Wallet, 'Cash at venue': Banknote } as const;
const METHOD_NOTE: Record<PaymentMethod, string> = {
  FastPay: 'Pay now from your FastPay wallet',
  'Cash at venue': 'Pay the venue before kick-off',
};

export function Review() {
  const params = useParams();
  const navigate = useNavigate();
  const now = useNow();
  const own = useTopane((s) => s.bookings);
  const createBooking = useTopane((s) => s.createBooking);

  const [method, setMethod] = useState<PaymentMethod>('FastPay');
  const [choosing, setChoosing] = useState(false);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<number | null>(null);

  useEffect(() => () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
  }, []);

  // Every route parameter is checked before anything is shown or charged.
  const pitch = getPitch(params.pitchId);
  const dateKey = params.date && parseDateKey(params.date) ? params.date : null;
  const hour = parseHour(params.hour);
  if (!pitch || !dateKey || hour === null) return <NotFound />;

  const state = slotState(pitch.id, dateKey, hour, own, now);
  const backToSlots = { pathname: `/pitch/${pitch.id}` };

  if (!paying && (state !== 'available' || !isBookableDate(dateKey, now))) {
    const body =
      state === 'booked'
        ? 'Someone else has this hour. Pick another time at this pitch.'
        : state === 'yours'
          ? 'You already booked this hour.'
          : 'This time is no longer open for booking.';
    return (
      <Page>
        <PageHeader title="Review booking" backTo={backToSlots.pathname} />
        <EmptyState title="Slot not available" body={body} action={<LinkButton to={backToSlots.pathname}>Choose another time</LinkButton>} />
      </Page>
    );
  }

  const pay = () => {
    if (paying) return; // one charge per press, however fast the taps
    setPaying(true);
    setError(null);
    timer.current = window.setTimeout(() => {
      timer.current = null;
      const result = createBooking(pitch.id, dateKey, hour, method);
      if (result.ok) {
        // Replace, so Back from the confirmation never returns to this paid review.
        // The flag lets the confirmation celebrate a booking made just now, once.
        navigate(`/booking/${bookingSlug(result.id)}`, { replace: true, state: { justBooked: true } });
      } else {
        setPaying(false);
        setError(result.reason);
      }
    }, 1300);
  };

  const MethodIcon = METHOD_ICON[method];

  return (
    <Page>
      <PageHeader title="Review booking" subtitle="Check your slot before you pay." backTo={backToSlots.pathname} />

      <div className="flex flex-col gap-3">
        <section aria-label="Pitch" className="card flex gap-3 p-3">
          <PitchThumb hue={pitch.hue} className="h-16 w-20 shrink-0 rounded-lg" />
          <div className="min-w-0">
            <h2 className="truncate text-[16px] font-semibold">{pitch.name}</h2>
            <p className="truncate text-[13px] text-mute">{pitch.address}</p>
            <p className="text-[13px] text-mute">
              {pitch.format} • {pitch.surface}
            </p>
          </div>
        </section>

        <section aria-labelledby="slot-h" className="card flex flex-col gap-1 p-4">
          <div className="flex items-center justify-between">
            <h2 id="slot-h" className="eyebrow">
              Your time slot
            </h2>
            <Link
              to={backToSlots.pathname}
              state={{ date: dateKey }}
              className="inline-flex min-h-11 min-w-11 items-center text-[14px] font-semibold text-bib hover:underline"
            >
              Change
            </Link>
          </div>
          <p className="text-[17px] font-semibold">{longDate(dateKey)}</p>
          <p className="flex items-center gap-1.5 text-[15px]">
            <Clock size={15} className="text-mute" aria-hidden="true" />
            {formatSlot(hour)}
          </p>
          <p className="text-[13px] text-mute">1 hour • {pitch.format}</p>
        </section>

        <section aria-labelledby="pay-h" className="card flex flex-col gap-3 p-4">
          <div className="flex items-center justify-between">
            <h2 id="pay-h" className="eyebrow">
              Payment method
            </h2>
            <button
              type="button"
              aria-expanded={choosing}
              aria-controls="pay-options"
              onClick={() => setChoosing((v) => !v)}
              disabled={paying}
              className="inline-flex min-h-11 min-w-11 items-center text-[14px] font-semibold text-bib hover:underline disabled:opacity-50"
            >
              {choosing ? 'Done' : 'Change'}
            </button>
          </div>
          {!choosing && (
            <p className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-full bg-panel-2">
                <MethodIcon size={18} aria-hidden="true" />
              </span>
              <span>
                <span className="block font-semibold">{method}</span>
                <span className="block text-[13px] text-mute">{METHOD_NOTE[method]}</span>
              </span>
            </p>
          )}
          <AnimatePresence initial={false}>
            {choosing && (
              <motion.fieldset
                id="pay-options"
                key="options"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
                className="flex flex-col gap-2 overflow-hidden"
              >
                <legend className="sr-only">Choose how to pay</legend>
                {PAYMENT_METHODS.map((m) => {
                  const Icon = METHOD_ICON[m];
                  return (
                    <label
                      key={m}
                      className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 ${
                        method === m ? 'border-chalk bg-panel-2' : 'border-line'
                      }`}
                    >
                      <input
                        type="radio"
                        name="method"
                        value={m}
                        checked={method === m}
                        onChange={() => setMethod(m)}
                        className="size-4 accent-[#ff6b35]"
                      />
                      <Icon size={18} aria-hidden="true" />
                      <span>
                        <span className="block font-semibold">{m}</span>
                        <span className="block text-[13px] text-mute">{METHOD_NOTE[m]}</span>
                      </span>
                    </label>
                  );
                })}
              </motion.fieldset>
            )}
          </AnimatePresence>
        </section>

        <section aria-labelledby="price-h" className="card p-4">
          <h2 id="price-h" className="eyebrow mb-2">
            Price
          </h2>
          <dl className="grid grid-cols-[1fr_auto] gap-y-1.5 text-[15px]">
            <dt className="text-mute">Pitch rate</dt>
            <dd>{formatIQD(pitch.pricePerHour)}/hr</dd>
            <dt className="text-mute">Duration</dt>
            <dd>1 hour</dd>
            <dt className="mt-2 border-t border-line pt-2 font-semibold">Total</dt>
            <dd className="numeral mt-2 border-t border-line pt-2 text-[20px]">{formatIQD(pitch.pricePerHour)}</dd>
          </dl>
        </section>

        <DemoNote>Demo payment. No money is taken and no card or wallet details are asked for.</DemoNote>

        {error && (
          <p role="alert" className="rounded-xl border border-danger/50 bg-danger/10 px-3 py-2.5 text-[14px] text-danger">
            {error}{' '}
            <Link to={backToSlots.pathname} className="font-semibold underline">
              Choose another time
            </Link>
          </p>
        )}
      </div>

      <ActionBar summary="Your booking is confirmed after payment.">
        <Button onClick={pay} disabled={paying} aria-busy={paying}>
          {paying ? (
            <>
              <LoaderCircle size={18} className="spinner" aria-hidden="true" /> Processing payment…
            </>
          ) : method === 'FastPay' ? (
            `Pay ${formatIQD(pitch.pricePerHour)}`
          ) : (
            'Confirm booking'
          )}
        </Button>
      </ActionBar>
    </Page>
  );
}
