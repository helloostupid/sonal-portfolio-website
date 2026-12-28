import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { identity } from '@/data/portfolioData'
import { ScrollTrigger, scrollToSection } from '@/lib/lenis'
import { Bead } from './Bead'
import { SECTIONS } from './sections'

const STEP = 30
const HEIGHT = 300

/** Six beads for six sections. Each one slides up its rod as you reach it. */
export function BeadNav() {
  const [current, setCurrent] = useState(-1)
  const menu = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const triggers = SECTIONS.map((s, i) =>
      ScrollTrigger.create({
        trigger: `#${s.id}`,
        start: 'top 55%',
        onEnter: () => setCurrent(i),
        onLeaveBack: () => setCurrent(i - 1),
      }),
    )
    return () => triggers.forEach((t) => t.kill())
  }, [])

  const go = (id: string) => {
    menu.current?.close()
    scrollToSection(id)
  }

  return (
    <>
      <nav aria-label="Sections" inert={current < 0} className={`fixed top-1/2 right-5 z-50 hidden -translate-y-1/2 transition-opacity duration-300 lg:block ${current < 0 ? 'opacity-0' : ''}`} style={{ height: HEIGHT, width: 44 }}>
        <span aria-hidden className="absolute inset-y-0 left-1/2 w-[3px] -translate-x-1/2 rounded-full bg-ink" />
        {SECTIONS.map((s, i) => (
          <motion.button
            key={s.id}
            type="button"
            onClick={() => go(s.id)}
            aria-current={i === current ? 'true' : undefined}
            className="group absolute inset-x-0 top-0 h-[28px]"
            initial={false}
            animate={{ y: i <= current ? 6 + i * STEP : HEIGHT - 6 - (SECTIONS.length - i) * STEP }}
            transition={{ type: 'spring', stiffness: 520, damping: 32 }}
          >
            <Bead color={i === current ? '#ec0f72' : i < current ? '#ff8fbf' : '#fffafc'} outline className="relative mx-auto h-[26px] w-[44px]" />
            <span className="pointer-events-none absolute top-1/2 right-full mr-3 -translate-y-1/2 rounded-md bg-ink px-3 py-1 text-base whitespace-nowrap text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
              {s.label}
            </span>
          </motion.button>
        ))}
      </nav>

      <button type="button" onClick={() => menu.current?.showModal()} aria-label="Open menu" className="fixed top-4 right-4 z-50 grid size-12 place-items-center rounded-full bg-white/85 lg:hidden">
        <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden>
          <path d="M3 7h18M3 12h18M3 17h18" />
        </svg>
      </button>
      <dialog ref={menu} aria-label="Menu" className="sheet m-0 h-dvh max-h-none w-screen max-w-none bg-pink text-ink">
        <button type="button" onClick={() => menu.current?.close()} aria-label="Close menu" className="absolute top-4 right-4 grid size-12 place-items-center rounded-full bg-white/85">
          <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden>
            <path d="M5 5l14 14M19 5L5 19" />
          </svg>
        </button>
        <ul className="flex h-full flex-col justify-center px-6">
          {SECTIONS.map((s) => (
            <li key={s.id}>
              <button type="button" onClick={() => go(s.id)} className="w-full py-1.5 text-left font-display text-5xl tracking-[-0.015em]">
                {s.label}
              </button>
            </li>
          ))}
          <li className="mt-6">
            <a href={identity.resume} target="_blank" rel="noreferrer" className="inline-flex min-h-12 items-center rounded-full bg-ink px-7 text-xl text-white">
              Resume
            </a>
          </li>
        </ul>
      </dialog>
    </>
  )
}
