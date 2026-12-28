import { useEffect, useRef } from 'react'
import { hero, identity } from '@/data/portfolioData'
import { gsap, scrollToSection } from '@/lib/lenis'
import { useStage } from '@/hooks/useStage'
import { useScrollProgress } from '@/hooks/useScrollProgress'
import { SECTIONS } from './sections'

const loadBow = () => import('@/three/BowStage').then((m) => m.BowStage)

export function Hero() {
  const root = useRef<HTMLElement>(null)
  const line = useRef<HTMLDivElement>(null)

  const { host, stage, failed } = useStage(loadBow, (bow) => {
    bow.scroll = progress.current
    bow.onAxis = (x) => {
      if (line.current) line.current.style.transform = `translate3d(${x}px,0,0)`
    }
  })

  const progress = useScrollProgress(root, (p) => {
    if (!stage.current) return
    stage.current.scroll = p
    stage.current.invalidate()
  })

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const ctx = gsap.context(() => {
      gsap.from('[data-word] > span', { yPercent: 105, duration: 0.8, ease: 'expo.out', stagger: 0.06 })
    }, root)
    return () => ctx.revert()
  }, [])

  return (
    <section ref={root} id="hero" className="relative h-[140svh] bg-sun motion-reduce:h-svh">
      <div className="graph-white sticky top-0 h-svh min-h-[540px] overflow-hidden">
        <div ref={line} aria-hidden className="absolute top-[13%] bottom-[31%] left-0 w-px bg-white" style={{ transform: 'translate3d(50vw,0,0)' }} />

        <div ref={host} className="absolute inset-0">
          {failed && <img src={`${import.meta.env.BASE_URL}bow.webp`} alt="" className="absolute top-[38%] left-1/2 w-[min(80vw,640px)] -translate-x-1/2 -translate-y-1/2" />}
        </div>

        <div className="pointer-events-none relative flex h-full flex-col justify-between px-5 pt-5 pb-8 sm:px-10 lg:px-14 lg:pb-5">
          <nav aria-label="Main" className="pointer-events-auto hidden justify-center text-lg lg:flex">
            {SECTIONS.map((s) => (
              <button key={s.id} type="button" onClick={() => scrollToSection(s.id)} className="link-line mx-4 py-2.5">
                {s.label}
              </button>
            ))}
            <a href={identity.resume} target="_blank" rel="noreferrer" className="ml-4 rounded-full bg-ink px-6 py-2.5 text-white transition-colors duration-200 hover:bg-hot">
              Resume
            </a>
          </nav>
          <p className="formula absolute top-[46%] right-14 hidden text-right leading-relaxed xl:block">
            x = 3u
            <br />
            y = r(u) cos v
            <br />
            z = ½ r(u) sin v
          </p>
          <div className="mt-auto flex flex-col text-center">
            <h1 className="flex flex-col justify-center gap-x-[0.1em] text-[min(25vw,18svh)] leading-[0.95] tracking-[-0.035em] lg:flex-row lg:text-[min(14.4vw,25svh)] lg:leading-[1.05]">
              {['Sonal', 'Gholap'].map((w) => (
                <span key={w} data-word className="-mr-[0.18em] block overflow-hidden pr-[0.3em] pl-[0.08em] pb-[0.2em] not-last:max-lg:-mb-[0.2em] lg:pb-[0.14em]">
                  <span className="block">{w}</span>
                </span>
              ))}
            </h1>
            <p className="mx-auto max-w-[20rem] text-lg leading-snug lg:absolute lg:top-[46%] lg:left-14 lg:max-w-[15rem] lg:text-left lg:text-xl">{hero.intro}</p>
          </div>
        </div>
      </div>
    </section>
  )
}
