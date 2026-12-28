import { useCallback, useEffect, useMemo, useRef, type PointerEvent } from 'react'
import { animate, useInView, useReducedMotion } from 'motion/react'
import { achievements, type Achievement } from '@/data/portfolioData'

type Point = readonly [number, number]
type Curve = { formula: string; end: number; at: (t: number) => [number, number] }
const { sin, cos, PI } = Math

// Each award names its curve in portfolioData.
const CURVES: Record<Achievement['curve'], Curve> = {
  knot: { formula: 'x = sin 3t, y = sin 4t', end: 2 * PI, at: (t) => [sin(3 * t), sin(4 * t)] },
  heart: { formula: 'x = 16 sin³t, y = 13 cos t − 5 cos 2t − 2 cos 3t − cos 4t', end: 2 * PI, at: (t) => [16 * sin(t) ** 3, 13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)] },
  flower: { formula: 'r = cos 5θ', end: PI, at: (t) => [cos(5 * t) * cos(t), cos(5 * t) * sin(t)] },
  star: { formula: 'x = 2 cos t + 5 cos ⅔t, y = 2 sin t − 5 sin ⅔t', end: 6 * PI, at: (t) => [2 * cos(t) + 5 * cos((2 * t) / 3), 2 * sin(t) - 5 * sin((2 * t) / 3)] },
}
const N = 480

function plot({ end, at }: Curve) {
  const raw = Array.from({ length: N + 1 }, (_, i) => at((i / N) * end))
  const xs = raw.map((p) => p[0])
  const ys = raw.map((p) => p[1])
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const k = 160 / Math.max(x1 - x0, y1 - y0)
  const pts = raw.map(([x, y]) => [100 + (x - (x0 + x1) / 2) * k, 100 - (y - (y0 + y1) / 2) * k] as const)
  // Space the points evenly along the line, so the pen and the ink stay together.
  const run = [0]
  for (let i = 1; i <= N; i++) run.push(run[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  let j = 1
  return pts.map((_, i) => {
    const want = (i / N) * run[N]
    while (j < N && run[j] < want) j++
    const f = (want - run[j - 1]) / (run[j] - run[j - 1])
    return [pts[j - 1][0] + (pts[j][0] - pts[j - 1][0]) * f, pts[j - 1][1] + (pts[j][1] - pts[j - 1][1]) * f] as const
  })
}

function Award({ item, curve }: { item: Achievement; curve: Curve }) {
  const ref = useRef<HTMLLIElement>(null)
  const pen = useRef<SVGCircleElement>(null)
  const line = useRef<SVGPathElement>(null)
  const pts = useMemo(() => plot(curve), [curve])
  const seen = useInView(ref, { once: true, amount: 0.35 })
  const reduced = useReducedMotion()
  const run = useRef<ReturnType<typeof animate> | null>(null)

  const movePen = useCallback(([x, y]: Point) => pen.current?.setAttribute('transform', `translate(${x} ${y})`), [])

  const play = useCallback(() => {
    const draw = (p: number) => {
      line.current?.setAttribute('stroke-dashoffset', String(1 - p))
      movePen(pts[Math.round(p * N)])
    }
    run.current?.stop()
    if (reduced) return draw(1)
    run.current = animate(0, 1, { duration: 0.95, ease: [0.45, 0, 0.2, 1], onUpdate: draw })
  }, [pts, reduced, movePen])

  useEffect(() => {
    if (seen) play()
    return () => run.current?.stop()
  }, [seen, play])

  // Once the curve is drawn, the dot slides along it to stay near the pointer.
  const follow = (e: PointerEvent<HTMLButtonElement>) => {
    if (run.current?.state === 'running') return
    const r = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - r.left) / r.width) * 200
    const y = ((e.clientY - r.top) / r.height) * 200
    movePen(pts.reduce((best, p) => (Math.hypot(p[0] - x, p[1] - y) < Math.hypot(best[0] - x, best[1] - y) ? p : best)))
  }

  return (
    <li ref={ref} className="grid items-center gap-6 sm:grid-cols-[minmax(0,13rem)_minmax(0,1fr)] sm:gap-9">
      <button type="button" onClick={play} onPointerMove={follow} aria-label={`Redraw the curve for ${item.title}`} className="block w-52 rounded-2xl transition-transform duration-200 active:scale-95 sm:w-full">
        <svg viewBox="0 0 200 200" className="block w-full" aria-hidden>
          <path d="M0 100h200M100 0v200" stroke="#45052a" strokeOpacity=".35" />
          <path ref={line} d={`M${pts.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}`} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1} fill="none" stroke="#ec0f72" strokeWidth="3.5" strokeLinejoin="round" />
          <circle ref={pen} r="6" fill="#ffd530" stroke="#45052a" strokeWidth="1.5" transform={`translate(${pts[0][0]} ${pts[0][1]})`} />
        </svg>
      </button>
      <div>
        <h3 className="text-3xl leading-tight tracking-[-0.01em] sm:text-4xl">{item.title}</h3>
        <p className="mt-3 text-lg leading-relaxed">{item.detail}</p>
        <p className="formula mt-3">{curve.formula}</p>
      </div>
    </li>
  )
}

export function Awards() {
  return (
    <section id="achievements" className="graph-pink relative bg-blush">
      <div className="shell py-24 lg:py-36">
        <h2 className="text-[clamp(2.4rem,5.600vw,5.4rem)] leading-[1.02] tracking-[-0.02em]">Awards, one curve each</h2>
        <ul className="mt-14 grid gap-14 lg:grid-cols-2 lg:gap-x-16 lg:gap-y-20">
          {achievements.map((a) => (
            <Award key={a.id} item={a} curve={CURVES[a.curve]} />
          ))}
        </ul>
      </div>
    </section>
  )
}
