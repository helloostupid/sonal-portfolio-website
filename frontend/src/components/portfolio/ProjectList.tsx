import { useEffect, useRef, type ReactNode } from 'react'
import { gsap } from '@/lib/lenis'
import type { Project } from '@/data/portfolioData'

const GAP = 6
const TITLE =
  'absolute inset-x-0 top-0 block w-full px-6 py-3 text-left font-display text-2xl leading-tight tracking-[-0.02em] will-change-transform max-sm:text-[1.35rem] sm:px-8 sm:py-4 sm:text-4xl short:py-1.5 lg:short:py-3 lg:short:text-3xl'

interface Props {
  projects: Project[]
  active: number
  /** Where the list should be, as a float between two projects. Read every frame. */
  target: { current: number }
  instant: boolean
  onPick: (i: number) => void
  children: (p: Project) => ReactNode
}

/**
 * The pink card glides between projects. As one description closes, the next
 * opens by the same share, so the list never jumps. Everything moves with
 * transforms and clip-path, which keeps page layout out of the animation.
 *
 * Titles exist twice: dark ones underneath, and white copies that live inside
 * the card. The card's edge therefore recolours a title exactly where it crosses.
 */
export function ProjectList({ projects, active, target, instant, onPick, children }: Props) {
  const list = useRef<HTMLOListElement>(null)
  const pill = useRef<HTMLLIElement>(null)
  const rows = useRef<(HTMLButtonElement | null)[]>([])
  const copies = useRef<(HTMLSpanElement | null)[]>([])
  const bodies = useRef<(HTMLDivElement | null)[]>([])

  useEffect(() => {
    const n = projects.length
    let titles: number[] = []
    let fulls: number[] = []
    let at = target.current
    let dirty = true

    const measure = () => {
      titles = rows.current.map((r) => r?.offsetHeight ?? 0)
      fulls = bodies.current.map((b) => b?.offsetHeight ?? 0)
      const height = titles.reduce((a, b) => a + b, 0) + GAP * (n - 1) + Math.max(...fulls)
      if (list.current) list.current.style.height = `${height}px`
      dirty = true
    }

    const place = () => {
      const share = projects.map((_, i) => Math.max(0, 1 - Math.abs(at - i)))
      const tops: number[] = []
      let y = 0
      for (let i = 0; i < n; i++) {
        tops.push(y)
        y += titles[i] + GAP + share[i] * fulls[i]
      }
      const a = Math.min(n - 1, Math.max(0, Math.floor(at)))
      const b = Math.min(n - 1, a + 1)
      const u = at - a
      const top = tops[a] + (tops[b] - tops[a]) * u
      const height = titles[a] + fulls[a] + (titles[b] + fulls[b] - titles[a] - fulls[a]) * u
      if (pill.current) {
        pill.current.style.transform = `translate3d(0,${top}px,0)`
        pill.current.style.height = `${height}px`
      }
      for (let i = 0; i < n; i++) {
        const row = rows.current[i]
        const copy = copies.current[i]
        const body = bodies.current[i]
        const bodyTop = tops[i] + titles[i]
        if (row) row.style.transform = `translate3d(0,${tops[i]}px,0)`
        if (copy) copy.style.transform = `translate3d(0,${tops[i] - top}px,0)`
        if (body) {
          const above = Math.max(0, top - bodyTop)
          const below = Math.max((1 - share[i]) * fulls[i], bodyTop + fulls[i] - top - height)
          body.style.transform = `translate3d(0,${bodyTop}px,0)`
          body.style.clipPath = `inset(${above}px 0 ${below}px 0)`
          body.style.opacity = String(Math.max(0, share[i] * 1.8 - 0.8))
        }
      }
    }

    const tick = (_: number, delta: number) => {
      const gap = target.current - at
      if (Math.abs(gap) < 0.0004 && !dirty) return
      dirty = false
      at = instant || Math.abs(gap) < 0.0004 ? target.current : at + gap * (1 - Math.exp(-9 * Math.min(delta / 1000, 0.05)))
      place()
    }

    const ro = new ResizeObserver(measure)
    rows.current.forEach((r) => r && ro.observe(r))
    bodies.current.forEach((b) => b && ro.observe(b))
    measure()
    place()
    gsap.ticker.add(tick)
    return () => {
      ro.disconnect()
      gsap.ticker.remove(tick)
    }
  }, [projects, target, instant])

  return (
    <ol ref={list} className="relative">
      {projects.map((p, i) => {
        const on = i === active
        return (
          <li key={p.id}>
            <button
              ref={(el) => {
                rows.current[i] = el
              }}
              type="button"
              onClick={() => onPick(i)}
              aria-expanded={on}
              className={`${TITLE} ${on ? 'focus-visible:z-20 focus-visible:text-white' : ''}`}
            >
              {p.title}
            </button>
            <div
              ref={(el) => {
                bodies.current[i] = el
              }}
              inert={!on}
              className={`absolute inset-x-0 top-0 z-20 px-6 pb-5 text-white will-change-transform sm:px-8 sm:pb-7 ${on ? '' : 'pointer-events-none'}`}
            >
              {children(p)}
            </div>
          </li>
        )
      })}
      <li ref={pill} aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-10 overflow-hidden rounded-[2rem] bg-hot text-white will-change-transform">
        {projects.map((p, i) => (
          <span
            key={p.id}
            ref={(el) => {
              copies.current[i] = el
            }}
            className={TITLE}
          >
            {p.title}
          </span>
        ))}
      </li>
    </ol>
  )
}
