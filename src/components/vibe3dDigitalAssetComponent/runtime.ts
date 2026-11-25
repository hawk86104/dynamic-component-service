import { Box3, Color, Group, Mesh, MeshStandardMaterial, type Object3D, Vector3 } from 'three'
import type { Vibe3dAssetConfig } from './defaults'
import { applyNativePose, type NativeOptions, type Vibe3dModelFactory } from './modelOptions'
import { createStaticGlbSnapshot, exportStaticGlb } from './vendor/src/asset-forge/generator/glb'

export function createAssetRuntime(id: string, factory: Vibe3dModelFactory, options: NativeOptions) {
  const width = typeof options.width === 'number' ? options.width : undefined
  const model = factory(width === undefined ? undefined : { width })
  let snapshot: ReturnType<typeof createStaticGlbSnapshot> | undefined

  try {
    applyNativePose(model, id, options)
    snapshot = createStaticGlbSnapshot(model.root, { textureSize: 128, forPreview: true })
    const view = snapshot
    const box = new Box3().setFromObject(view.root)
    const size = box.getSize(new Vector3())
    const longestSide = Math.max(size.x, size.y, size.z)
    const center = box.getCenter(new Vector3())
    const originalColors = new Map<MeshStandardMaterial, Color>()
    view.root.traverse((object) => {
      if (!(object instanceof Mesh)) { return }
      const materials = Array.isArray(object.material) ? object.material : [object.material]
      for (const material of materials) {
        if (material instanceof MeshStandardMaterial && !originalColors.has(material)) {
          originalColors.set(material, material.color.clone())
        }
      }
    })

    const content = new Group()
    content.add(view.root)
    const object = new Group()
    object.name = id
    object.userData = { modelId: id, collection: 'Vibe3D Sci-Fi Kit', modelOptions: { ...options } }
    object.add(content)
    let pendingExport: Promise<Blob> | undefined
    let disposed = false

    function release() {
      view.dispose()
      model.dispose()
    }

    return {
      id,
      object,
      options,
      updateStyle(config: Vibe3dAssetConfig) {
        const adjusted = config.targetSize > 0 && Number.isFinite(longestSide) && longestSide > 0
        const fitScale = adjusted ? config.targetSize / longestSide : 1
        content.position.set(adjusted ? -center.x : 0, adjusted ? -box.min.y : 0, adjusted ? -center.z : 0)
        object.scale.setScalar(fitScale * config.modelScale)
        object.rotation.y = config.rotationY * Math.PI / 180
        const tint = new Color(config.tint)
        for (const [material, originalColor] of originalColors) {
          material.color.copy(originalColor).multiply(tint)
        }
      },
      exportGlb() {
        // Tres augments Object3D with pointer APIs that Three's Group type omits.
        const exportRoot = object as unknown as Object3D
        pendingExport ??= exportStaticGlb(exportRoot, { textureSize: 1024 }).finally(() => {
          pendingExport = undefined
          if (disposed) { release() }
        })
        return pendingExport
      },
      dispose() {
        if (disposed) { return }
        disposed = true
        object.removeFromParent()
        if (!pendingExport) { release() }
      },
    }
  }
  catch (error) {
    snapshot?.dispose()
    model.dispose()
    throw error
  }
}

export type AssetRuntime = ReturnType<typeof createAssetRuntime>
