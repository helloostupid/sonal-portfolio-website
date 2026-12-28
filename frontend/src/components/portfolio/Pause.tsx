import { WaveEdge } from './WaveEdge'

/** A quiet white breath between the striped work graph and the yellow projects page. */
export function Pause() {
  return (
    <section className="graph-blush relative bg-white">
      <div className="shell pt-24 pb-52 sm:pt-28 lg:pt-36 lg:pb-[50svh]">
        <p className="max-w-[56rem] text-[clamp(2.3rem,5.2vw,5rem)] leading-[1.08] font-light tracking-[-0.03em] text-balance">And a few things I built because I was curious.</p>
      </div>
      <WaveEdge side="bottom" />
    </section>
  )
}
