import type { Object3D } from 'three'

export interface Vibe3dModel {
  root: Object3D
  dispose: () => void
  update?: (deltaSeconds: number) => void
  setState?: (state: string) => unknown
  setLatchOpen?: (open: boolean) => unknown
  toggleGate?: () => void
  toggleHatch?: () => void
  toggleLid?: () => void
}

export type Vibe3dModelFactory = (options?: { width?: number }) => Vibe3dModel
export type NativeValue = string | number | boolean
export type NativeOptions = Record<string, NativeValue>

type NativeControl =
  | { key: 'width', label: string, kind: 'number', min: number, max: number, step: number, defaultValue: number }
  | { key: 'state', label: string, kind: 'select', choices: Array<{ value: string, label: string }>, defaultValue: string }
  | { key: 'open' | 'latchOpen', label: string, kind: 'boolean', defaultValue: boolean }

const stateVariants: Record<string, readonly string[]> = {
  'armored-cargo-crate': ['locked', 'released'],
  'cargo-crate-large': ['sealed', 'open'],
  'cargo-crate-medium': ['sealed', 'open'],
  'cargo-pallet': ['idle', 'locked'],
  'cargo-trailer': ['parked', 'hitched'],
  'chemical-drum': ['sealed', 'breached'],
  'commercial-dumpster': ['closed', 'ajar'],
  'container-door': ['closed', 'open'],
  'container-small': ['sealed', 'open'],
  'equipment-chest': ['closed', 'worked'],
  'equipment-shelving': ['live', 'isolated'],
  'freight-cart': ['ready', 'stowed'],
  'fuel-drum': ['charged', 'empty'],
  'hard-equipment-case': ['stowed', 'towing'],
  'industrial-crane-hook': ['active', 'service-off'],
  'industrial-crane-trolley': ['parked', 'hoisting'],
  'industrial-equipment-rack': ['live', 'standby'],
  'industrial-forklift-loader': ['lowered', 'raised'],
  'industrial-fuel-tank': ['live', 'isolated'],
  'industrial-hoist': ['idle', 'lifting'],
  'industrial-horizontal-tank': ['live', 'isolated'],
  'industrial-pressure-vessel': ['pressurised', 'vented'],
  'industrial-silo': ['closed', 'discharging'],
  'industrial-tool-cabinet': ['closed', 'open'],
  'industrial-tool-chest': ['closed', 'open'],
  'loading-dock-ramp': ['stowed', 'landed'],
  'long-cargo-crate': ['sealed', 'open'],
  'military-case': ['sealed', 'open'],
  'polymer-case': ['sealed', 'open'],
  'shipping-container-short': ['sealed', 'open'],
  'shipping-container-standard': ['sealed', 'open'],
  'weapon-crate': ['sealed', 'open'],
}

const stateLabels: Record<string, string> = {
  'active': '运行',
  'ajar': '半开',
  'breached': '破损',
  'charged': '已充装',
  'closed': '关闭',
  'discharging': '卸料',
  'empty': '空桶',
  'hitched': '已挂接',
  'hoisting': '起吊',
  'idle': '空闲',
  'isolated': '停用',
  'landed': '放下',
  'lifting': '提升',
  'live': '运行',
  'locked': '锁定',
  'lowered': '降下',
  'open': '打开',
  'parked': '驻停',
  'pressurised': '加压',
  'raised': '升高',
  'ready': '就绪',
  'released': '解锁',
  'sealed': '封闭',
  'service-off': '检修',
  'standby': '待机',
  'stowed': '收起',
  'towing': '拖行',
  'vented': '泄压',
  'worked': '作业',
}

const openingControls: Record<string, { label: string, method: 'toggleGate' | 'toggleHatch' | 'toggleLid' }> = {
  'armored-supply-crate': { label: '打开舱盖', method: 'toggleHatch' },
  'industrial-toolbox': { label: '打开箱盖', method: 'toggleLid' },
  'storm-point-large-gate': { label: '打开闸门', method: 'toggleGate' },
}

export function getNativeControls(modelId: string): NativeControl[] {
  const controls: NativeControl[] = []
  const states = Object.hasOwn(stateVariants, modelId) ? stateVariants[modelId] : undefined
  const opening = Object.hasOwn(openingControls, modelId) ? openingControls[modelId] : undefined
  if (states) {
    controls.push({
      key: 'state',
      kind: 'select',
      label: '部件状态',
      defaultValue: '',
      choices: [{ value: '', label: '模型默认' }, ...states.map(value => ({ value, label: stateLabels[value] ?? value }))],
    })
  }
  if (opening) {
    controls.push({ key: 'open', kind: 'boolean', label: opening.label, defaultValue: false })
  }
  if (modelId === 'industrial-crane-hook') {
    controls.push({ key: 'latchOpen', kind: 'boolean', label: '打开吊钩锁扣', defaultValue: false })
  }
  if (modelId === 'modular-wall') {
    controls.push({ key: 'width', kind: 'number', label: '墙体原生宽度', min: 0.75, max: 24, step: 0.05, defaultValue: 4 })
  }
  return controls
}

export function readNativeOptions(modelId: string, json: string): NativeOptions {
  const parsed: unknown = JSON.parse(json || '{}')
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('模型原生参数需要使用 JSON 对象。')
  }
  const input = parsed as Record<string, unknown>
  const options: NativeOptions = {}
  for (const control of getNativeControls(modelId)) {
    const value = input[control.key]
    if (control.kind === 'number' && typeof value === 'number' && Number.isFinite(value)) {
      options[control.key] = Math.max(control.min, Math.min(control.max, value))
    }
    if (control.kind === 'boolean' && typeof value === 'boolean') {
      options[control.key] = value
    }
    if (control.kind === 'select' && control.choices.some(choice => choice.value === value) && typeof value === 'string' && value) {
      options[control.key] = value
    }
  }
  return options
}

export function applyNativePose(model: Vibe3dModel, modelId: string, options: NativeOptions) {
  if (typeof options.state === 'string') {
    model.setState?.(options.state)
  }
  if (typeof options.latchOpen === 'boolean') {
    model.setLatchOpen?.(options.latchOpen)
  }
  if (options.open === true) {
    const method = openingControls[modelId]?.method
    if (method) { model[method]?.() }
  }
  if (model.update && (options.state || options.open || options.latchOpen)) {
    // Advance transitions to a deterministic pose before capturing the asset.
    for (let step = 0; step < 100; step += 1) { model.update(0.05) }
  }
}
