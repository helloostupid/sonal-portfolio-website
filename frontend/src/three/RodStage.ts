import * as THREE from 'three'
import { Stage, damp } from './stage'
import { beadGeometry, gloss, palette } from './materials'

const SPACING = 1.52
const COLORS = [palette.blush, palette.yellow, palette.white, palette.hot, palette.yellow, palette.blush, palette.hot, palette.white, palette.yellow]
/** Beads before the first project, so the rod never looks empty. */
const LEAD = 3

/** Oversized beads on a rod: slanted on wide screens, lying across the top on phones. `index` (a float) says which one is centred. */
export class RodStage extends Stage {
  private readonly rod = new THREE.Group()
  private readonly beads: THREE.Mesh[] = []
  private at = 0
  private lying = false
  index = 0

  constructor(host: HTMLElement) {
    super(host, 30)
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 40, 32), gloss(palette.white))
    this.rod.add(pole)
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
    const visH = this.lying ? 3.35 : aspect > 0.75 ? 4.9 : 5.6
    const dist = visH / 2 / Math.tan(THREE.MathUtils.degToRad(15))
    this.camera.position.set(0, 0, dist)
    this.camera.lookAt(0, 0, 0)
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
      b.scale.setScalar(0.94 + near * 0.16)
      b.rotation.y = this.at * 2 + time * 0.2
    })
  }
}
