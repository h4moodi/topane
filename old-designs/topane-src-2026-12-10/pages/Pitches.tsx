import { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Search, X } from 'lucide-react';
import { PITCHES, type Amenity } from '../lib/data';
import { PitchCard } from '../components/PitchCard';
import { PitchMap, PitchSheet, ViewSwitch } from '../components/PitchMap';
import { EmptyState, Page, PageHeader } from '../components/ui';

type Sort = 'distance' | 'price' | 'rating';
type Format = 'all' | '5-a-side' | '7-a-side';

const SORTS: ReadonlyArray<{ id: Sort; label: string }> = [
  { id: 'distance', label: 'Nearest' },
  { id: 'price', label: 'Cheapest' },
  { id: 'rating', label: 'Top rated' },
];
const FORMATS: ReadonlyArray<{ id: Format; label: string }> = [
  { id: 'all', label: 'All sizes' },
  { id: '5-a-side', label: '5-a-side' },
  { id: '7-a-side', label: '7-a-side' },
];
const AMENITY_FILTERS: readonly Amenity[] = ['Lights', 'Showers', 'Parking'];

function pick<T extends string>(value: string | null, allowed: readonly { id: T }[], fallback: T): T {
  return allowed.some((a) => a.id === value) ? (value as T) : fallback;
}

export function Pitches() {
  // Filters live in the URL so Back returns to the same list.
  const [params, setParams] = useSearchParams();
  const q = (params.get('q') ?? '').slice(0, 60);
  const sort = pick<Sort>(params.get('sort'), SORTS, 'distance');
  const format = pick<Format>(params.get('format'), FORMATS, 'all');
  const has = params.get('has') ?? '';
  const amenities = has
    .split(',')
    .filter((a): a is Amenity => (AMENITY_FILTERS as readonly string[]).includes(a));
  // The view is in the URL too, so Back from a pitch returns to the map.
  const view = params.get('view') === 'map' ? 'map' : 'list';
  const [openId, setOpenId] = useState<string | null>(null);
  const closeSheet = useCallback(() => setOpenId(null), []);

  const update = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const toggleAmenity = (a: Amenity) => {
    const set = new Set(amenities);
    if (set.has(a)) set.delete(a);
    else set.add(a);
    update('has', [...set].join(',') || null);
  };

  const results = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = PITCHES.filter((p) => {
      if (format !== 'all' && p.format !== format) return false;
      if (!amenities.every((a) => p.amenities.includes(a))) return false;
      if (!needle) return true;
      return [p.name, p.area, p.address].some((field) => field.toLowerCase().includes(needle));
    });
    const by: Record<Sort, (a: (typeof list)[number], b: (typeof list)[number]) => number> = {
      distance: (a, b) => a.distanceKm - b.distanceKm,
      price: (a, b) => a.pricePerHour - b.pricePerHour,
      rating: (a, b) => b.rating - a.rating,
    };
    return [...list].sort(by[sort]);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `has` is the stable form of `amenities`
  }, [q, format, sort, has]);

  const chip = (active: boolean) =>
    `min-h-11 whitespace-nowrap rounded-full border px-3.5 text-[13px] font-medium transition-colors duration-150 ${
      active ? 'border-chalk bg-chalk text-night' : 'border-line-strong bg-panel text-chalk hover:border-mute'
    }`;

  // The sheet only shows a pitch that is still in the filtered set.
  const openPitch = view === 'map' ? (results.find((p) => p.id === openId) ?? null) : null;

  return (
    <Page className="md:max-w-[880px]">
      <PageHeader title="Find a pitch" subtitle="Five-a-side and seven-a-side pitches across Erbil." />

      <div className="flex flex-col gap-3">
        <label htmlFor="pitch-search" className="sr-only">
          Search pitches, venues or areas
        </label>
        <div className="relative">
          <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-mute" aria-hidden="true" />
          <input
            id="pitch-search"
            type="search"
            value={q}
            maxLength={60}
            autoComplete="off"
            onChange={(e) => update('q', e.target.value || null)}
            placeholder="Search pitches, venues..."
            className="h-12 w-full rounded-full border border-line-strong bg-panel pl-11 pr-12 text-chalk placeholder:text-mute focus:border-chalk focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {q && (
            <button
              type="button"
              onClick={() => update('q', null)}
              aria-label="Clear search"
              className="absolute right-0.5 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full text-mute hover:text-chalk"
            >
              <X size={18} aria-hidden="true" />
            </button>
          )}
        </div>

        <ViewSwitch
          label="Show pitches as"
          value={view}
          panelId="pitch-results"
          onChange={(v) => update('view', v === 'map' ? 'map' : null)}
          className="sm:w-64"
        />

        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]" role="group" aria-label="Pitch size">
          {FORMATS.map((f) => (
            <button key={f.id} type="button" aria-pressed={format === f.id} className={chip(format === f.id)} onClick={() => update('format', f.id === 'all' ? null : f.id)}>
              {f.label}
            </button>
          ))}
          <span className="mx-1 w-px shrink-0 bg-line" aria-hidden="true" />
          {AMENITY_FILTERS.map((a) => (
            <button key={a} type="button" aria-pressed={amenities.includes(a)} className={chip(amenities.includes(a))} onClick={() => toggleAmenity(a)}>
              {a}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between gap-3">
        <p className="eyebrow" aria-live="polite">
          {results.length} {results.length === 1 ? 'pitch' : 'pitches'}
        </p>
        <label className="flex items-center gap-2 text-[13px] text-mute">
          Sort
          <select
            value={sort}
            onChange={(e) => update('sort', e.target.value === 'distance' ? null : e.target.value)}
            className="min-h-11 rounded-full border border-line-strong bg-panel px-3 text-chalk focus:border-chalk focus:outline-none"
          >
            {SORTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* List and map show the same filtered, sorted set. */}
      <div id="pitch-results" role="tabpanel" aria-label={view === 'map' ? 'Map of pitches' : 'List of pitches'} className="mt-3">
        {results.length === 0 ? (
          <EmptyState title="No pitches match" body="Try a different name or area, or clear a filter." />
        ) : view === 'map' ? (
          <>
            <PitchMap pitches={results} openId={openPitch?.id ?? null} onOpen={setOpenId} />
            <p className="mx-auto mt-3 max-w-[520px] text-[13px] text-mute">
              Tap a pin for its next free times. Pins show the hourly price in thousands of IQD.
            </p>
          </>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {results.map((p) => (
              <li key={p.id}>
                <PitchCard pitch={p} />
              </li>
            ))}
          </ul>
        )}
      </div>
      <PitchSheet pitch={openPitch} onClose={closeSheet} />
    </Page>
  );
}
