import { useRef } from 'react'
import { motion, useReducedMotion, useScroll, useSpring, useTransform, useVelocity } from 'motion/react'

const PERIOD = 560
const LENGTH = PERIOD * 9
const AMP = 40

function sine(mid: number) {
  let d = ''
  for (let x = 0; x <= LENGTH; x += 8) d += `${x ? 'L' : 'M'}${x} ${(mid + Math.sin((x / PERIOD) * Math.PI * 2) * AMP).toFixed(1)}`
  return d
}
const EDGE = `${sine(66)}V0H0Z`
const LINE = sine(92)

/**
 * Yellow ends in a sine wave: under the hero, or flipped at the bottom of a
 * section that leads into yellow. Scrolling slides it sideways and
 * swells it a little, using transforms only.
 */
export function WaveEdge({ side = 'top' }: { side?: 'top' | 'bottom' }) {
  const ref = useRef<HTMLDivElement>(null)
  const still = useReducedMotion()
  const { scrollY, scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const glide = useSpring(scrollYProgress, { stiffness: 90, damping: 24 })
  const speed = useSpring(useVelocity(scrollY), { stiffness: 120, damping: 22 })
  const swell = useTransform(speed, [-2400, 0, 2400], [1.5, 1, 1.5])
  const edgeX = useTransform(glide, [0, 1], [0, -PERIOD])
  const lineX = useTransform(glide, [0, 1], [0, -PERIOD * 1.07])

  return (
    <div ref={ref} aria-hidden className={`pointer-events-none absolute inset-x-0 h-[210px] overflow-hidden ${side === 'top' ? '-top-px' : '-bottom-px -scale-y-100'}`}>
      <div className="origin-top-left max-sm:scale-[0.62]">
        <motion.svg width={LENGTH} height={210} className="block max-w-none" style={still ? undefined : { scaleY: swell, originY: 0 }}>
          <motion.path d={EDGE} fill="#ffd530" style={still ? undefined : { x: edgeX }} />
          <motion.path d={LINE} fill="none" stroke="#ff3d94" strokeWidth="4" style={still ? undefined : { x: lineX }} />
        </motion.svg>
      </div>
    </div>
  )
}
