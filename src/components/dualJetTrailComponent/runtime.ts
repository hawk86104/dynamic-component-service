import {
  AdditiveBlending,
  Color,
  DataTexture,
  DoubleSide,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  MathUtils,
  Mesh,
  NormalBlending,
  PlaneGeometry,
  RepeatWrapping,
  RGFormat,
  ShaderMaterial,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import jetVertex from '../../shader/dualJetTrailComponent/jet.vert?raw'
import jetFragment from '../../shader/dualJetTrailComponent/jet.frag?raw'
import glowVertex from '../../shader/dualJetTrailComponent/glow.vert?raw'
import glowFragment from '../../shader/dualJetTrailComponent/glow.frag?raw'
import particleVertex from '../../shader/dualJetTrailComponent/particles.vert?raw'
import smokeFragment from '../../shader/dualJetTrailComponent/smoke.frag?raw'
import sparkFragment from '../../shader/dualJetTrailComponent/spark.frag?raw'
import deckVertex from '../../shader/dualJetTrailComponent/deck.vert?raw'
import deckFragment from '../../shader/dualJetTrailComponent/deck.frag?raw'
import { ranges, type resolveSettings } from './defaults'
import { makeEngine } from './engine'

function noiseTexture() {
  const bytes = new Uint8Array(128 * 128 * 2)
  for (let i = 0; i < bytes.length; i++) { bytes[i] = Math.random() * 256 }
  const texture = new DataTexture(bytes, 128, 128, RGFormat)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.magFilter = texture.minFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}

function sprites(count: number) {
  const g = new InstancedBufferGeometry()
  const plane = new PlaneGeometry(2, 2)
  g.setIndex(plane.index)
  g.setAttribute('position', plane.attributes.position)
  const seeds = new Float32Array(count * 4)
  // Alternate nozzles even when the user reduces the active particle count.
  for (let i = 0; i < count; i++) {
    seeds.set([(i % 2 + Math.random()) / 2, Math.random(), Math.random(), Math.random()], i * 4)
  }
  g.setAttribute('seed', new InstancedBufferAttribute(seeds, 4))
  g.instanceCount = count
  return g
}

function twinStrips() {
  const strips = [-1, 1].map(side => new PlaneGeometry(8, 8).translate(0, 0, side))
  const merged = mergeGeometries(strips)
  strips.forEach(g => g.dispose())
  return merged
}

export function createTrail() {
  const root = new Group()
  root.name = 'DualJetTrail'
  const emitter = new Group()
  root.add(emitter)
  const uniforms = {
    uTime: { value: 0 },
    uTheme: { value: 0 },
    uSpacing: { value: 0 },
    uLength: { value: 0 },
    uWidth: { value: 0 },
    uTurbulence: { value: 0 },
    uSpread: { value: 0 },
    uIntensity: { value: 0 },
    uSmokeDensity: { value: 0 },
    uParticleSize: { value: 0 },
    uCore: { value: new Color() },
    uBeam: { value: new Color() },
    uSmoke: { value: new Color() },
    uSpark: { value: new Color() },
    uNoise: { value: noiseTexture() },
  }

  function layer(vertexShader: string, fragmentShader: string, additive = false) {
    return new ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      forceSinglePass: true,
      blending: additive ? AdditiveBlending : NormalBlending,
      toneMapped: false,
    })
  }

  const engine = makeEngine(uniforms)
  const deck = new Mesh(new PlaneGeometry(6.2, 6.2), layer(deckVertex, deckFragment))
  deck.rotation.x = -Math.PI / 2
  const smoke = new Mesh(sprites(96), layer(particleVertex, smokeFragment))
  smoke.material.defines = { SMOKE: 1 }
  const jets = new Mesh(twinStrips(), layer(jetVertex, jetFragment, true))
  const glow = new Mesh(twinStrips(), layer(glowVertex, glowFragment, true))
  const sparks = new Mesh(sprites(ranges.count[1]), layer(particleVertex, sparkFragment))
  const meshes = [engine, deck, smoke, jets, glow, sparks]
  meshes.forEach((mesh, i) => {
    // Positions are expanded on the GPU beyond the base geometry's bounds.
    mesh.frustumCulled = false
    mesh.renderOrder = i
    emitter.add(mesh)
  })

  function update(s: ReturnType<typeof resolveSettings>) {
    root.rotation.set(-MathUtils.degToRad(s.tilt), 0, MathUtils.degToRad(s.angle), 'ZXY')
    emitter.position.y = s.lockOrigin ? 0 : (s.length - (s.showEngine ? 1.125 : 0)) * 0.5
    engine.visible = s.showEngine
    deck.visible = s.showFloor
    deck.position.y = -s.length
    smoke.visible = s.smokeDensity > 0
    sparks.geometry.instanceCount = Math.round(s.count)
    sparks.visible = s.count > 0 && s.intensity > 0
    jets.visible = s.intensity > 0
    glow.visible = jets.visible
    uniforms.uTheme.value = s.themeIndex
    uniforms.uSpacing.value = s.spacing
    uniforms.uLength.value = s.length
    uniforms.uWidth.value = s.width
    uniforms.uTurbulence.value = s.turbulence
    uniforms.uSpread.value = s.spread
    uniforms.uIntensity.value = s.intensity
    uniforms.uSmokeDensity.value = s.smokeDensity
    uniforms.uParticleSize.value = s.particleSize
    uniforms.uCore.value.set(s.core)
    uniforms.uBeam.value.set(s.beam)
    uniforms.uSmoke.value.set(s.smoke)
    uniforms.uSpark.value.set(s.spark)
  }

  function dispose() {
    meshes.forEach((mesh) => {
      mesh.geometry.dispose()
      mesh.material.dispose()
    })
    uniforms.uNoise.value.dispose()
    emitter.clear()
    root.clear()
  }
  return { root, update, dispose, time: uniforms.uTime }
}
