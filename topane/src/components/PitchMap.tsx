import { useEffect, useMemo, useRef, useState } from 'react'
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import { WarningIcon } from '@phosphor-icons/react'
import type { Pitch } from '../data/types'
import { useI18n } from '../i18n'
import { prefersReducedMotion } from '../state/ui'

// Free, keyless map tiles from OpenStreetMap. Night mode darkens them with a CSS filter (styles.css).
const TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

export type MapPitch = Pitch & { full: boolean }

function escapeHtml(s: string) {
  return s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
}

/**
 * Shows every pitch. Leaflet measures its box only once, so if the box changes size later (the phone
 * frame settling, a rotation, a narrower window) part of the map stays blank and pins hang off the
 * edge. So the map re-measures whenever its box changes, and fits all the pitches again until the
 * person has moved or zoomed the map themselves.
 */
function FitToPitches({ pitches }: { pitches: MapPitch[] }) {
  const map = useMap()
  const touched = useRef(false)
  useMapEvents({ dragstart: () => (touched.current = true) })
  useEffect(() => {
    const box = map.getContainer()
    const mark = () => (touched.current = true)
    box.addEventListener('wheel', mark, { passive: true })
    box.addEventListener('touchstart', mark, { passive: true })
    box.addEventListener('keydown', mark)
    const zoom = box.querySelector('.leaflet-control-zoom')
    zoom?.addEventListener('click', mark)
    return () => {
      box.removeEventListener('wheel', mark)
      box.removeEventListener('touchstart', mark)
      box.removeEventListener('keydown', mark)
      zoom?.removeEventListener('click', mark)
    }
  }, [map])
  useEffect(() => {
    if (pitches.length === 0) return
    map.attributionControl.setPrefix(false)
    const bounds = L.latLngBounds(pitches.map((p) => [p.location.lat, p.location.lng]))
    const fit = () => map.fitBounds(bounds, { padding: [48, 48], maxZoom: 14, animate: false })
    fit()
    const box = map.getContainer()
    let last = `${box.clientWidth}x${box.clientHeight}`
    const ro = new ResizeObserver(() => {
      const size = `${box.clientWidth}x${box.clientHeight}`
      if (size === last) return
      last = size
      map.invalidateSize({ pan: false })
      if (!touched.current) fit()
    })
    ro.observe(box)
    return () => ro.disconnect()
    // Fit once per set of pitches: a new day changes only which are full, not where they are.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, pitches.length])
  return null
}

function FollowSelection({ pitch }: { pitch: MapPitch | undefined }) {
  const map = useMap()
  useEffect(() => {
    if (!pitch) return
    const ll = L.latLng(pitch.location.lat, pitch.location.lng)
    if (!map.getBounds().pad(-0.15).contains(ll)) map.panTo(ll, { animate: true })
  }, [map, pitch])
  return null
}

/**
 * Pins closer than this on screen (in px) are merged into one group pin, so no pin hides under another.
 * A price pin is about 80 x 36 px.
 */
const MERGE = { x: 84, y: 44 }

type Group = { ids: string[]; lat: number; lng: number }

/** Groups the pins that would overlap at the current zoom. The selected pitch always keeps its own pin. */
function useGroups(pitches: MapPitch[], selectedId: string | null) {
  const map = useMap()
  const [zoom, setZoom] = useState(() => map.getZoom())
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) })
  // The first fit can finish before this listener is attached, so read the zoom once more after mounting.
  useEffect(() => setZoom(map.getZoom()), [map])
  return useMemo(() => {
    const groups: (Group & { x: number; y: number; n: number })[] = []
    for (const p of pitches) {
      const pt = map.project([p.location.lat, p.location.lng], zoom)
      const near = p.id === selectedId ? undefined : groups.find((g) => !g.ids.includes(selectedId ?? '') && Math.abs(g.x - pt.x) < MERGE.x && Math.abs(g.y - pt.y) < MERGE.y)
      if (near) {
        near.ids.push(p.id)
        near.n += 1
        near.x += (pt.x - near.x) / near.n
        near.y += (pt.y - near.y) / near.n
        near.lat += (p.location.lat - near.lat) / near.n
        near.lng += (p.location.lng - near.lng) / near.n
      } else {
        groups.push({ ids: [p.id], lat: p.location.lat, lng: p.location.lng, x: pt.x, y: pt.y, n: 1 })
      }
    }
    return groups
  }, [map, pitches, selectedId, zoom])
}

function Pins({
  pitches,
  selectedId,
  onSelect,
}: {
  pitches: MapPitch[]
  selectedId: string | null
  onSelect: (id: string) => void
}) {
  const map = useMap()
  const { t, lang, iqd, iqdShort } = useI18n()
  const groups = useGroups(pitches, selectedId)
  const byId = useMemo(() => Object.fromEntries(pitches.map((p) => [p.id, p])), [pitches])

  const icons = useMemo(() => {
    const make = (p: MapPitch, on: boolean) =>
      L.divIcon({
        className: 'pin-wrap',
        iconSize: [0, 0],
        html: `<span class="pin${on ? ' is-selected' : ''}${p.full ? ' is-full' : ''}">${escapeHtml(
          p.full ? t('map.full') : iqdShort(p.pricePerHour),
        )}</span>`,
      })
    return Object.fromEntries(pitches.map((p) => [p.id, { off: make(p, false), on: make(p, true) }]))
  }, [pitches, t, iqdShort])

  /** Zooms in on a group until its pitches have room for their own pins. */
  const openGroup = (ids: string[]) => {
    const animate = !prefersReducedMotion()
    const bounds = L.latLngBounds(ids.map((id) => [byId[id].location.lat, byId[id].location.lng]))
    const before = map.getZoom()
    const target = Math.min(map.getBoundsZoom(bounds.pad(0.6)), map.getMaxZoom())
    if (target > before) map.flyToBounds(bounds.pad(0.6), { animate, duration: 0.6 })
    else map.setView(bounds.getCenter(), Math.min(before + 2, map.getMaxZoom()), { animate })
  }

  return (
    <>
      {groups.map((g) => {
        if (g.ids.length === 1) {
          const p = byId[g.ids[0]]
          const on = p.id === selectedId
          const label = p.full ? t('map.pinFull', { name: p.name }) : t('map.pinTitle', { name: p.name, price: iqd(p.pricePerHour) })
          return (
            <Marker
              // Leaflet only reads the title once, so a new language makes a new pin.
              key={`${p.id}|${lang}`}
              position={[p.location.lat, p.location.lng]}
              icon={icons[p.id][on ? 'on' : 'off']}
              zIndexOffset={on ? 1000 : 0}
              // Leaflet puts this on the pin as its title, and with keyboard on it is a focusable button.
              title={label}
              keyboard
              eventHandlers={{ click: () => onSelect(p.id) }}
            />
          )
        }
        const n = g.ids.length
        return (
          <Marker
            key={`${g.ids.join(',')}|${lang}`}
            position={[g.lat, g.lng]}
            icon={L.divIcon({
              className: 'pin-wrap',
              iconSize: [0, 0],
              html: `<span class="pin is-group">${escapeHtml(t('map.group', { n }))}</span>`,
            })}
            zIndexOffset={500}
            title={t('map.groupTitle', { n })}
            keyboard
            eventHandlers={{ click: () => openGroup(g.ids) }}
          />
        )
      })}
    </>
  )
}

/** Interactive map: pan, zoom, tap or Tab+Enter a pin to select a pitch. */
export function PitchMap({
  pitches,
  selectedId,
  onSelect,
  className = '',
}: {
  pitches: MapPitch[]
  selectedId: string | null
  onSelect: (id: string) => void
  className?: string
}) {
  const { t } = useI18n()
  const [tilesFailed, setTilesFailed] = useState(false)
  const selected = pitches.find((p) => p.id === selectedId)

  return (
    <div className={`relative overflow-hidden rounded-lg ${className}`}>
      <MapContainer
        center={[36.1912, 44.0092]}
        zoom={13}
        scrollWheelZoom
        className="h-full w-full"
        aria-label={t('map.aria')}
      >
        <TileLayer
          url={TILES}
          attribution={ATTRIBUTION}
          maxZoom={19}
          eventHandlers={{ tileerror: () => setTilesFailed(true) }}
        />
        <FitToPitches pitches={pitches} />
        <FollowSelection pitch={selected} />
        <Pins pitches={pitches} selectedId={selectedId} onSelect={onSelect} />
      </MapContainer>
      {tilesFailed && (
        <div role="alert" className="absolute inset-x-3 top-3 z-[500] flex items-start gap-2 rounded-md border-2 border-error bg-panel p-3">
          <WarningIcon aria-hidden size={20} weight="fill" className="mt-0.5 shrink-0 text-error" />
          <p>
            <span className="font-semibold">{t('map.failTitle')}</span> {t('map.failBody')}
          </p>
        </div>
      )}
    </div>
  )
}
