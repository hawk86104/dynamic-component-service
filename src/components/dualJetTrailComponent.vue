<script setup lang="ts">
import { useLoop, useTres } from '@tresjs/core'
import { computed, onBeforeUnmount, watch } from 'vue'
import { defaults, palette, resolveSettings, themes, type TrailProps } from './dualJetTrailComponent/defaults'
import { createTrail } from './dualJetTrailComponent/runtime'

const props = withDefaults(defineProps<TrailProps>(), defaults)
const settings = computed(() => resolveSettings(props))
const trail = createTrail()
const { invalidate } = useTres()
const { onBeforeRender } = useLoop()

watch(settings, (s) => {
  trail.update(s)
  invalidate()
}, { immediate: true })

const { off } = onBeforeRender(({ delta }) => {
  const { playing, speed } = settings.value
  if (!playing || !speed || !Number.isFinite(delta)) { return }
  trail.time.value += Math.max(0, Math.min(delta, 0.1)) * speed
  invalidate()
})

onBeforeUnmount(() => {
  off()
  trail.dispose()
})

defineExpose({
  getObject3D: () => trail.root,
  editPalette: () => ({ customColors: true, ...palette(themes[settings.value.themeIndex]) }),
})
</script>

<template>
  <primitive :object="trail.root" :dispose="null" />
</template>
