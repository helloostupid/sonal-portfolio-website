import { useRef, useState, type PointerEvent } from 'react'
import { projects, type Project } from '@/data/portfolioData'
import { click } from '@/lib/ambient'
import { scrollToY, startScroll, stopScroll } from '@/lib/lenis'
import { ProjectList } from './ProjectList'
import { useStage } from '@/hooks/useStage'
import { useScrollProgress } from '@/hooks/useScrollProgress'
import { useStacked } from '@/hooks/useMediaQuery'

const loadRod = () => import('@/three/RodStage').then((m) => m.RodStage)
const LAST = projects.length - 1

/** Holds on each project for a moment, then moves on. `hold` is the share of scroll spent still at either end. */
function beadAt(p: number, hold = 0.3) {
  const raw = p * LAST
  const base = Math.max(0, Math.min(LAST - 1, Math.floor(raw)))
  const f = Math.min(1, Math.max(0, (raw - base - hold) / (1 - hold * 2)))
  return base + f * f * (3 - 2 * f)
}

function Details({ project, onClose }: { project: Project; onClose: () => void }) {
  return (
    <dialog
      ref={(el) => {
        if (el && !el.open) {
          el.showModal()
          stopScroll()
        }
      }}
      onClose={() => {
        startScroll()
        onClose()
      }}
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      aria-labelledby="project-title"
      data-lenis-prevent
      className="pop m-auto max-h-[88dvh] w-[min(52rem,calc(100vw-2rem))] overflow-y-auto bg-white text-ink"
    >
      <form method="dialog" className="sticky top-0 z-10 flex justify-end">
        <button className="m-3 min-h-11 rounded-full bg-ink px-5 text-lg text-white">Close</button>
      </form>
      <img src={project.image} alt="" className="-mt-[68px] aspect-[2/1] w-full object-cover" />
      <div className="p-6 sm:p-10">
        <h3 id="project-title" className="text-4xl leading-none tracking-[-0.015em] sm:text-6xl">
          {project.title}
        </h3>
        <p className="mt-3 text-xl">
          {project.subtitle}, {project.year}
        </p>
        <p className="mt-7 text-lg leading-relaxed">{project.overview}</p>
        <ul className="mt-6 space-y-2 text-lg leading-relaxed">
          {project.highlights.map((h) => (
            <li key={h} className="flex gap-3">
              <span aria-hidden className="mt-[0.62em] h-2 w-3.5 shrink-0 rounded-[50%] bg-hot" />
              {h}
            </li>
          ))}
        </ul>
        <p className="mt-6 text-lg">{project.role}</p>
        <Links project={project} />
      </div>
    </dialog>
  )
}

function Links({ project, onOpen }: { project: Project; onOpen?: () => void }) {
  const secondary = 'inline-flex min-h-11 items-center rounded-full border-2 border-current px-5 text-lg max-sm:px-3 max-sm:text-base'
  return (
    <div className="mt-5 flex flex-wrap gap-3 max-sm:gap-2 short:mt-3">
      {onOpen && (
        <button type="button" onClick={onOpen} className="min-h-11 rounded-full bg-white px-5 text-lg text-ink max-sm:px-3 max-sm:text-base">
          How it works
        </button>
      )}
      {project.link && (
        <a href={project.link} target="_blank" rel="noreferrer" className={secondary}>
          Read the paper
        </a>
      )}
      {project.repo && (
        <a href={project.repo} target="_blank" rel="noreferrer" className={secondary}>
          GitHub
        </a>
      )}
    </div>
  )
}

export function Projects() {
  const root = useRef<HTMLElement>(null)
  const stacked = useStacked()
  const [active, setActive] = useState(0)
  const [open, setOpen] = useState<Project | null>(null)
  const textAt = useRef(0)
  const { host, stage } = useStage(loadRod, (rod) => {
    rod.index = stacked ? active : beadAt(progress.current)
  })

  const progress = useScrollProgress(root, (p) => {
    if (stacked) return
    if (stage.current) stage.current.index = beadAt(p)
    // The text uses more of the scroll than the beads, so it opens gradually.
    textAt.current = beadAt(p, 0.16)
    setActive(Math.round(p * LAST))
  })

  const pick = (i: number) => {
    click()
    const el = root.current
    if (stacked || !el) {
      setActive(i)
      textAt.current = i
      if (stage.current) {
        stage.current.index = i
        stage.current.invalidate()
      }
      return
    }
    const top = el.getBoundingClientRect().top + window.scrollY
    scrollToY(top + (i / LAST) * (el.offsetHeight - window.innerHeight))
  }

  // On phones the rod lies sideways, so a sideways swipe moves to the next bead.
  const from = useRef(0)
  const swipe = {
    onPointerDown: (e: PointerEvent) => {
      from.current = e.clientX
    },
    onPointerUp: (e: PointerEvent) => {
      const dx = e.clientX - from.current
      const next = active - Math.sign(dx)
      if (window.innerWidth < 1024 && Math.abs(dx) > 36 && next >= 0 && next <= LAST) pick(next)
    },
  }

  return (
    <section ref={root} id="projects" className={`ruled relative bg-sun ${stacked ? '' : 'h-[260svh]'}`}>
      <div className={stacked ? 'relative py-16' : 'sticky top-0 flex h-svh flex-col max-lg:overflow-hidden lg:block'}>
        <div ref={host} {...swipe} className={stacked ? 'relative h-64' : 'relative mt-16 h-[25%] shrink-0 touch-pan-y max-lg:[@media(max-height:740px)]:mt-14 max-lg:[@media(max-height:740px)]:h-[18%] lg:mt-0 lg:absolute lg:-top-[45%] lg:bottom-0 lg:left-0 lg:h-auto lg:w-1/2'} />
        <div className={`shell relative flex w-full flex-col justify-center ${stacked ? '' : 'min-h-0 flex-1 pb-8 lg:h-full lg:max-w-none lg:pr-24 lg:pb-0 lg:pl-[54%] *:lg:max-w-[42rem]'}`}>
          <h2 className="mb-4 text-[clamp(2.3rem,5vw,4.8rem)] leading-none tracking-[-0.02em] text-balance max-sm:text-[1.95rem] sm:mb-8 short:mb-3 lg:short:text-5xl">Three projects, one rod</h2>
          <ProjectList projects={projects} active={active} target={textAt} instant={stacked} onPick={pick}>
            {(p) => (
              <>
                <p className="text-lg leading-snug sm:text-xl sm:leading-relaxed max-sm:short:text-base">{p.blurb}</p>
                <p className="mt-2 hidden text-lg sm:block short:hidden">{p.tags.join(', ')}</p>
                <Links project={p} onOpen={() => setOpen(p)} />
              </>
            )}
          </ProjectList>
        </div>
      </div>
      {open && <Details project={open} onClose={() => setOpen(null)} />}
    </section>
  )
}
