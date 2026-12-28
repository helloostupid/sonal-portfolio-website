import { useEffect, useRef, useState } from 'react'
import type { Stage } from '@/three/stage'

const idle = (fn: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 200))
let queue: Promise<unknown> = new Promise((r) => setTimeout(r, 1600))

/**
 * Mounts a 3D stage in a div. Scenes below the fold are prepared one at a time
 * while the page is idle, or straight away if the visitor gets close first.
 * `load` must be stable (define it outside the component).
 */
export function useStage<T extends Stage>(load: () => Promise<new (host: HTMLElement) => T>, onReady?: (stage: T) => void) {
  const host = useRef<HTMLDivElement>(null)
  const stage = useRef<T | null>(null)
  const ready = useRef(onReady)
  ready.current = onReady
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const el = host.current
    if (!el) return
    let gone = false
    let begun = false
    const begin = () => {
      if (gone || begun) return
      begun = true
      io.disconnect()
      return load()
        .then((StageClass) => {
          if (gone) return
          stage.current = new StageClass(el)
          ready.current?.(stage.current)
        })
        .catch((err) => {
          console.warn('3D scene unavailable, showing a picture instead.', err)
          if (!gone) setFailed(true)
        })
    }
    const io = new IntersectionObserver(([entry]) => entry.isIntersecting && begin(), { rootMargin: '60% 0px' })
    io.observe(el)
    queue = queue.then(() => new Promise<void>((done) => idle(() => void Promise.resolve(begin()).then(() => done()))))
    return () => {
      gone = true
      io.disconnect()
      stage.current?.dispose()
      stage.current = null
    }
  }, [load])

  return { host, stage, failed }
}
