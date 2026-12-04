import {
  type BufferGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  type Material,
  Matrix4,
  type Mesh,
  MeshPhysicalMaterial,
  type MeshStandardMaterial,
  type Texture,
} from 'three'
import { type GLTF, GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import manifest from './assets/kit_manifest.json'
import type { Placement } from './generator'

const collections: Record<string, { children?: unknown[], missing?: boolean }> = manifest.collections
const mirrorX = new Matrix4().makeScale(-1, 1, 1)
const kitUrl = new URL('./assets/kit.glb', import.meta.url).href

interface PartMesh {
  geometry: BufferGeometry
  material: Material
  transform: Matrix4
}

export class BuildingKit {
  private readonly parts = new Map<string, PartMesh[]>()
  private readonly geometries = new Set<BufferGeometry>()
  private readonly materials = new Set<Material>()
  private readonly mirrored = new Map<BufferGeometry, BufferGeometry>()
  private readonly floorMaterial: MeshStandardMaterial

  constructor(gltf: GLTF) {
    const glass = new MeshPhysicalMaterial({
      name: 'glass',
      color: 0x9FB8C4,
      roughness: 0.08,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: DoubleSide,
    })
    this.materials.add(glass)

    let floor: MeshStandardMaterial | undefined
    const associations: ReadonlyMap<object, { nodes?: number }> = gltf.parser.associations
    gltf.scene.updateMatrixWorld(true)
    for (const part of gltf.scene.children) {
      // Recover the original kit key before GLTFLoader sanitizes node names.
      const index = associations.get(part)?.nodes
      const key = gltf.parser.json.nodes?.[index ?? -1]?.name ?? part.name
      const inverse = part.matrixWorld.clone().invert()
      const meshes: PartMesh[] = []
      part.traverse((object) => {
        const mesh = object as Mesh<BufferGeometry, MeshStandardMaterial>
        if (!mesh.isMesh) { return }

        const { geometry, material } = mesh
        this.geometries.add(geometry)
        this.materials.add(material)
        if (material.name === 'building') { material.emissiveIntensity = 1.4 }
        if (material.name === 'floor') { floor ??= material }
        meshes.push({
          geometry,
          material: material.name === 'glass' ? glass : material,
          transform: new Matrix4().multiplyMatrices(inverse, mesh.matrixWorld),
        })
      })
      this.parts.set(key, meshes)
    }
    if (!floor) {
      this.dispose()
      throw new Error('The building asset kit has no floor material.')
    }
    this.floorMaterial = floor
  }

  count(collection: string): number {
    return collections[collection]?.children?.length || 1
  }

  createFloorMaterial(emissive: number) {
    const material = this.floorMaterial.clone()
    material.emissiveIntensity = emissive
    return material
  }

  buildGroup(placements: Placement[], floorMaterial: MeshStandardMaterial): Group {
    const group = new Group()
    const byPart = new Map<string, Matrix4[]>()
    for (const { key, matrix } of placements) {
      const matrices = byPart.get(key)
      if (matrices) { matrices.push(matrix) }
      else { byPart.set(key, [matrix]) }
    }

    for (const [key, placements] of byPart) {
      for (const { geometry, material, transform } of this.parts.get(key) ?? []) {
        const normal: Matrix4[] = []
        const mirrored: Matrix4[] = []
        for (const placement of placements) {
          const matrix = new Matrix4().multiplyMatrices(placement, transform)
          if (matrix.determinant() < 0) { mirrored.push(matrix.multiply(mirrorX)) }
          else { normal.push(matrix) }
        }

        const surface = material.name === 'floor' ? floorMaterial : material
        addInstances(group, geometry, surface, normal)
        if (mirrored.length) { addInstances(group, this.getMirroredGeometry(geometry), surface, mirrored) }
      }
    }
    return group
  }

  private getMirroredGeometry(source: BufferGeometry): BufferGeometry {
    const cached = this.mirrored.get(source)
    if (cached) { return cached }

    // Bake reflections into a second geometry so instance transforms keep positive winding.
    const geometry = source.clone()
    for (const name of ['position', 'normal', 'tangent']) {
      const attribute = geometry.getAttribute(name)
      if (!attribute) { continue }
      for (let i = 0; i < attribute.count; i++) {
        attribute.setX(i, -attribute.getX(i))
        if (name === 'tangent' && attribute.itemSize === 4) { attribute.setW(i, -attribute.getW(i)) }
      }
    }
    if (!geometry.index) {
      const count = geometry.getAttribute('position').count
      geometry.setIndex(Array.from({ length: count }, (_, index) => index))
    }
    const indices = geometry.getIndex()!
    for (let i = 0; i + 2 < indices.count; i += 3) {
      const second = indices.getX(i + 1)
      indices.setX(i + 1, indices.getX(i + 2))
      indices.setX(i + 2, second)
    }
    geometry.computeBoundingBox()
    geometry.computeBoundingSphere()
    this.mirrored.set(source, geometry)
    return geometry
  }

  dispose() {
    for (const geometry of this.geometries) { geometry.dispose() }
    for (const geometry of this.mirrored.values()) { geometry.dispose() }

    const textures = new Set<Texture>()
    for (const material of this.materials) {
      for (const value of Object.values(material)) {
        if ((value as Texture | null)?.isTexture) { textures.add(value as Texture) }
      }
      material.dispose()
    }
    for (const texture of textures) {
      texture.dispose()
      if (typeof ImageBitmap !== 'undefined' && texture.image instanceof ImageBitmap) { texture.image.close() }
    }
  }
}

function addInstances(group: Group, geometry: BufferGeometry, material: Material, matrices: Matrix4[]) {
  if (!matrices.length) { return }

  const mesh = new InstancedMesh(geometry, material, matrices.length)
  mesh.castShadow = material.name !== 'glass'
  mesh.receiveShadow = true
  matrices.forEach((matrix, index) => mesh.setMatrixAt(index, matrix))
  mesh.instanceMatrix.needsUpdate = true
  group.add(mesh)
}

export function disposeBuilding(group: Group) {
  group.removeFromParent()
  for (const mesh of group.children as InstancedMesh[]) { mesh.dispose() }
  group.clear()
}

let shared: { ready: Promise<BuildingKit>, users: number } | undefined

export function acquireBuildingKit() {
  const entry = shared ??= {
    ready: new GLTFLoader().loadAsync(kitUrl).then(gltf => new BuildingKit(gltf)),
    users: 0,
  }
  entry.users++
  return {
    ready: entry.ready,
    release() {
      entry.users--
      if (entry.users > 0) { return }
      shared = undefined
      void entry.ready.then(kit => kit.dispose(), () => {})
    },
  }
}
