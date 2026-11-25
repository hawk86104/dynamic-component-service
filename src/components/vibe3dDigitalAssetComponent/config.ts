import type { ConfigSchema } from '../../views/createConfigPane'
import { VIBE3D_ASSET_CATALOG } from './catalogData'
import { ASSET_NUMBER_CONTROLS, VIBE3D_ASSET_DEFAULTS } from './defaults'
import { getNativeControls } from './modelOptions'

const nativeFields = Object.fromEntries(VIBE3D_ASSET_CATALOG.flatMap(({ id }) => {
  const controls = getNativeControls(id)
  if (!controls.length) { return [] }

  const fields = controls.map((control) => {
    const field = { key: control.key, name: control.label, defaultValue: control.defaultValue }
    if (control.kind === 'number') {
      return { ...field, com: 'Slider' as const, min: control.min, max: control.max, step: control.step }
    }
    if (control.kind === 'select') {
      return { ...field, com: 'Select' as const, options: control.choices }
    }
    return { ...field, com: 'Switch' as const }
  })
  return [[id, fields] as const]
}))

const config: ConfigSchema = {
  modelId: {
    name: '选择模型',
    com: 'Select',
    group: '模型',
    searchable: true,
    options: [
      { label: '请选择模型', value: '' },
      ...VIBE3D_ASSET_CATALOG.map(asset => ({ label: asset.name, value: asset.id, keywords: asset.title, category: asset.category })),
    ],
  },
  assetStatus: { name: '状态', com: 'Text', group: '模型', readonly: true },
  reloadModel: { name: '重新载入', com: 'ActionButton', group: '模型' },
  modelOptionsJson: {
    name: '模型原生参数',
    com: 'jsonText',
    variants: { by: 'modelId', fields: nativeFields },
  },
  ...Object.fromEntries(ASSET_NUMBER_CONTROLS.map(({ key, label, min, max, step }) => [
    key,
    { name: label, com: 'Slider', group: '外观', min, max, step },
  ])),
  tint: { name: '色调', com: 'ColorPicker', group: '外观' },
  exportGlb: { name: '导出 GLB', com: 'ActionButton', group: '导出' },
  copyConfig: { name: '复制参数', com: 'ActionButton', group: '导出' },
  assetCopyText: { name: '参数 JSON', com: 'Text', group: '导出', readonly: true, hideWhenEmpty: true },
}

export const VIBE3D_ASSET_ENTRY = {
  name: 'Vibe3D 数字资产',
  type: 'vibe3dDigitalAssetComponent',
  category: 'digitalAsset' as const,
  comFile: './src/components/vibe3dDigitalAssetComponent/index.vue',
  previewPath: './preview/vibe3dDigitalAssetComponent.webp',
  previewPosterPath: './preview/vibe3dDigitalAssetComponent.webp',
  description: '在右侧配置中检索并载入 Sci-Fi Kit 模型。可调尺寸、朝向、色调和部分模型的原生参数，并导出 GLB 或复制 JSON。目标最长边设为 0 时使用原始尺寸。',
  default: { ...VIBE3D_ASSET_DEFAULTS, assetStatus: '请选择模型', assetCopyText: '' },
  syncConfig: true,
  config,
}
