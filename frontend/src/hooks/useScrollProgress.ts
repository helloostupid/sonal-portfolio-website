import { useEffect, useRef, type RefObject } from 'react'
import { ScrollTrigger } from '@/lib/lenis'

/**
 * Reports 0..1 while a tall section with a sticky child is being scrolled.
 * Returns the latest value too, for scenes that finish loading between scrolls.
 */
export function useScrollProgress(ref: RefObject<HTMLElement | null>, onProgress: (p: number) => void, start = 'top top', end = 'bottom bottom') {
  const cb = useRef(onProgress)
  cb.current = onProgress
  const latest = useRef(0)
  useEffect(() => {
    if (!ref.current) return
    const report = (s: ScrollTrigger) => {
      latest.current = s.progress
      cb.current(s.progress)
    }
    const st = ScrollTrigger.create({
      trigger: ref.current,
      start,
      end,
      onUpdate: report,
      onRefresh: report,
    })
    return () => st.kill()
  }, [ref, start, end])
  return latest
}
