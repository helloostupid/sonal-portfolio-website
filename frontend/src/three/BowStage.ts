import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { gsap } from '@/lib/lenis'
import { Stage, clamp, damp } from './stage'
import { gloss, palette } from './materials'

type Surface = (u: number, v: number, out: THREE.Vector3) => THREE.Vector3
const TAU = Math.PI * 2

// The same formula that is printed on the page, plus a small cos(7v) pleat.
// u is spaced by a sine so the rounded end gets enough points.
const lobe: Surface = (s, v, out) => {
  const u = Math.sin((s * Math.PI) / 2)
  const r = (0.25 + 1.35 * u) * Math.sqrt(Math.max(0, 1 - u ** 6)) * (1 + 0.07 * Math.cos(7 * v) * (1 - u * 0.45))
  return out.set(3 * u, r * Math.cos(v), 0.5 * r * Math.sin(v))
}

const tail: Surface = (u, v, out) => {
  const w = 0.22 + 0.5 * u
  return out.set(
    w * Math.cos(v) + 1.5 * u + 0.12 * Math.sin(u * 6),
    -3.1 * u + 0.18 * Math.cos(v) * u * 1.6,
    0.13 * Math.sin(v) * (1 - 0.2 * u) + 0.35 * Math.sin(u * 5),
  )
}

function solid(f: Surface, n: number, m: number) {
  const pos: number[] = []
  const idx: number[] = []
  const p = new THREE.Vector3()
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j <= m; j++) {
      f(i / n, (j / m) * TAU, p)
      pos.push(p.x, p.y, p.z)
    }
  }
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      const a = i * (m + 1) + j
      const b = a + m + 1
      idx.push(a, b, a + 1, b, b + 1, a + 1)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

/** Grid lines of a surface as thin tubes, merged into one draw call. */
function grid(f: Surface, rings: number, spokes: number, radius: number) {
  const tubes: THREE.BufferGeometry[] = []
  const p = new THREE.Vector3()
  const add = (pts: THREE.Vector3[], segs: number) =>
    tubes.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), segs, radius, 5))
  for (let i = 1; i <= rings; i++) {
    const pts = Array.from({ length: 57 }, (_, j) => f((i / rings) * 0.985, (j / 56) * TAU, p).clone())
    add(pts, 84)
  }
  for (let j = 0; j < spokes; j++) {
    const pts = Array.from({ length: 41 }, (_, i) => f(i / 40, (j / spokes) * TAU, p).clone())
    add(pts, 60)
  }
  const merged = mergeGeometries(tubes)
  tubes.forEach((t) => t.dispose())
  return merged
}

export class BowStage extends Stage {
  private readonly bow = new THREE.Group()
  private readonly lobes: THREE.Group[] = []
  private readonly tails: THREE.Group[] = []
  private readonly knot: THREE.Mesh
  // Glossy skin is kept left of the axis, grid lines right of it.
  private readonly keepLeft = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0)
  private readonly keepRight = new THREE.Plane(new THREE.Vector3(1, 0, 0), 0)
  private readonly anim = { puff: 0, drop: 0, knot: 0, squish: 0 }
  private readonly intro: gsap.core.Timeline
  private halfW = 1
  private halfH = 1
  private cut = 0
  private lift = 0
  /** 0..1 as the hero scrolls away. */
  scroll = 0
  /** Screen x of the cut, in px. */
  onAxis: (x: number) => void = () => {}

  constructor(host: HTMLElement) {
    super(host, 28)
    this.renderer.localClippingEnabled = true

    const skin = gloss(palette.pink, { side: THREE.DoubleSide, roughness: 0.2, clippingPlanes: [this.keepLeft] })
    const wire = new THREE.MeshBasicMaterial({ color: palette.hot, clippingPlanes: [this.keepRight] })
    const parts = {
      lobe: [new THREE.Mesh(solid(lobe, 100, 168), skin), new THREE.Mesh(grid(lobe, 17, 28, 0.016), wire)],
      tail: [new THREE.Mesh(solid(tail, 72, 56), skin), new THREE.Mesh(grid(tail, 16, 14, 0.016), wire)],
    }
    for (const side of [1, -1]) {
      const l = new THREE.Group()
      parts.lobe.forEach((m) => l.add(m.clone()))
      l.rotation.set(0, side === 1 ? 0 : Math.PI, 0.16)
      l.rotation.order = 'YXZ'
      this.lobes.push(l)
      const t = new THREE.Group()
      parts.tail.forEach((m) => t.add(m.clone()))
      t.position.set(0, -0.1, -0.1)
      t.userData.side = side
      this.tails.push(t)
      this.bow.add(l, t)
    }
    this.knot = new THREE.Mesh(new THREE.SphereGeometry(0.62, 56, 40), gloss(palette.yellow))
    this.knot.position.z = 0.12
    this.bow.add(this.knot)
    this.scene.add(this.bow)

    // Starts as a flat line lying on the x-axis, then takes a breath.
    this.intro = gsap
      .timeline({ delay: 0.05 })
      .to(this.anim, { knot: 1, duration: 0.7, ease: 'elastic.out(1, 0.6)' }, 0)
      .to(this.anim, { puff: 1, duration: 1.15, ease: 'elastic.out(1, 0.5)' }, 0.1)
      .to(this.anim, { drop: 1, duration: 0.95, ease: 'elastic.out(1, 0.7)' }, 0.25)
    if (this.reduced) this.intro.progress(1)

    host.addEventListener('click', this.squish)
    this.start()
  }

  private readonly squish = () => {
    if (this.reduced) return
    gsap.fromTo(this.anim, { squish: 1 }, { squish: 0, duration: 1, ease: 'elastic.out(1.2, 0.28)', overwrite: 'auto' })
  }

  protected layout(aspect: number) {
    // The bow sits in the upper two thirds; the name has the rest to itself.
    const visH = Math.max(8.4, 7.4 / aspect)
    this.halfW = (visH * aspect) / 2
    this.halfH = visH / 2
    this.camera.position.set(0, 0, this.halfH / Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)))
    this.camera.lookAt(0, 0, 0)
    this.lift = aspect > 1 ? 1.6 : 0.8 + this.halfH * 0.27
  }

  protected update(dt: number, time: number) {
    const { puff, drop, knot, squish } = this.anim
    const s = this.scroll
    // Pointer moves the cut on desktop; scrolling always finishes the solid bow.
    const free = this.pointer.inside ? this.pointer.x * this.halfW : 0
    const target = THREE.MathUtils.lerp(free, this.halfW * 1.05, clamp(s * 1.7))
    this.cut = damp(this.cut, target, 20, dt)
    this.keepLeft.constant = this.cut
    this.keepRight.constant = -this.cut

    const breathe = this.reduced ? 0 : Math.sin(time * 1.6) * 0.018
    const fat = Math.max(0.012, puff) * (1 + breathe + squish * 0.22)
    this.lobes.forEach((l) => l.scale.set(Math.max(0.2, puff) * (1 - squish * 0.14), fat, fat))
    this.tails.forEach((t) => {
      const d = Math.max(0.001, drop)
      t.scale.set(t.userData.side * d, d * (1 - squish * 0.1), 1)
      t.rotation.z = this.reduced ? 0 : t.userData.side * Math.sin(time * 1.1) * 0.025
    })
    this.knot.scale.set(0.88, 1.08, 1.1).multiplyScalar(Math.max(0.001, knot * (1 + squish * 0.12)))

    const b = this.bow
    b.position.y = this.lift
    b.rotation.y = damp(b.rotation.y, this.pointer.x * 0.2 + s * 0.4, 9, dt)
    b.rotation.x = damp(b.rotation.x, -this.pointer.y * 0.14, 9, dt)
    b.scale.setScalar(1 + s * 0.12)

    this.onAxis((this.cut / this.halfW / 2 + 0.5) * this.width)
  }

  override dispose() {
    this.host.removeEventListener('click', this.squish)
    this.intro.kill()
    gsap.killTweensOf(this.anim)
    super.dispose()
  }
}
