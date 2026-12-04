<script setup lang="ts">
import { useTres } from '@tresjs/core'
import { Group, type MeshStandardMaterial } from 'three'
import { computed, onBeforeUnmount, onMounted, shallowRef, watch } from 'vue'
import { generateBuilding } from './generator'
import { acquireBuildingKit, type BuildingKit, disposeBuilding } from './kit'
import { BUILDING_DEFAULTS, type BuildingSettings, readBuildingEmissive, readBuildingParams } from './settings'

const props = withDefaults(defineProps<Partial<BuildingSettings>>(), BUILDING_DEFAULTS)
const { invalidate } = useTres()
const root = new Group()
root.name = 'Building generator'

const kit = shallowRef<BuildingKit>()
const params = computed(() => readBuildingParams(props))
const emissive = computed(() => readBuildingEmissive(props.emissive))
let building: Group | undefined
let floorMaterial: MeshStandardMaterial | undefined
let lease: ReturnType<typeof acquireBuildingKit> | undefined

watch([kit, params], ([loadedKit, buildingParams]) => {
  if (!loadedKit || !floorMaterial) { return }

  const next = loadedKit.buildGroup(generateBuilding(buildingParams, loadedKit), floorMaterial)
  // Convert Blender Z-up to Three.js Y-up, with the storefront facing +Z.
  next.rotation.set(-Math.PI / 2, 0, Math.PI)
  if (building) { disposeBuilding(building) }
  root.add(next)
  building = next
  invalidate()
})

watch(emissive, (value) => {
  if (!floorMaterial) { return }
  floorMaterial.emissiveIntensity = value
  invalidate()
})

onMounted(async () => {
  const currentLease = acquireBuildingKit()
  lease = currentLease
  try {
    const loadedKit = await currentLease.ready
    if (lease !== currentLease) { return }
    floorMaterial = loadedKit.createFloorMaterial(emissive.value)
    kit.value = loadedKit
  }
  catch (error) {
    if (lease !== currentLease) { return }
    currentLease.release()
    lease = undefined
    console.error('Failed to load the building asset kit.', error)
  }
})

onBeforeUnmount(() => {
  if (building) { disposeBuilding(building) }
  floorMaterial?.dispose()
  lease?.release()
  lease = undefined
})
</script>

<template>
  <primitive :object="root" />
</template>
