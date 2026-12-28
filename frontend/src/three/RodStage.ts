import * as THREE from 'three'
import { Stage, damp } from './stage'
import { beadGeometry, gloss, palette } from './materials'

const SPACING = 1.52
const COLORS = [palette.blush, palette.yellow, palette.white, palette.hot, palette.yellow, palette.blush, palette.hot, palette.white, palette.yellow]
/** Beads before the first project, so the rod never looks empty. */
const LEAD = 3
/** On laptops the canvas reaches this far above the screen, so beads rise over the wave uncut. Matches `lg:-top-[45%]`. */
const ABOVE = 0.45
/** Where the slanted rod ends. Only two beads fit between here and the first project. */
const TOP = 4.15

/** Oversized beads on a rod: slanted on wide screens, lying across the top on phones. `index` (a float) says which one is centred. */
export class RodStage extends Stage {
  private readonly rod = new THREE.Group()
  private readonly beads: THREE.Mesh[] = []
  private readonly pole: THREE.Mesh
  private readonly tip: THREE.Mesh
  private at = 0
  private lying = false
  index = 0

  constructor(host: HTMLElement) {
    super(host, 30)
    this.pole = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 40, 32), gloss(palette.white))
    this.tip = new THREE.Mesh(new THREE.SphereGeometry(0.24, 32, 24), gloss(palette.hot))
    this.tip.position.y = TOP
    this.rod.add(this.pole, this.tip)
    const geo = beadGeometry(1.25, 0.72, 0.13)
    COLORS.forEach((c) => {
      const m = new THREE.Mesh(geo, gloss(c))
      this.beads.push(m)
      this.rod.add(m)
    })
    this.scene.add(this.rod)
    this.start()
  }

  protected layout(aspect: number) {
    this.lying = window.innerWidth < 1024 || aspect > 1.8
    // Lying down, the rod runs off both sides. Slanted, it has a visible top end.
    this.pole.position.y = this.lying ? 0 : TOP - 20
    this.tip.visible = !this.lying
    const extra = this.lying ? 0 : ABOVE
    const base = this.lying ? 3.35 : aspect * (1 + extra) > 0.75 ? 4.9 : 6.2
    const visH = base * (1 + extra)
    const up = (base * extra) / 2
    const dist = visH / 2 / Math.tan(THREE.MathUtils.degToRad(15))
    this.camera.position.set(0, up, dist)
    this.camera.lookAt(0, up, 0)
    this.rod.rotation.z = this.lying ? Math.PI / 2 - 0.08 : 0.32
  }

  protected update(dt: number, time: number) {
    this.at = damp(this.at, this.index, 13, dt)
    this.rod.rotation.z = damp(this.rod.rotation.z, this.lying ? Math.PI / 2 - 0.08 : 0.32 + this.pointer.x * 0.07, 8, dt)
    this.rod.rotation.x = damp(this.rod.rotation.x, 0.3 - this.pointer.y * 0.12, 8, dt)
    this.beads.forEach((b, i) => {
      const off = i - LEAD - this.at
      // Neighbours slide apart around the bead in focus.
      b.position.y = -(off * SPACING + Math.tanh(off * 2.4) * 0.3)
      const near = Math.max(0, 1 - Math.abs(off))
      const fits = this.lying ? 1 : Math.min(1, Math.max(0, (off + 2.8) / 0.5))
      b.visible = fits > 0
      b.scale.setScalar((0.94 + near * 0.16) * Math.max(fits, 0.001))
      b.rotation.y = this.at * 2 + time * 0.2
    })
  }
}
