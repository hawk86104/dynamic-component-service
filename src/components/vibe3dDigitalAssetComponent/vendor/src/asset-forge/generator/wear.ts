// @ts-nocheck
import {
  Box3,
  Float32BufferAttribute,
  Mesh,
  MeshPhysicalMaterial,
  Vector3,
  type BufferGeometry,
  type Group,
} from 'three'

/**
 * Wear is placed by the form, never sprayed over it.
 *
 * Two attributes baked into the mesh at build time do all the placing: `aEdge`
 * marks the convex bevels and corner arcs the prism generator already knows
 * about, and `aOcc` is a short-ray occlusion bake against the other parts, so
 * grime lands in the seams and under the overhangs that actually exist. Noise
 * only breaks those masks up - a perfectly even rub outline is the tell that
 * nobody authored it by hand.
 */

const OCCLUSION_REACH = 0.34
const OCCLUSION_RAYS: Array<[number, number, number]> = [
  [0, 0, 1],
  [0.62, 0, 0.78],
  [-0.62, 0, 0.78],
  [0, 0.62, 0.78],
  [0, -0.62, 0.78],
]

/** Slab test: distance along `direction` at which the ray first enters `box`, or Infinity. */
function rayBoxEntry(origin: Vector3, direction: Vector3, box: Box3, limit: number): number {
  let near = 0
  let far = limit
  for (const axis of ['x', 'y', 'z'] as const) {
    const d = direction[axis]
    if (Math.abs(d) < 1e-6) {
      if (origin[axis] < box.min[axis] || origin[axis] > box.max[axis]) return Infinity
      continue
    }
    let t0 = (box.min[axis] - origin[axis]) / d
    let t1 = (box.max[axis] - origin[axis]) / d
    if (t0 > t1) [t0, t1] = [t1, t0]
    if (t0 > near) near = t0
    if (t1 < far) far = t1
    if (near > far) return Infinity
  }
  return near
}

/** An orthonormal basis around `normal`, so the ray cone spreads across the surface. */
function basisFor(normal: Vector3, tangent: Vector3, bitangent: Vector3): void {
  const helper = Math.abs(normal.y) > 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0)
  tangent.crossVectors(helper, normal).normalize()
  bitangent.crossVectors(normal, tangent).normalize()
}

/**
 * Bakes `aOcc` per vertex by marching a small cone of rays against every other
 * part's world bounds. A vertex on an exposed panel face sees nothing and stays
 * clean; one down a channel or under the lid overhang is hit from several
 * directions and collects grime.
 */
export interface OcclusionBakeOptions {
  /** Maximum world-space distance at which another part can occlude a vertex. */
  readonly reach?: number
}

export function bakeOcclusion(root: Group, options: OcclusionBakeOptions = {}): void {
  const reach = options.reach ?? OCCLUSION_REACH
  root.updateMatrixWorld(true)

  const meshes: Mesh[] = []
  root.traverse((object) => {
    if (object instanceof Mesh) meshes.push(object)
  })

  const bounds = meshes.map((mesh) => {
    const box = new Box3().setFromObject(mesh)
    return {
      box,
      centre: box.getCenter(new Vector3()),
      radius: box.getSize(new Vector3()).length() * 0.5,
    }
  })

  const position = new Vector3()
  const normal = new Vector3()
  const tangent = new Vector3()
  const bitangent = new Vector3()
  const origin = new Vector3()
  const direction = new Vector3()

  for (const [index, mesh] of meshes.entries()) {
    const geometry = mesh.geometry as BufferGeometry
    const positions = geometry.getAttribute('position')
    const normals = geometry.getAttribute('normal')
    if (!positions || !normals) continue
    const occlusion = new Float32Array(positions.count)

    for (let v = 0; v < positions.count; v += 1) {
      position.fromBufferAttribute(positions, v).applyMatrix4(mesh.matrixWorld)
      normal.fromBufferAttribute(normals, v).transformDirection(mesh.matrixWorld).normalize()
      basisFor(normal, tangent, bitangent)
      // Lift off the surface so a part never occludes itself at its own skin.
      origin.copy(position).addScaledVector(normal, 0.014)

      let hits = 0
      for (const [tx, ty, tz] of OCCLUSION_RAYS) {
        direction
          .copy(normal)
          .multiplyScalar(tz)
          .addScaledVector(tangent, tx)
          .addScaledVector(bitangent, ty)
          .normalize()

        let nearest = Infinity
        for (const [other, bound] of bounds.entries()) {
          if (other === index) continue
          if (origin.distanceTo(bound.centre) - bound.radius > reach) continue
          const entry = rayBoxEntry(origin, direction, bound.box, reach)
          if (entry < nearest) nearest = entry
        }
        if (nearest < reach) hits += 1 - nearest / reach
      }
      occlusion[v] = Math.min(1, hits / (OCCLUSION_RAYS.length * 0.7))
    }

    geometry.setAttribute('aOcc', new Float32BufferAttribute(occlusion, 1))
  }
}

export interface WearProfile {
  /** How readily this surface rubs through to bare metal on its edges. */
  readonly rub: number
  /** How much grime this surface collects in its occluded areas. */
  readonly grime: number
  /** Scratch visibility. Rubber and lenses take almost none. */
  readonly scratch: number
}

/**
 * Bakes each part's surface identity into vertex attributes: base colour,
 * roughness/metalness, and its wear character.
 *
 * This exists because the whole case is deliberately one material. Giving each
 * part its own node material instead would make several materials compile to
 * structurally identical graphs, and they then share a program and bindings -
 * every surface ends up wearing the colour of whichever material compiled last.
 * Baking to attributes also collapses the prop to a handful of draw calls,
 * which is what a real hand-authored asset would ship as anyway.
 */
export function bakeSurfaceAttributes(
  root: Group,
  profiles: ReadonlyMap<MeshPhysicalMaterial, WearProfile>,
): void {
  root.traverse((object) => {
    if (!(object instanceof Mesh) || Array.isArray(object.material)) return
    const material = object.material as MeshPhysicalMaterial
    const profile = profiles.get(material)
    if (!profile) return
    const geometry = object.geometry as BufferGeometry
    const positions = geometry.getAttribute('position')
    const normals = geometry.getAttribute('normal')
    const count = positions.count

    // An engraved mark needs its cut direction in world space so the shader can
    // tilt the two walls apart. The local cross axis is known at authoring time;
    // the world matrix is still available here, before the merge flattens it.
    const cross = object.userData.grooveCross as 'x' | 'y' | undefined
    const direction = new Vector3(cross === 'x' ? 1 : 0, cross === 'y' ? 1 : 0, 0)
    if (cross) direction.transformDirection(object.matrixWorld).normalize()

    const edge = geometry.getAttribute('aEdge')
    const occlusion = geometry.getAttribute('aOcc')

    // WebGPU allows eight vertex buffers and position/normal/uv take three, so
    // everything the wear shader needs is packed into four.
    const mask = new Float32Array(count * 4)
    const plane = new Float32Array(count * 2)
    const vertex = new Vector3()
    const faceNormal = new Vector3()
    const source = geometry.getAttribute('aPlane')
    // Flake frequency relative to the part. One world frequency makes a bolt
    // and a lid wear at the same absolute grain, so small parts read as camo.
    geometry.computeBoundingBox()
    const extent = geometry.boundingBox!.getSize(new Vector3())
    const span = Math.max(0.06, (extent.x + extent.y + extent.z) / 3)
    const flakeScale = Math.min(2.6, Math.max(0.55, 0.9 / span))
    const origin = new Vector3().setFromMatrixPosition(object.matrixWorld)
    const offsetU = origin.x * 3.17 + origin.y * 1.41 + origin.z * 0.83
    const offsetV = origin.z * 2.71 + origin.y * 0.97 - origin.x * 1.13
    const colour = new Float32Array(count * 3)
    const surface = new Float32Array(count * 4)
    const wearDir = new Float32Array(count * 4)
    for (let v = 0; v < count; v += 1) {
      mask[v * 4] = edge ? edge.getX(v) : 0
      mask[v * 4 + 1] = occlusion ? occlusion.getX(v) : 0
      // Groove state packed into one slot: 0 none, 1 cut across X, 2 across Y.
      mask[v * 4 + 2] = cross ? (cross === 'y' ? 2 : 1) : 0

      // Prisms and flat marks bake a real surface parameter in the generator.
      // Offset it per part, or two identical parts wear identically - and that
      // repeat is far more obvious than any noise pattern.
      vertex.fromBufferAttribute(positions, v).applyMatrix4(object.matrixWorld)
      if (source) {
        plane[v * 2] = source.getX(v) + offsetU
        plane[v * 2 + 1] = source.getY(v) + offsetV
      } else {
        // Lathe primitives have no unwrap; project them, they are small enough
        // that the stretch never reads.
        faceNormal.fromBufferAttribute(normals, v).transformDirection(object.matrixWorld)
        const ax = Math.abs(faceNormal.x)
        const ay = Math.abs(faceNormal.y)
        const az = Math.abs(faceNormal.z)
        const dominant = ax >= ay && ax >= az ? 0 : ay >= az ? 1 : 2
        plane[v * 2] = dominant === 0 ? vertex.z : vertex.x
        plane[v * 2 + 1] = dominant === 1 ? vertex.z : vertex.y
      }
      mask[v * 4 + 3] = flakeScale

      colour[v * 3] = material.color.r
      colour[v * 3 + 1] = material.color.g
      colour[v * 3 + 2] = material.color.b
      surface[v * 4] = material.roughness
      surface[v * 4 + 1] = material.metalness
      surface[v * 4 + 2] = profile.rub
      surface[v * 4 + 3] = profile.grime
      wearDir[v * 4] = profile.scratch
      wearDir[v * 4 + 1] = direction.x
      wearDir[v * 4 + 2] = direction.y
      wearDir[v * 4 + 3] = direction.z
    }
    geometry.setAttribute('aMask', new Float32BufferAttribute(mask, 4))
    geometry.setAttribute('aPlane', new Float32BufferAttribute(plane, 2))
    geometry.setAttribute('aSurface', new Float32BufferAttribute(surface, 4))
    geometry.setAttribute('aWearDir', new Float32BufferAttribute(wearDir, 4))
    geometry.deleteAttribute('aEdge')
    geometry.deleteAttribute('aOcc')
    geometry.setAttribute('aColor', new Float32BufferAttribute(colour, 3))
  })
}

export const WEAR_ATTRIBUTES = ['aMask', 'aColor', 'aSurface', 'aWearDir', 'aPlane'] as const

/**
 * The single wear material.
 *
 * Deliberately no fractal noise in any placement term. Fractal noise is
 * isotropic, so it produces soft clouds, and clouds read as fog rather than as
 * damage. Real wear is structured and hard-edged: paint chips off in discrete
 * flakes with crisp boundaries, scratches are thin straight cuts, and grime is
 * placed by cavities and gravity with noise only varying its density.
 */
export interface WearMaterialOptions {
  readonly name?: string
  readonly clearcoat?: number
  readonly clearcoatRoughness?: number
}

export function createWearMaterial(options: WearMaterialOptions = {}): MeshPhysicalMaterial {
  const material = new MeshPhysicalMaterial({ name: options.name ?? 'asset-forge / worn surface' })
  material.clearcoat = options.clearcoat ?? 0.3
  material.clearcoatRoughness = options.clearcoatRoughness ?? 0.3
  // The WebGL path bakes the geometry wear attributes with createStaticGlbSnapshot.
  return material
}
