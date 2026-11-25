<script setup lang="ts">
import { useTres } from '@tresjs/core'
import { Group, type Vector3 } from 'three'
import { computed, onBeforeUnmount, reactive, ref, shallowRef, watch } from 'vue'
import { writeTextToClipboard } from '../../common/clipboard'
import { ASSETS_BY_ID } from './catalog'
import { normalizeAssetConfig, VIBE3D_ASSET_DEFAULTS, type Vibe3dAssetConfig } from './defaults'
import { readNativeOptions } from './modelOptions'
import { type AssetRuntime, createAssetRuntime } from './runtime'

const props = defineProps<{
  modelId?: string
  modelOptionsJson?: string
  targetSize?: number
  modelScale?: number
  rotationY?: number
  tint?: string
  // Older saved props use a scalar scale. TvT.js passes its scene transform as a vector.
  scale?: number | [number, number, number] | Vector3
  showPanel?: boolean
  assetStatus?: string
  assetCopyText?: string
}>()

const emit = defineEmits<{
  configChange: [config: Partial<Vibe3dAssetConfig & { assetStatus: string, assetCopyText: string }>]
}>()
const { invalidate } = useTres()
const group = new Group()
group.name = 'Vibe3D digital asset'

function readProps() {
  return normalizeAssetConfig({
    modelId: props.modelId,
    modelOptionsJson: props.modelOptionsJson,
    targetSize: props.targetSize,
    modelScale: props.modelScale ?? (typeof props.scale === 'number' ? props.scale : undefined),
    rotationY: props.rotationY,
    tint: props.tint,
  })
}

const config = reactive(readProps())
const hostScale = computed(() => typeof props.scale === 'number' ? 1 : props.scale ?? 1)
const configKeys = Object.keys(VIBE3D_ASSET_DEFAULTS) as (keyof Vibe3dAssetConfig)[]
const active = shallowRef<AssetRuntime>()
const builtOptionsJson = ref('')
const loading = ref(false)
const loadError = ref('')
const loadAttempt = ref(0)
const exporting = ref(false)
let mounted = true

const ready = computed(() => active.value?.id === config.modelId
  && builtOptionsJson.value === config.modelOptionsJson && !loading.value && !loadError.value)

function publishStatus(assetStatus: string, assetCopyText = '') {
  if (mounted) { emit('configChange', { assetStatus, assetCopyText }) }
}

function patchConfig(patch: Partial<Vibe3dAssetConfig>, notify = true) {
  const next = normalizeAssetConfig({ ...config, ...patch })
  if (next.modelId !== config.modelId && patch.modelOptionsJson === undefined) {
    next.modelOptionsJson = VIBE3D_ASSET_DEFAULTS.modelOptionsJson
  }
  Object.assign(config, next)
  if (notify) { emit('configChange', { ...config }) }
}

watch(readProps, (next, previous) => {
  const keys = configKeys.filter(key => next[key] !== previous[key])
  const patch = Object.fromEntries(keys.map(key => [key, next[key]]))
  patchConfig(patch, false)
  if (keys.includes('modelId') && config.modelOptionsJson !== next.modelOptionsJson) {
    emit('configChange', { modelOptionsJson: config.modelOptionsJson })
  }
})

function getConfig(): Vibe3dAssetConfig {
  return ready.value && active.value
    ? { ...config, modelOptionsJson: JSON.stringify(active.value.options, null, 2) }
    : { ...config }
}

function applyConfig(value: Partial<Vibe3dAssetConfig> | string) {
  const input: unknown = typeof value === 'string' ? JSON.parse(value) : value
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new Error('组件配置需要使用 JSON 对象。')
  }
  const values = input as Partial<Vibe3dAssetConfig> & { scale?: unknown }
  const patch: Partial<Vibe3dAssetConfig> = Object.fromEntries(
    configKeys.filter(key => Object.hasOwn(values, key)).map(key => [key, values[key]]),
  )
  if (patch.modelScale === undefined && typeof values.scale === 'number') { patch.modelScale = values.scale }
  patchConfig(patch)
  return getConfig()
}

watch(() => [config.modelId, config.modelOptionsJson, loadAttempt.value] as const, async ([id, json], _, onCleanup) => {
  let stale = false
  onCleanup(() => { stale = true })
  loadError.value = ''
  if (!id) {
    loading.value = false
    active.value?.dispose()
    active.value = undefined
    publishStatus('请选择模型')
    invalidate()
    return
  }

  const asset = ASSETS_BY_ID.get(id)
  if (!asset?.load) {
    loading.value = false
    loadError.value = `目录里没有模型「${id}」。`
    publishStatus(loadError.value)
    return
  }

  loading.value = true
  publishStatus(`正在载入 ${asset.name}…`)
  try {
    const options = readNativeOptions(id, json)
    const factory = await asset.load()
    if (stale) { return }
    const next = createAssetRuntime(id, factory, options)
    next.updateStyle(config)
    group.add(next.object)
    active.value?.dispose()
    active.value = next
    builtOptionsJson.value = json
    publishStatus(`已载入 ${asset.name}`)
    invalidate()
  }
  catch (error) {
    if (!stale) {
      loadError.value = error instanceof SyntaxError ? '模型原生参数 JSON 格式错误。' : '模型加载失败，请重试或切换模型。'
      publishStatus(loadError.value)
      console.warn('[vibe3dDigitalAssetComponent] Unable to load model.', id, error)
    }
  }
  finally {
    if (!stale) { loading.value = false }
  }
}, { immediate: true })

watch(() => [config.targetSize, config.modelScale, config.rotationY, config.tint], () => {
  const asset = active.value
  asset?.updateStyle(config)
  if (asset && ready.value && !exporting.value) {
    publishStatus(`已载入 ${ASSETS_BY_ID.get(asset.id)?.name ?? asset.id}`)
  }
  invalidate()
})

async function copyConfig() {
  const asset = active.value
  if (!asset || !ready.value) { return }
  const text = JSON.stringify(getConfig(), null, 2)
  try {
    await writeTextToClipboard(text)
    if (active.value === asset && ready.value) { publishStatus('参数已复制。') }
  }
  catch {
    if (active.value === asset && ready.value) { publishStatus('请在导出区手动复制 JSON。', text) }
  }
}

async function exportGlb() {
  const asset = active.value
  if (!asset || !ready.value || exporting.value) { return }
  exporting.value = true
  publishStatus('正在导出 GLB…')
  try {
    asset.updateStyle(config)
    const blob = await asset.exportGlb()
    if (!mounted) { return }
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${asset.id}.glb`
    document.body.appendChild(link)
    try { link.click() }
    finally {
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    }
    if (active.value === asset && ready.value) { publishStatus(`已生成 ${asset.id}.glb。`) }
  }
  catch (error) {
    if (active.value === asset && ready.value) { publishStatus('GLB 导出失败，请重试。') }
    console.warn('[vibe3dDigitalAssetComponent] Unable to export model.', asset.id, error)
  }
  finally {
    exporting.value = false
  }
}

function reloadModel() {
  if (config.modelId && !loading.value) { loadAttempt.value += 1 }
}

onBeforeUnmount(() => {
  mounted = false
  active.value?.dispose()
})

defineExpose({ getObject3D: () => group, getConfig, applyConfig, copyConfig, exportGlb, reloadModel })
</script>

<template>
  <TresGroup :scale="hostScale">
    <primitive :object="group" :dispose="null" />
  </TresGroup>
</template>
