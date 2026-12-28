import { useRef, useState } from 'react'
import { motion } from 'motion/react'
import { work, type WorkRole } from '@/data/portfolioData'
import { scrollToY } from '@/lib/lenis'
import { useStage } from '@/hooks/useStage'
import { useScrollProgress } from '@/hooks/useScrollProgress'
import { useStacked } from '@/hooks/useMediaQuery'

const loadGraph = () => import('@/three/GraphStage').then((m) => m.GraphStage)
// Oldest first, so the graph reads left to right like any other time axis.
const roles = [...work].reverse()
/** Share of the scroll each job gets. */
const STEP = 0.32
const year = (r: WorkRole) => r.duration.match(/\d{4}/)?.[0]

function Role({ role }: { role: WorkRole }) {
  return (
    <>
      <h3 className="text-2xl leading-tight sm:text-3xl">
        {role.position}, {role.company}
      </h3>
      <p className="mt-1 text-base sm:text-xl">{role.duration}</p>
      <div className="mt-3 grid gap-2 text-base leading-snug sm:gap-3 sm:text-lg sm:leading-relaxed lg:short:grid-cols-2 lg:short:gap-8 lg:short:leading-snug">
        <p>{role.description}</p>
        <p>{role.impact}</p>
      </div>
      <p className="mt-3 hidden text-lg sm:block">{role.tech.join(', ')}</p>
    </>
  )
}

export function Work() {
  const root = useRef<HTMLElement>(null)
  const labels = useRef<(HTMLDivElement | null)[]>([])
  const stacked = useStacked()
  const [active, setActive] = useState(0)

  // Clicking a job scrolls to its place, so text, graph and scroll position always agree.
  const goTo = useRef((i: number) => {
    const el = root.current
    if (!el || el.offsetHeight < window.innerHeight * 2) return
    scrollToY(el.getBoundingClientRect().top + window.scrollY + (i * STEP + STEP / 2) * (el.offsetHeight - window.innerHeight))
  })

  const { host, stage } = useStage(loadGraph, (graph) => {
    graph.progress = stacked ? 1 : progress.current
    graph.onPick = (i) => goTo.current(i)
    graph.onPeaks = (peaks) =>
      peaks.forEach((p, i) => {
        const el = labels.current[i]
        if (!el) return
        el.style.transform = `translate3d(${p.x}px,${p.y}px,0)`
      })
  })

  const progress = useScrollProgress(root, (p) => {
    if (stage.current) {
      stage.current.progress = stacked ? 1 : p
      stage.current.invalidate()
    }
    setActive(Math.min(roles.length - 1, Math.floor((p + 0.02) / STEP)))
  })

  return (
    <section ref={root} id="work" className={`graph-pink relative bg-blush ${stacked ? '' : 'h-[270svh]'}`}>
      <div className={stacked ? 'relative pt-20' : 'sticky top-0 h-svh overflow-hidden'}>
        <div className="shell pointer-events-none relative z-10 pt-6 sm:pt-12 short:sm:pt-7">
          <h2 className="text-[clamp(2.3rem,5.6vw,5.4rem)] leading-none tracking-[-0.02em] max-lg:pr-14 lg:short:text-6xl">Work, plotted over time</h2>
          {stacked ? (
            <div className="mt-10 grid gap-10 md:grid-cols-3">
              {roles.map((r) => (
                <div key={r.id}>
                  <Role role={r} />
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-3 max-w-[36rem] sm:mt-7 lg:short:mt-4 lg:short:max-w-[50rem]">
              <div role="group" aria-label="Choose a job" className="pointer-events-auto mb-3 grid grid-cols-3 gap-1.5 sm:mb-6 lg:hidden">
                {roles.map((r, i) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => goTo.current(i)}
                    aria-pressed={i === active}
                    className="min-h-11 rounded-full border-2 border-ink px-1 text-base leading-none whitespace-nowrap transition-colors duration-200 aria-pressed:bg-ink aria-pressed:text-white"
                  >
                    {r.company} ’{year(r)?.slice(2)}
                  </button>
                ))}
              </div>
              <motion.div
                key={roles[active].id}
                initial={{ opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              >
                <Role role={roles[active]} />
              </motion.div>
            </div>
          )}
        </div>
        <div ref={host} className={stacked ? 'relative h-[60vw] max-h-[520px]' : 'absolute inset-x-0 bottom-0 h-[47%] sm:h-[72%]'}>
          {roles.map((r, i) => (
            <div
              key={r.id}
              ref={(el) => {
                labels.current[i] = el
              }}
              className="absolute top-0 left-0 z-10 hidden lg:block"
            >
              <span aria-hidden className="absolute bottom-0 left-0 h-[clamp(16px,4vh,36px)] w-[2px] bg-ink" />
              <button
                type="button"
                disabled={stacked}
                onClick={() => goTo.current(i)}
                aria-pressed={stacked ? undefined : i === active}
                className={`absolute bottom-[clamp(16px,4vh,36px)] left-0 -translate-x-1/2 rounded-2xl px-4 py-1.5 text-center text-xl leading-tight font-medium whitespace-nowrap transition-colors duration-200 ${!stacked && i === active ? 'bg-ink text-white' : 'enabled:hover:bg-sun'}`}
              >
                {r.company}
                <span className="block text-lg font-normal">{year(r)}</span>
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
