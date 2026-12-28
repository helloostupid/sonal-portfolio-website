import { useRef, useState } from 'react'
import { about } from '@/data/portfolioData'
import { click, clack } from '@/lib/ambient'
import { WaveEdge } from './WaveEdge'
import { useStage } from '@/hooks/useStage'
import { useScrollProgress } from '@/hooks/useScrollProgress'

const loadAbacus = () => import('@/three/AbacusStage').then((m) => m.AbacusStage)

function Ratings() {
  const root = useRef<HTMLDivElement>(null)
  const [value, setValue] = useState(about.ratings[1].value)
  const { host, stage, failed } = useStage(loadAbacus, (abacus) => {
    abacus.scroll = progress.current
    abacus.onChange = setValue
    abacus.onKnock = click
    abacus.set(value)
  })
  const progress = useScrollProgress(
    root,
    (p) => {
      if (!stage.current) return
      stage.current.scroll = p
      stage.current.invalidate()
    },
    'top bottom',
    'bottom top',
  )

  const show = (n: number) => {
    setValue(n)
    stage.current?.set(n)
    clack()
  }

  return (
    <div ref={root} className="mt-20 grid items-center gap-8 lg:mt-28 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-16">
      <div>
        <div className="relative">
          <div ref={host} className="relative h-[min(100vw,440px)] touch-pan-y lg:h-[600px]" />
          <p aria-live="polite" className="pointer-events-none absolute inset-x-0 bottom-3 flex items-baseline justify-center gap-2 text-lg leading-none lg:bottom-7">
            The abacus reads
            <span className="font-display text-3xl font-semibold text-hot tabular-nums">{value}</span>
          </p>
        </div>
        {failed && <p className="text-lg">The abacus needs WebGL, which this browser has turned off.</p>}
      </div>
      <div>
        <h3 className="max-w-md text-4xl leading-[1.08] tracking-[-0.015em] sm:text-5xl">My contest ratings, on an abacus</h3>
        <p className="mt-4 max-w-md text-lg leading-relaxed sm:text-xl">Tap a rating to see it in beads, or tap the beads to make a number of your own.</p>
        <ul className="mt-8 border-t-2 border-ink">
          {about.ratings.map((r) => (
            <li key={r.site} className="border-b-2 border-ink">
              <button
                type="button"
                onClick={() => show(r.value)}
                aria-pressed={value === r.value}
                className="group flex w-full items-baseline justify-between gap-4 px-3 py-4 text-left transition-colors duration-300 hover:bg-blush aria-pressed:bg-sun"
              >
                <span>
                  <span className="block text-2xl">{r.site}</span>
                  <span className="block text-lg">{r.title}</span>
                </span>
                <span className="font-display text-5xl tracking-[-0.04em] tabular-nums sm:text-6xl">{r.value}+</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

export function About() {
  return (
    <section id="about" className="graph-blush relative bg-white">
      <WaveEdge />
      <div className="shell pt-44 pb-24 lg:pt-64 lg:pb-36">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:gap-20">
          <div>
            <h2 className="font-sans text-[clamp(2.3rem,4.9vw,4.7rem)] leading-[1.08] font-light tracking-[-0.03em] [font-size-adjust:none] text-balance">{about.quote}</h2>
            <div className="mt-10 max-w-[38rem] space-y-5 text-lg leading-relaxed sm:text-xl">
              {about.paragraphs.map((p) => (
                <p key={p}>{p}</p>
              ))}
              <p>I work with {about.stack.slice(0, -1).join(', ')} and {about.stack.at(-1)}.</p>
            </div>
          </div>
          <figure className="relative max-w-sm rotate-2 self-start bg-sun p-4 pb-5 lg:justify-self-end">
            <img src={about.image} alt={about.imageAlt} width={900} height={900} loading="lazy" className="aspect-[4/5] w-full object-cover" />
            <figcaption className="pt-4 text-center text-xl">Hi, I’m Sonal</figcaption>
          </figure>
        </div>
        <Ratings />
      </div>
    </section>
  )
}
