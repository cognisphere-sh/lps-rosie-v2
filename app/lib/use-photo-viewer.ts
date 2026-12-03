'use client'

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'

const KEY = 'lpsPhotoViewer'
type Entry = { owner: string; search: string; id: string }
const entryOf = (state: unknown): Entry | undefined =>
  state && typeof state === 'object' ? (state as Record<string, Entry>)[KEY] : undefined

/** A single Photos-only Back boundary over the still-mounted result set. */
export function usePhotoViewer(search: string, ids: string[], results: RefObject<HTMLElement | null>) {
  const [id, setId] = useState<string | null>(null)
  const owner = useRef<string | null>(null)
  const current = useRef({ search, ids })
  current.current = { search, ids }
  const returning = useRef(false)
  const active = useRef(false)
  const opener = useRef<HTMLElement | null>(null)

  const restoreFocus = useCallback(() => {
    const target = opener.current?.isConnected ? opener.current : results.current
    // React first removes the modal top layer; focusing its inert background
    // from the popstate listener itself would be ignored by the browser.
    requestAnimationFrame(() => {
      if (target?.isConnected) target.focus({ preventScroll: true })
    })
  }, [results])

  useEffect(() => {
    owner.current = crypto.randomUUID()
    const strip = () => {
      const entry = entryOf(history.state)
      if (!entry) return
      const state = { ...history.state }
      delete state[KEY]
      history.replaceState(state, '')
    }
    // A remounted catalogue cannot restore a previous mount's loaded results.
    strip()
    const sync = () => {
      returning.current = false
      const entry = entryOf(history.state)
      const valid = entry?.owner === owner.current && entry.search === current.current.search &&
        current.current.ids.includes(entry.id)
      setId(valid ? entry.id : null)
      if (!valid) {
        if (entry) strip()
        if (active.current) restoreFocus()
      }
      active.current = valid
    }
    window.addEventListener('popstate', sync)
    return () => {
      window.removeEventListener('popstate', sync)
      if (entryOf(history.state)?.owner === owner.current) strip()
    }
  }, [restoreFocus])

  // Invalidate a Forward entry when its originating search changes, even if a
  // later search happens to contain the same photo. No result persistence.
  useEffect(() => {
    owner.current = crypto.randomUUID()
    active.current = false
    opener.current = null
    setId(null)
  }, [search])

  const open = useCallback((next: string, target: HTMLElement) => {
    if (returning.current || entryOf(history.state)?.owner === owner.current || !current.current.ids.includes(next)) return
    opener.current = target
    active.current = true
    const entry: Entry = { owner: owner.current!, search: current.current.search, id: next }
    history.pushState({ ...history.state, [KEY]: entry }, '')
    setId(next)
  }, [])

  const change = useCallback((next: string) => {
    const entry = entryOf(history.state)
    if (returning.current || entry?.owner !== owner.current || !current.current.ids.includes(next)) return
    history.replaceState({ ...history.state, [KEY]: { ...entry, id: next } }, '')
    setId(next)
  }, [])

  const close = useCallback(() => {
    if (returning.current) return
    if (entryOf(history.state)?.owner === owner.current) {
      returning.current = true
      history.back()
    } else {
      setId(null)
      if (active.current) restoreFocus()
      active.current = false
    }
  }, [restoreFocus])

  return { id, open, change, close }
}
