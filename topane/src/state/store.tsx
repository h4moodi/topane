// The one match the player is organising: the booking (Task 1) and its lineup (Task 2).
// Kept in localStorage so a page refresh in the demo loses nothing. Everything is simulated.

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, type ReactNode } from 'react'
import type { LatLng, Photo } from '../data/types'
import { ME_ID, SPOTS, findPlayer, type SpotId } from '../data/players'
import { useToast } from './ui'
import { useI18n } from '../i18n'

export type Payment = 'fastpay' | 'cash'

export type Booking = {
  id: string
  pitch: { id: string; name: string; area: string; address: string; location: LatLng; photo?: Photo }
  date: string
  hour: number
  price: number
  payment: Payment
  /** Optional. Empty means the screens show a default name. */
  teamName: string
  createdAt: number
}

export type SpotState =
  | { status: 'open' }
  | { status: 'invited'; playerId: string; at: number }
  | { status: 'confirmed'; playerId: string }

export type Lineup = Record<SpotId, SpotState>

type State = { booking: Booking | null; lineup: Lineup }

type Action =
  | { type: 'book'; booking: Booking }
  | { type: 'invite'; spot: SpotId; playerId: string }
  | { type: 'cancelInvite'; spot: SpotId }
  | { type: 'accept'; spot: SpotId; playerId: string }
  | { type: 'remove'; spot: SpotId }

/** How long a simulated player takes to accept an invite. */
export const REPLY_MS = 3500

const STORAGE_KEY = 'topane-match-v1'

/** A new booking starts with the captain and two regulars, so two spots are open. */
function startingLineup(): Lineup {
  return {
    fwd: { status: 'open' },
    midL: { status: 'confirmed', playerId: ME_ID },
    midR: { status: 'confirmed', playerId: 'p2' },
    def: { status: 'open' },
    gk: { status: 'confirmed', playerId: 'p1' },
  }
}

const empty: State = { booking: null, lineup: startingLineup() }

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'book':
      return { booking: action.booking, lineup: startingLineup() }
    case 'invite':
      if (state.lineup[action.spot].status !== 'open') return state
      return {
        ...state,
        lineup: { ...state.lineup, [action.spot]: { status: 'invited', playerId: action.playerId, at: Date.now() } },
      }
    case 'cancelInvite':
      if (state.lineup[action.spot].status !== 'invited') return state
      return { ...state, lineup: { ...state.lineup, [action.spot]: { status: 'open' } } }
    case 'accept': {
      const s = state.lineup[action.spot]
      if (s.status !== 'invited' || s.playerId !== action.playerId) return state
      return { ...state, lineup: { ...state.lineup, [action.spot]: { status: 'confirmed', playerId: action.playerId } } }
    }
    case 'remove': {
      const s = state.lineup[action.spot]
      if (s.status === 'open' || ('playerId' in s && s.playerId === ME_ID)) return state
      return { ...state, lineup: { ...state.lineup, [action.spot]: { status: 'open' } } }
    }
  }
}

function load(): State {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return empty
    const parsed = JSON.parse(raw) as State
    if (!parsed || typeof parsed !== 'object' || !parsed.lineup) return empty
    for (const s of SPOTS) if (!parsed.lineup[s.id]) return empty
    return parsed
  } catch {
    return empty
  }
}

type Store = State & {
  book: (b: Booking) => void
  invite: (spot: SpotId, playerId: string) => void
  cancelInvite: (spot: SpotId) => void
  remove: (spot: SpotId) => void
  confirmedCount: number
  openSpots: SpotId[]
  waitingSpots: SpotId[]
  spotOfPlayer: (playerId: string) => SpotId | null
}

const StoreCtx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, load)
  const toast = useToast()
  const { t } = useI18n()

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      /* storage full or blocked: the demo still works for this visit */
    }
  }, [state])

  // Simulated replies: each invited player accepts after REPLY_MS, even after a refresh.
  useEffect(() => {
    const timers: number[] = []
    for (const s of SPOTS) {
      const spot = state.lineup[s.id]
      if (spot.status !== 'invited') continue
      const left = Math.max(0, REPLY_MS - (Date.now() - spot.at))
      timers.push(
        window.setTimeout(() => {
          dispatch({ type: 'accept', spot: s.id, playerId: spot.playerId })
          const name = findPlayer(spot.playerId)?.name ?? '?'
          toast(t('toast.joined', { name, spot: t(`spotIn.${s.id}`) }), 'success')
        }, left),
      )
    }
    return () => timers.forEach(clearTimeout)
  }, [state.lineup, toast, t])

  const book = useCallback((b: Booking) => dispatch({ type: 'book', booking: b }), [])
  const invite = useCallback((spot: SpotId, playerId: string) => dispatch({ type: 'invite', spot, playerId }), [])
  const cancelInvite = useCallback((spot: SpotId) => dispatch({ type: 'cancelInvite', spot }), [])
  const remove = useCallback((spot: SpotId) => dispatch({ type: 'remove', spot }), [])

  const value = useMemo<Store>(() => {
    const entries = SPOTS.map((s) => [s.id, state.lineup[s.id]] as const)
    return {
      ...state,
      book,
      invite,
      cancelInvite,
      remove,
      confirmedCount: entries.filter(([, v]) => v.status === 'confirmed').length,
      openSpots: entries.filter(([, v]) => v.status === 'open').map(([k]) => k),
      waitingSpots: entries.filter(([, v]) => v.status === 'invited').map(([k]) => k),
      spotOfPlayer: (playerId: string) =>
        entries.find(([, v]) => v.status !== 'open' && v.playerId === playerId)?.[0] ?? null,
    }
  }, [state, book, invite, cancelInvite, remove])

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>
}

export function useStore(): Store {
  const s = useContext(StoreCtx)
  if (!s) throw new Error('useStore must be used inside StoreProvider')
  return s
}

export function makeBookingId(date: string): string {
  const [y, m, d] = date.split('-')
  const n = String(Math.floor(Math.random() * 900) + 100)
  return `TP-${d}${m}${y.slice(2)}-${n}`
}
