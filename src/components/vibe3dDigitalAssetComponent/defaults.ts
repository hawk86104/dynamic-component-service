export interface Vibe3dAssetConfig {
  modelId: string
  modelOptionsJson: string
  targetSize: number
  modelScale: number
  rotationY: number
  tint: string
}

export const VIBE3D_ASSET_DEFAULTS: Vibe3dAssetConfig = {
  modelId: 'industrial-gas-cylinder',
  modelOptionsJson: '{}',
  targetSize: 3.2,
  modelScale: 1,
  rotationY: 0,
  tint: '#ffffff',
}

export const ASSET_NUMBER_CONTROLS = [
  { key: 'targetSize', label: '目标最长边', min: 0, max: 100, step: 0.1 },
  { key: 'modelScale', label: '模型缩放', min: 0.05, max: 10, step: 0.05 },
  { key: 'rotationY', label: '朝向（°）', min: -180, max: 180, step: 1 },
] as const

export function normalizeAssetConfig(config: Partial<Vibe3dAssetConfig>): Vibe3dAssetConfig {
  const result = {
    ...VIBE3D_ASSET_DEFAULTS,
    modelId: typeof config.modelId === 'string' ? config.modelId.trim() : VIBE3D_ASSET_DEFAULTS.modelId,
    modelOptionsJson: typeof config.modelOptionsJson === 'string' ? config.modelOptionsJson : VIBE3D_ASSET_DEFAULTS.modelOptionsJson,
    tint: typeof config.tint === 'string' && /^#[\da-f]{6}$/i.test(config.tint) ? config.tint : VIBE3D_ASSET_DEFAULTS.tint,
  }
  for (const { key, min, max } of ASSET_NUMBER_CONTROLS) {
    const value = config[key]
    result[key] = typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : VIBE3D_ASSET_DEFAULTS[key]
  }
  return result
}
