import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Stage, damp } from './stage'
import { beadGeometry, gloss, palette } from './materials'

const RODS = 4
const GAP = 1.24
const H = 5.1
const BAR = H / 2 - 1.55
const STEP = 0.6

interface Bead {
  mesh: THREE.Mesh
  rod: number
  /** -1 is the five-bead above the bar; 0..3 are the one-beads from the bar down. */
  slot: number
  v: number
  wait: number
  target: number
}

const restY = (slot: number, on: boolean) => {
  if (slot < 0) return on ? BAR + 0.42 : H / 2 - 0.52
  return on ? BAR - 0.42 - slot * STEP : -H / 2 + 0.52 + (3 - slot) * STEP
}

/** A working four-rod soroban. Click a bead, or set a number and watch it count. */
export class AbacusStage extends Stage {
  private readonly frame = new THREE.Group()
  private readonly beads: Bead[] = []
  private readonly ray = new THREE.Raycaster()
  private digits = [0, 0, 0, 0]
  scroll = 0
  onChange: (n: number) => void = () => {}
  onKnock: () => void = () => {}

  constructor(host: HTMLElement) {
    super(host, 24)
    const w = RODS * GAP + 0.3
    const yellow = gloss(palette.yellow)
    const box = (bw: number, bh: number, bd: number, x: number, y: number, r: number) => {
      const m = new THREE.Mesh(new RoundedBoxGeometry(bw, bh, bd, 5, r), yellow)
      m.position.set(x, y, 0)
      this.frame.add(m)
    }
    box(w + 0.84, 0.46, 0.8, 0, H / 2, 0.2)
    box(w + 0.84, 0.46, 0.8, 0, -H / 2, 0.2)
    box(0.46, H + 0.46, 0.8, -w / 2 - 0.19, 0, 0.2)
    box(0.46, H + 0.46, 0.8, w / 2 + 0.19, 0, 0.2)
    box(w, 0.2, 0.62, 0, BAR, 0.08)

    const rodGeo = new THREE.CylinderGeometry(0.06, 0.06, H, 20)
    const rodMat = gloss(palette.white)
    const geo = beadGeometry(0.56, 0.29)
    const pink = gloss(palette.hot)
    const white = gloss(palette.white)
    for (let rod = 0; rod < RODS; rod++) {
      const x = (rod - (RODS - 1) / 2) * GAP
      const r = new THREE.Mesh(rodGeo, rodMat)
      r.position.x = x
      this.frame.add(r)
      for (let slot = -1; slot < 4; slot++) {
        const mesh = new THREE.Mesh(geo, slot < 0 ? white : pink)
        const y = restY(slot, false)
        mesh.position.set(x, y, 0)
        this.frame.add(mesh)
        this.beads.push({ mesh, rod, slot, v: 0, wait: 0, target: y })
      }
    }
    this.scene.add(this.frame)
    host.addEventListener('click', this.onClick)
    host.addEventListener('pointermove', this.onHover, { passive: true })
    this.start()
  }

  private hit(e: MouseEvent) {
    const r = this.host.getBoundingClientRect()
    const at = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1))
    this.ray.setFromCamera(at, this.camera)
    const found = this.ray.intersectObjects(this.beads.map((b) => b.mesh), false)[0]
    return found && this.beads.find((b) => b.mesh === found.object)
  }

  private readonly onHover = (e: PointerEvent) => {
    this.host.style.cursor = this.hit(e) ? 'pointer' : ''
  }

  private readonly onClick = (e: MouseEvent) => {
    const bead = this.hit(e)
    if (!bead) return
    const d = this.digits[bead.rod]
    const five = d >= 5
    const ones = d % 5
    const next = [...this.digits]
    if (bead.slot < 0) next[bead.rod] = five ? d - 5 : d + 5
    else next[bead.rod] = (five ? 5 : 0) + (bead.slot < ones ? bead.slot : bead.slot + 1)
    this.apply(next, 0)
    this.onKnock()
    this.onChange(Number(next.join('')))
  }

  set(n: number) {
    this.apply(String(n).padStart(RODS, '0').slice(-RODS).split('').map(Number), 0.045)
  }

  private apply(digits: number[], stagger: number) {
    this.digits = digits
    for (const b of this.beads) {
      const d = digits[b.rod]
      const target = restY(b.slot, b.slot < 0 ? d >= 5 : b.slot < d % 5)
      if (target !== b.target) b.wait = b.rod * stagger
      b.target = target
    }
    this.invalidate()
  }

  protected layout(aspect: number) {
    const visH = Math.max(7.6, 7.4 / aspect)
    const dist = visH / 2 / Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2))
    this.camera.position.set(0, 0.8, dist)
    this.camera.lookAt(0, 0, 0)
  }

  protected update(dt: number) {
    const f = this.frame
    f.rotation.y = damp(f.rotation.y, -0.3 + this.pointer.x * 0.2 + this.scroll * 0.45, 9, dt)
    f.rotation.x = damp(f.rotation.x, 0.06 - this.pointer.y * 0.1, 9, dt)
    f.rotation.z = 0.035
    // Sits a little high, leaving room for the number underneath.
    f.position.y = 0.38

    for (const b of this.beads) {
      const p = b.mesh.position
      if (this.reduced) {
        p.y = b.target
        continue
      }
      if (b.wait > 0) {
        b.wait -= dt
        continue
      }
      // Two half steps keep the spring steady when a frame runs long.
      for (let i = 0; i < 2; i++) {
        b.v += ((b.target - p.y) * 760 - b.v * 40) * (dt / 2)
        p.y += b.v * (dt / 2)
      }
    }
  }

  override dispose() {
    this.host.removeEventListener('click', this.onClick)
    this.host.removeEventListener('pointermove', this.onHover)
    super.dispose()
  }
}
