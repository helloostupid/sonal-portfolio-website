import { useEffect, useRef, useState } from 'react'
import { Check, Copy, Download } from 'lucide-react'
import { contact, identity } from '@/data/portfolioData'
import { gsap } from '@/lib/lenis'

/** A sine wave you can pluck: it swells near the pointer and settles again. */
function Wave() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let w = 0
    let h = 0
    let visible = false
    let energy = 0
    let px = 0
    let tx = 0

    const draw = (time: number, delta: number) => {
      if (!visible || !w) return
      const dt = Math.min(delta / 1000, 0.05)
      energy *= Math.exp(-1.7 * dt)
      px += (tx - px) * (1 - Math.exp(-9 * dt))
      ctx.clearRect(0, 0, w, h)
      ctx.strokeStyle = '#ffd530'
      ctx.lineWidth = Math.max(5, w * 0.006)
      ctx.lineJoin = 'round'
      ctx.beginPath()
      for (let x = -10; x <= w + 10; x += 5) {
        const near = Math.exp(-(((x - px) / (w * 0.14)) ** 2))
        const y = h / 2 + Math.sin(x * 0.011 - time * 1.4) * h * 0.13 + near * energy * Math.sin((x - px) * 0.035 - time * 13) * h * 0.32
        ctx.lineTo(x, y)
      }
      ctx.stroke()
    }
    const ro = new ResizeObserver(() => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = canvas.clientWidth
      h = canvas.clientHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      px = tx = w / 2
      if (reduced) {
        visible = true
        draw(0, 0)
      }
    })
    ro.observe(canvas)
    if (reduced) return () => ro.disconnect()

    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting))
    io.observe(canvas)
    const move = (e: PointerEvent) => {
      tx = e.clientX - canvas.getBoundingClientRect().left
      energy = Math.min(1, energy + Math.abs(e.movementX) * 0.012 + 0.02)
    }
    const area = canvas.parentElement!
    area.addEventListener('pointermove', move, { passive: true })
    gsap.ticker.add(draw)
    return () => {
      ro.disconnect()
      io.disconnect()
      area.removeEventListener('pointermove', move)
      gsap.ticker.remove(draw)
    }
  }, [])
  return <canvas ref={ref} aria-hidden className="absolute inset-x-0 top-[46%] h-[34%] max-sm:top-[42%] max-sm:h-[24%] w-full" />
}

export function Contact() {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(identity.email)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // The address is on screen and is a mailto link, so there is nothing else to do.
    }
  }
  return (
    <section id="contact" className="graph-white relative flex min-h-svh flex-col justify-between overflow-hidden bg-pink">
      <Wave />
      <div className="shell relative w-full pt-24 lg:pt-32">
        <h2 className="text-[clamp(2.9rem,7.4vw,7.4rem)] leading-[0.98] tracking-[-0.025em]">{contact.title}</h2>
        <p className="mt-6 max-w-lg text-xl leading-relaxed">{contact.note}</p>
      </div>
      <div className="shell relative w-full pt-40 pb-24 lg:pb-14">
        <div className="flex items-center gap-2 sm:gap-5">
          <a href={`mailto:${identity.email}`} className="link-line min-w-0 font-display text-[clamp(1.3rem,4.2vw,4.2rem)] leading-tight tracking-[-0.01em]">
            {identity.email}
          </a>
          <button type="button" onClick={copy} aria-label="Copy email address" className="relative grid size-11 shrink-0 place-items-center rounded-full transition-colors duration-200 hover:bg-ink hover:text-white sm:size-14">
            {copied ? <Check className="size-5 sm:size-7" /> : <Copy className="size-5 sm:size-7" />}
            <span role="status" className="pointer-events-none absolute bottom-full mb-1 text-base text-ink">
              {copied && 'Copied'}
            </span>
          </button>
        </div>
        <div className="mt-7 flex flex-wrap gap-3 text-lg">
          <span className="inline-flex min-h-12 items-center rounded-full bg-ink text-white">
            <a href={identity.resume} target="_blank" rel="noreferrer" className="inline-flex min-h-12 items-center rounded-l-full pr-3 pl-6">
              Resume
            </a>
            <a href={identity.resume} download="Sonal-Gholap-Resume.pdf" aria-label="Download resume" className="grid size-12 place-items-center rounded-r-full border-l border-white/30 transition-colors duration-200 hover:bg-hot">
              <Download className="size-5" />
            </a>
          </span>
          <a href={identity.github} target="_blank" rel="noreferrer" className="inline-flex min-h-12 items-center rounded-full border-2 border-ink px-6">
            GitHub
          </a>
          <a href={identity.linkedin} target="_blank" rel="noreferrer" className="inline-flex min-h-12 items-center rounded-full border-2 border-ink px-6">
            LinkedIn
          </a>
        </div>
      </div>
    </section>
  )
}
