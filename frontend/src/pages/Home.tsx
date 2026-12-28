import { useEffect } from 'react'
import { MotionConfig } from 'motion/react'
import { ScrollTrigger, useLenis } from '@/lib/lenis'
import { BeadNav } from '@/components/portfolio/BeadNav'
import { Hero } from '@/components/portfolio/Hero'
import { About } from '@/components/portfolio/About'
import { Work } from '@/components/portfolio/Work'
import { Pause } from '@/components/portfolio/Pause'
import { Projects } from '@/components/portfolio/Projects'
import { Education } from '@/components/portfolio/Education'
import { Awards } from '@/components/portfolio/Awards'
import { Contact } from '@/components/portfolio/Contact'

export default function Home() {
  useLenis(true)
  // Text reflows once the font arrives, so measure the scroll scenes again.
  useEffect(() => void document.fonts.ready.then(() => ScrollTrigger.refresh()), [])

  return (
    <MotionConfig reducedMotion="user">
      <main>
        <Hero />
        <About />
        <Work />
        <Pause />
        <Projects />
        <Education />
        <Awards />
        <Contact />
      </main>
      <BeadNav />
    </MotionConfig>
  )
}
