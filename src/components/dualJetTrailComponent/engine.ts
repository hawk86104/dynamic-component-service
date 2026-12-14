import { Color, CylinderGeometry, Float32BufferAttribute, Mesh, ShaderMaterial } from 'three'
import type { BufferGeometry, IUniform } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import vertexShader from '../../shader/dualJetTrailComponent/engine.vert?raw'
import fragmentShader from '../../shader/dualJetTrailComponent/engine.frag?raw'

// The shell stretches with the spacing, while the bells keep a constant diameter.
export function makeEngine(uniforms: Record<string, IUniform>) {
  const parts: BufferGeometry[] = []
  function part(geometry: BufferGeometry, x: number, y: number, z: number, tint: number, nozzle = 0) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry
    if (g !== geometry) { geometry.dispose() }
    g.translate(x, y, z)
    const n = g.attributes.position.count
    const rgb = new Float32Array(n * 3)
    const color = new Color(tint)
    for (let i = 0; i < n; i++) { color.toArray(rgb, i * 3) }
    g.setAttribute('color', new Float32BufferAttribute(rgb, 3))
    g.setAttribute('bell', new Float32BufferAttribute(new Float32Array(n).fill(nozzle), 1))
    parts.push(g)
  }
  function box(w: number, h: number, d: number, x: number, y: number, z: number, color: number) {
    part(new RoundedBoxGeometry(w, h, d, 2, Math.min(0.1, h * 0.3, d * 0.45)), x, y, z, color)
  }
  const steel = 0xBEC1C9
  const graphite = 0x323541
  box(1.23, 0.85, 0.6, 0, 0.7, 0, steel)
  box(1.25, 0.13, 0.62, 0, 0.32, 0, graphite)
  box(1.21, 0.026, 0.615, 0, 0.256, 0, steel)
  box(0.96, 0.27, 0.065, 0, 0.926, 0.298, graphite)
  for (let i = -5; i <= 5; i++) {
    box(0.029, 0.244, 0.05, i * 0.082, 0.926, 0.33, steel)
  }
  for (const sign of [-1, 1]) {
    const x = 0.31 * sign
    box(0.09, 0.6, 0.51, sign * 0.595, 0.685, 0, 0x9396A1)
    box(0.32, 0.21, 0.07, x, 0.59, 0.302, graphite)
    for (const y of [0.55, 0.63]) {
      box(0.235, 0.045, 0.03, x, y, 0.342, 0xFFFFFF)
    }
    function ring(top: number, base: number, height: number, y: number, color: number) {
      part(new CylinderGeometry(top, base, height, 40), x, y, 0, color, sign)
    }
    ring(0.17, 0.155, 0.14, 0.188, graphite)
    ring(0.172, 0.215, 0.113, 0.09, steel)
    ring(0.203, 0.203, 0.022, 0.057, graphite)
    ring(0.216, 0.216, 0.033, 0.025, steel)
    ring(0.177, 0.177, 0.02, 0, 0xFFFFFF)
  }
  const geometry = mergeGeometries(parts)
  parts.forEach(g => g.dispose())
  return new Mesh(geometry, new ShaderMaterial({ vertexShader, fragmentShader, vertexColors: true, uniforms, toneMapped: false }))
}
