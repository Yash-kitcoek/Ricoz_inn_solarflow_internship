'use client'
import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'

// Thin top bar shown from an internal link click until the new route renders.
// The App Router has no navigation events, so clicks start it and the pathname change ends it.
export default function RouteProgress() {
  const path = usePathname()
  const [state, setState] = useState('idle') // idle | loading | done

  useEffect(() => {
    setState(s => (s === 'loading' ? 'done' : s))
  }, [path])

  useEffect(() => {
    if (state === 'idle') return
    // done: let the fade finish; loading: give up after 10s so a cancelled navigation never sticks.
    const t = setTimeout(() => setState('idle'), state === 'done' ? 350 : 10000)
    return () => clearTimeout(t)
  }, [state])

  useEffect(() => {
    const onClick = e => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = e.target.closest?.('a[href]')
      if (!a || a.target || a.hasAttribute('download')) return
      const url = new URL(a.href, location.href)
      if (url.origin === location.origin && url.pathname !== location.pathname) setState('loading')
    }
    // Capture phase: next/link calls preventDefault on its own click, so a bubbling listener would never see it.
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [])

  if (state === 'idle') return null
  return (
    <div role="progressbar" aria-label="Loading page" className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-[3px]">
      <div
        className={`h-full rounded-r-full bg-gradient-to-r from-solar via-sky-400 to-amber shadow-[0_0_8px_rgba(40,120,208,.6)] ${
          state === 'loading' ? 'animate-progress' : 'w-full opacity-0 transition-opacity duration-300'
        }`}
      />
    </div>
  )
}
