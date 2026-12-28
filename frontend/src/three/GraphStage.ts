import * as THREE from 'three'
import { Stage, clamp, damp } from './stage'

export interface Peak {
  x: number
  z: number
  height: number
  width: number
}

export const PEAKS: Peak[] = [
  { x: -5, z: 0, height: 1.7, width: 3 },
  { x: 0, z: -0.3, height: 2.5, width: 3 },
  { x: 5, z: -0.6, height: 3.4, width: 3.4 },
]

const HEIGHT_GLSL = /* glsl */ `
uniform vec3 uRise;
uniform vec3 uTouch;
uniform float uTime;
float heightAt(vec2 p) {
  float h = 0.18 * sin(p.x * 1.3 + uTime * 0.7) * cos(p.y + uTime * 0.45);
${PEAKS.map(
  (p, i) =>
    `  h += uRise[${i}] * ${p.height.toFixed(2)} * exp(-(pow(p.x - ${p.x.toFixed(2)}, 2.0) + pow(p.y - ${p.z.toFixed(2)}, 2.0)) / ${p.width.toFixed(2)});`,
).join('\n')}
  float d = distance(p, uTouch.xy);
  h += uTouch.z * 0.34 * cos(d * 3.4 - uTime * 5.0) * exp(-d * d * 0.35);
  return h;
}`

function stripes(anisotropy: number) {
  const c = document.createElement('canvas')
  c.width = 4
  c.height = 256
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#ff5fa8'
  ctx.fillRect(0, 0, 4, 256)
  ctx.fillStyle = '#ffd02e'
  ctx.fillRect(0, 0, 4, 128)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(1, 13)
  t.anisotropy = anisotropy
  return t
}

/** z = f(x, y) with one peak per job. The surface is bent in the vertex shader. */
export class GraphStage extends Stage {
  private readonly uniforms = {
    uRise: { value: new THREE.Vector3() },
    uTouch: { value: new THREE.Vector3(0, 0, 0) },
    uTime: { value: 0 },
  }
  private readonly ray = new THREE.Raycaster()
  private readonly floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.4)
  private readonly tmp = new THREE.Vector3()
  private readonly ndc = new THREE.Vector2()
  private readonly texture: THREE.Texture
  private wide = true
  private camX = 0
  /** 0..1 through the pinned section. */
  progress = 0
  private reached = 0
  private readonly summits = PEAKS.map(() => ({ x: 0, y: 0 }))
  onPick: (i: number) => void = () => {}
  /** Screen position of each summit. */
  onPeaks: (p: { x: number; y: number }[]) => void = () => {}

  constructor(host: HTMLElement) {
    super(host, 32)
    const geo = new THREE.PlaneGeometry(40, 12, 300, 110)
    geo.rotateX(-Math.PI / 2)
    this.texture = stripes(this.renderer.capabilities.getMaxAnisotropy())
    const mat = new THREE.MeshPhysicalMaterial({
      map: this.texture,
      roughness: 0.3,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      envMapIntensity: 0.75,
      side: THREE.DoubleSide,
    })
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.uniforms)
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\n${HEIGHT_GLSL}`)
        .replace(
          '#include <beginnormal_vertex>',
          /* glsl */ `
          float hC = heightAt(position.xz);
          float hX = heightAt(position.xz + vec2(0.03, 0.0));
          float hZ = heightAt(position.xz + vec2(0.0, 0.03));
          vec3 objectNormal = normalize(vec3(hC - hX, 0.03, hC - hZ));`,
        )
        .replace('#include <begin_vertex>', 'vec3 transformed = position + vec3(0.0, hC, 0.0);')
    }
    const mesh = new THREE.Mesh(geo, mat)
    mesh.position.y = -1
    mesh.frustumCulled = false
    this.scene.add(mesh)
    host.addEventListener('click', this.click)
    host.addEventListener('pointermove', this.hover, { passive: true })
    this.start()
  }

  /** The job whose hill is under this point, if any. */
  private at(e: MouseEvent) {
    const r = this.host.getBoundingClientRect()
    const x = e.clientX - r.left
    const y = e.clientY - r.top
    const reach = Math.abs(this.summits[1].x - this.summits[0].x) * 0.42
    return this.summits.findIndex((s) => Math.abs(s.x - x) < reach && y > s.y - 12 && y < s.y + this.height * 0.45)
  }

  private readonly click = (e: MouseEvent) => {
    const i = this.at(e)
    if (i >= 0) this.onPick(i)
  }

  private readonly hover = (e: PointerEvent) => {
    this.host.style.cursor = this.at(e) >= 0 ? 'pointer' : ''
  }

  protected layout(aspect: number) {
    this.wide = aspect > 1.4
  }

  protected update(dt: number, time: number) {
    const u = this.uniforms
    u.uTime.value = time
    const p = this.progress
    this.reached = Math.max(this.reached, p)
    PEAKS.forEach((_, i) => {
      const from = i * 0.32 - 0.12
      const t = this.reduced ? 1 : clamp((this.reached - from) / 0.24)
      // Jobs not reached yet are low hills, so they can still be seen and clicked.
      u.uRise.value.setComponent(i, 0.34 + 0.66 * t * t * (3 - 2 * t))
    })

    // Wide screens drift along the ridge; narrow ones follow one peak at a time.
    const want = this.wide ? THREE.MathUtils.lerp(-1.3, 1.3, p) : THREE.MathUtils.lerp(-5, 5, clamp((p - 0.08) / 0.72))
    this.camX = damp(this.camX, want, 10, dt)
    if (this.wide) {
      const back = Math.max(15, 15 * (1.9 / this.camera.aspect))
      this.camera.position.set(this.camX, 6.2 * (back / 15), back)
      this.camera.lookAt(this.camX * 0.35, 1, 0)
    } else {
      this.camera.position.set(this.camX, 6, 13.5)
      this.camera.lookAt(this.camX, 0.7, 0)
    }
    this.camera.updateMatrixWorld()

    if (this.pointer.inside && !this.reduced) {
      this.ndc.set(this.pointer.x, this.pointer.y)
      this.ray.setFromCamera(this.ndc, this.camera)
      if (this.ray.ray.intersectPlane(this.floor, this.tmp)) {
        u.uTouch.value.x = damp(u.uTouch.value.x, this.tmp.x, 14, dt)
        u.uTouch.value.y = damp(u.uTouch.value.y, this.tmp.z, 14, dt)
      }
    }
    u.uTouch.value.z = damp(u.uTouch.value.z, this.pointer.inside && !this.reduced ? 1 : 0, 7, dt)

    PEAKS.forEach((k, i) => {
      this.tmp.set(k.x, k.height * u.uRise.value.getComponent(i) - 0.95, k.z).project(this.camera)
      this.summits[i].x = (this.tmp.x * 0.5 + 0.5) * this.width
      this.summits[i].y = (0.5 - this.tmp.y * 0.5) * this.height
    })
    this.onPeaks(this.summits)
  }

  override dispose() {
    this.host.removeEventListener('click', this.click)
    this.host.removeEventListener('pointermove', this.hover)
    this.texture.dispose()
    super.dispose()
  }
}
