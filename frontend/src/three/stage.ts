import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { gsap } from '@/lib/lenis'

/** Frame-rate independent easing towards a target. */
export const damp = (from: number, to: number, speed: number, dt: number) =>
  from + (to - from) * (1 - Math.exp(-speed * dt))

export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))

/**
 * One transparent WebGL canvas that fills its host element.
 * It draws only while the host is on screen, shares GSAP's ticker with Lenis
 * (so scroll and 3D always land in the same frame), and lowers its own
 * resolution if the device cannot keep up.
 */
export abstract class Stage {
  readonly renderer: THREE.WebGLRenderer
  readonly scene = new THREE.Scene()
  readonly camera: THREE.PerspectiveCamera
  /** Pointer in -1..1 over the host; eases back to 0,0 when it leaves. */
  readonly pointer = { x: 0, y: 0, inside: false }
  width = 1
  height = 1
  protected readonly host: HTMLElement
  protected readonly reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  private visible = false
  private dirty = true
  private ready = false
  private disposed = false
  private slowFrames = 0
  private dpr = Math.min(window.devicePixelRatio || 1, 1.5)
  private readonly io: IntersectionObserver
  private readonly ro: ResizeObserver
  private readonly abort = new AbortController()

  constructor(host: HTMLElement, fov = 30) {
    this.host = host
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(this.dpr)
    this.renderer.toneMapping = THREE.NoToneMapping
    const canvas = this.renderer.domElement
    canvas.setAttribute('aria-hidden', 'true')
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'
    host.append(canvas)

    this.camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 100)

    const pmrem = new THREE.PMREMGenerator(this.renderer)
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture
    this.scene.environmentIntensity = 0.6
    pmrem.dispose()
    this.scene.add(new THREE.HemisphereLight('#fff4f8', '#ffb0cf', 1.15))
    const sun = new THREE.DirectionalLight('#fff6ee', 1.7)
    sun.position.set(-5, 8, 11)
    this.scene.add(sun)

    const { signal } = this.abort
    host.addEventListener(
      'pointermove',
      (e) => {
        const r = host.getBoundingClientRect()
        this.pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1
        this.pointer.y = -(((e.clientY - r.top) / r.height) * 2 - 1)
        this.pointer.inside = true
        this.invalidate()
      },
      { passive: true, signal },
    )
    host.addEventListener(
      'pointerleave',
      () => {
        this.pointer.x = this.pointer.y = 0
        this.pointer.inside = false
        this.invalidate()
      },
      { signal },
    )

    this.io = new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting
      this.invalidate()
    })
    this.ro = new ResizeObserver(() => this.resize())
  }

  /** Call once from the subclass, after its objects exist. */
  protected start() {
    this.resize()
    this.io.observe(this.host)
    this.ro.observe(this.host)
    gsap.ticker.add(this.tick)
    // Build shaders off the main thread, then draw once while still off screen,
    // so nothing has to be uploaded in the middle of a scroll.
    void this.renderer.compileAsync(this.scene, this.camera).then(() => {
      if (this.disposed) return
      this.update(0.001, 0)
      this.renderer.render(this.scene, this.camera)
      this.ready = true
      this.invalidate()
    })
  }

  invalidate() {
    this.dirty = true
  }

  protected abstract layout(aspect: number): void
  protected abstract update(dt: number, time: number): void

  private resize() {
    this.width = Math.max(1, this.host.clientWidth)
    this.height = Math.max(1, this.host.clientHeight)
    this.renderer.setSize(this.width, this.height, false)
    this.camera.aspect = this.width / this.height
    this.layout(this.camera.aspect)
    this.camera.updateProjectionMatrix()
    this.camera.updateMatrixWorld()
    this.invalidate()
  }

  private readonly tick = (time: number, deltaMs: number) => {
    if (!this.visible || !this.ready) return
    if (this.reduced) {
      // No loop: jump straight to the settled picture whenever something changed.
      if (!this.dirty) return
      this.dirty = false
      this.update(100, 0)
      this.renderer.render(this.scene, this.camera)
      return
    }
    this.update(Math.min(deltaMs / 1000, 0.05), time)
    this.renderer.render(this.scene, this.camera)

    this.slowFrames = deltaMs > 21 ? this.slowFrames + 1 : Math.max(0, this.slowFrames - 1)
    if (this.slowFrames > 14 && this.dpr > 1) {
      this.dpr = Math.max(1, this.dpr - 0.25)
      this.slowFrames = 0
      this.renderer.setPixelRatio(this.dpr)
      this.resize()
    }
  }

  dispose() {
    this.disposed = true
    gsap.ticker.remove(this.tick)
    this.io.disconnect()
    this.ro.disconnect()
    this.abort.abort()
    this.scene.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose()
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) m.dispose()
      }
    })
    this.scene.environment?.dispose()
    this.renderer.dispose()
    this.renderer.forceContextLoss()
    this.renderer.domElement.remove()
  }
}
