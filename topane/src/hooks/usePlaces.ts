import { useEffect, useState } from 'react'
import type { Pitch } from '../data/types'
import { getPitch, listPitches, peekPitch, peekPitches, switchToSample } from '../data/places'

export type Load<T> =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: T }

export function usePitches(simulateError = false) {
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<Load<Pitch[]>>(() => {
    const cached = simulateError ? null : peekPitches()
    return cached ? { status: 'ready', data: cached } : { status: 'loading' }
  })

  useEffect(() => {
    let alive = true
    const cached = simulateError ? null : peekPitches()
    if (cached) {
      setState({ status: 'ready', data: cached })
      return
    }
    setState({ status: 'loading' })
    listPitches({ simulateError: simulateError && attempt === 0 }).then(
      (data) => alive && setState({ status: 'ready', data }),
      (err: Error) => alive && setState({ status: 'error', message: err.message }),
    )
    return () => {
      alive = false
    }
  }, [attempt, simulateError])

  return {
    state,
    retry: () => setAttempt((n) => n + 1),
    useSample: () => {
      switchToSample()
      setAttempt((n) => n + 1)
    },
  }
}

export function usePitch(id: string | undefined) {
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<Load<Pitch | null>>(() => {
    const cached = id ? peekPitch(id) : null
    return cached ? { status: 'ready', data: cached } : { status: 'loading' }
  })

  useEffect(() => {
    if (!id) {
      setState({ status: 'ready', data: null })
      return
    }
    const cached = peekPitch(id)
    if (cached) {
      setState({ status: 'ready', data: cached })
      return
    }
    let alive = true
    setState({ status: 'loading' })
    getPitch(id).then(
      (data) => alive && setState({ status: 'ready', data }),
      (err: Error) => alive && setState({ status: 'error', message: err.message }),
    )
    return () => {
      alive = false
    }
  }, [id, attempt])

  return { state, retry: () => setAttempt((n) => n + 1) }
}
