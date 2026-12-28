import { useRef, useState, type KeyboardEvent } from 'react'
import { motion } from 'motion/react'
import { education } from '@/data/portfolioData'
import { click } from '@/lib/ambient'
import { Bead } from './Bead'

const { degrees } = education

/** Three beads on a rod work as tabs: pick one to see that stage in full. */
export function Education() {
  const [active, setActive] = useState(0)
  const tabs = useRef<(HTMLButtonElement | null)[]>([])

  const pick = (i: number) => {
    setActive(i)
    click()
  }
  const onKey = (e: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
    if (!step) return
    const next = (active + step + degrees.length) % degrees.length
    pick(next)
    tabs.current[next]?.focus()
  }

  return (
    <section id="education" className="graph-blush relative overflow-x-clip bg-white">
      <div className="shell py-24 lg:py-32">
        <h2 className="text-[clamp(2.4rem,5.6vw,5.4rem)] leading-[1.02] tracking-[-0.02em]">Where I studied</h2>

        <div role="tablist" aria-label="Education" onKeyDown={onKey} className="relative mt-12 grid grid-cols-3">
          <span aria-hidden className="absolute inset-x-0 top-[27px] h-[2px] bg-ink" />
          {degrees.map((d, i) => {
            const on = i === active
            return (
              <button
                key={d.fig}
                ref={(el) => {
                  tabs.current[i] = el
                }}
                type="button"
                role="tab"
                id={`edu-tab-${i}`}
                aria-controls={`edu-panel-${i}`}
                aria-selected={on}
                tabIndex={on ? 0 : -1}
                onClick={() => pick(i)}
                className="group flex flex-col items-center gap-3 pb-1"
              >
                <motion.span className="relative block" initial={false} animate={{ scale: on ? 1.3 : 0.9 }} whileHover={{ scale: on ? 1.3 : 1.05 }} transition={{ type: 'spring', stiffness: 460, damping: 20 }}>
                  <Bead outline color={on ? '#ff3d94' : '#fffafc'} className="block h-14 w-20" />
                </motion.span>
                <span className={`rounded-full border-2 border-ink px-4 py-1.5 text-lg transition-colors duration-200 sm:px-7 sm:text-xl ${on ? 'bg-ink text-white' : 'bg-white group-hover:bg-sun'}`}>{d.fig}</span>
              </button>
            )
          })}
        </div>

        {/* All panels share one grid cell, so switching never moves the page. */}
        <div className="mt-12 grid lg:mt-16">
          {degrees.map((d, i) => {
            const on = i === active
            return (
              <div
                key={d.fig}
                role="tabpanel"
                id={`edu-panel-${i}`}
                aria-labelledby={`edu-tab-${i}`}
                inert={!on}
                className={`col-start-1 row-start-1 grid content-start gap-6 transition-[opacity,transform] duration-300 ease-out lg:grid-cols-2 lg:gap-20 ${on ? '' : 'pointer-events-none translate-y-3 opacity-0 duration-100'}`}
              >
                <div>
                  <h3 className="text-[clamp(2rem,3.8vw,3.6rem)] leading-[1.06] tracking-[-0.015em] text-balance">{d.degree}</h3>
                  <p className="mt-4 text-xl font-medium">{d.school}</p>
                  <p className="text-xl">{d.period}</p>
                </div>
                <div>
                  <p className="text-lg leading-relaxed sm:text-xl">{d.notes}</p>
                  <ul className="mt-6 flex flex-wrap gap-x-7 gap-y-3 text-lg">
                    {d.modules.map((m) => (
                      <li key={m} className="flex items-center gap-2.5">
                        <Bead color="#ffd530" className="h-4 w-7 shrink-0" />
                        {m}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
