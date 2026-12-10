import { useCallback, useState } from 'react';
import { PITCHES, getPitch } from '../lib/data';
import { PitchMap, PitchSheet } from '../components/PitchMap';
import { Page, PageHeader } from '../components/ui';

export function MapPage() {
  // Tapping a pin opens the same sheet as the Map view on Home and Find a pitch.
  const [openId, setOpenId] = useState<string | null>(null);
  const close = useCallback(() => setOpenId(null), []);

  return (
    <Page className="md:max-w-[880px]">
      <PageHeader title="Map" subtitle="Pitches around Erbil’s ring roads. Tap a pin to see the venue and its next free times." />

      <PitchMap pitches={PITCHES} openId={openId} onOpen={setOpenId} />
      <p className="mx-auto mt-3 max-w-[520px] text-[13px] text-mute">
        Pins show the hourly price in thousands of IQD. Map is a schematic, not to scale.
      </p>

      <PitchSheet pitch={getPitch(openId ?? undefined) ?? null} onClose={close} />
    </Page>
  );
}
