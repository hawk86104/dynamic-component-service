export interface BuildingParams {
  floor: number
  length: number
  width: number
  acUnit: number
  roofProbability: number
  clothlineProbability: number
  windowType: number
  windowOpenAmount: number
  curtainClose: number
  closedOpenStore: number
  roofOnStore: number
  objectOnGround: number
  storeSign: number
  objectOnRoof: number
  randomise: number
}

export interface BuildingSettings extends BuildingParams {
  emissive: number
}

interface NumericSetting {
  name: string
  value: number
  min: number
  max: number
  step: number
}

function probability(name: string, value: number): NumericSetting {
  return { name, value, min: 0, max: 1, step: 0.01 }
}

const geometrySettings: Record<keyof BuildingParams, NumericSetting> = {
  floor: { name: '楼层数', value: 6, min: 3, max: 40, step: 1 },
  length: { name: '长度', value: 7, min: 2, max: 40, step: 1 },
  width: { name: '宽度', value: 3, min: 2, max: 40, step: 1 },
  acUnit: probability('空调外机', 0.724),
  roofProbability: probability('窗户遮雨棚', 0.512),
  clothlineProbability: probability('晾衣绳', 0.709),
  windowType: probability('钢窗比例', 0.75),
  windowOpenAmount: probability('窗户开启幅度', 0),
  curtainClose: probability('窗帘闭合程度', 0),
  closedOpenStore: probability('店铺开门比例', 0.598),
  roofOnStore: probability('店铺雨棚', 0.594),
  objectOnGround: probability('地面杂物', 1),
  storeSign: probability('店铺招牌', 0.748),
  objectOnRoof: probability('屋顶杂物', 0.835),
  randomise: { name: '随机种子', value: 0, min: 0, max: 1000, step: 1 },
}

const emissiveSetting = { name: '底层发光强度', value: 1, min: 1, max: 50, step: 1 }
const entries = Object.entries({ ...geometrySettings, emissive: emissiveSetting })

export const BUILDING_DEFAULTS = Object.fromEntries(
  entries.map(([key, { value }]) => [key, value]),
) as Record<keyof BuildingSettings, number>

export const BUILDING_CONFIG = Object.fromEntries(
  entries.map(([key, { name, min, max, step }]) => [key, { name, min, max, step, com: 'Slider' as const, group: '建筑设置' }]),
)

function normalize(setting: NumericSetting, input: number | undefined) {
  if (typeof input !== 'number' || !Number.isFinite(input)) { return setting.value }
  const value = Math.min(setting.max, Math.max(setting.min, input))
  return setting.step === 1 ? Math.round(value) : value
}

const geometryKeys = Object.keys(geometrySettings) as (keyof BuildingParams)[]

export function readBuildingParams(props: Partial<BuildingParams>): BuildingParams {
  return Object.fromEntries(
    geometryKeys.map(key => [key, normalize(geometrySettings[key], props[key])]),
  ) as Record<keyof BuildingParams, number>
}

export function readBuildingEmissive(value: number | undefined) {
  return normalize(emissiveSetting, value)
}
