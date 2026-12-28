import * as THREE from 'three'

export const palette = {
  pink: '#ff3d94',
  hot: '#ec0f72',
  blush: '#ffc4dc',
  yellow: '#ffd02e',
  white: '#fffafc',
}

export const gloss = (color: string, extra: THREE.MeshPhysicalMaterialParameters = {}) =>
  new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.26,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    envMapIntensity: 0.75,
    ...extra,
  })

/** The double-cone profile of a soroban bead, spun around its rod. */
export function beadGeometry(radius: number, half: number, hole = 0.075) {
  const pts = [new THREE.Vector2(hole, -half)]
  for (let i = 0; i <= 40; i++) {
    const t = -1 + i / 20
    const k = 1 - Math.pow(Math.abs(t), 1.55)
    pts.push(new THREE.Vector2(radius * 0.43 + radius * 0.57 * k, t * half))
  }
  pts.push(new THREE.Vector2(hole, half))
  return new THREE.LatheGeometry(pts, 64)
}
