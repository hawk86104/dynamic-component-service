export const themes = [
  { id: 'amber', name: '焦糖琥珀金焰', core: '#fff8dd', beam: '#ffc579', smoke: '#e4a456', spark: '#ffdf91' },
  { id: 'ice', name: '冰蓝电弧气泡', core: '#ecfbff', beam: '#68caff', smoke: '#3999d2', spark: '#a1eeff' },
  { id: 'silk', name: '青粉彩虹丝绸', core: '#fff4fa', beam: '#7cefff', smoke: '#b1acdd', spark: '#ffbfe5' },
  { id: 'prism', name: '紫红暗烟晶格', core: '#ffe3ec', beam: '#ff81c2', smoke: '#a34093', spark: '#ffdd97' },
  { id: 'cyber', name: '赛博电音爱心', core: '#faf6ff', beam: '#beafff', smoke: '#785fca', spark: '#ffc2fd' },
  { id: 'bat', name: '万圣毒绿蝙蝠', core: '#f3ffbd', beam: '#ff8b31', smoke: '#84c727', spark: '#ffbd5b' },
]

export interface TrailProps {
  theme?: string
  playing?: boolean
  speed?: number
  angle?: number
  tilt?: number
  lockOrigin?: boolean
  showEngine?: boolean
  spacing?: number
  length?: number
  width?: number
  spread?: number
  turbulence?: number
  intensity?: number
  smokeDensity?: number
  count?: number
  particleSize?: number
  customColors?: boolean
  core?: string
  beam?: string
  smoke?: string
  spark?: string
  showFloor?: boolean
}

export function palette({ core, beam, smoke, spark }: typeof themes[number]) {
  return { core, beam, smoke, spark }
}

export const defaults: Required<TrailProps> = {
  theme: 'amber',
  playing: true,
  speed: 1,
  angle: 0,
  tilt: 0,
  lockOrigin: false,
  showEngine: true,
  spacing: 0.62,
  length: 4.7,
  width: 1,
  spread: 1,
  turbulence: 1,
  intensity: 1,
  smokeDensity: 1,
  count: 112,
  particleSize: 1,
  customColors: false,
  ...palette(themes[0]),
  showFloor: true,
}

export const ranges = {
  angle: [-180, 180, 1],
  tilt: [-90, 90, 1],
  speed: [0, 4, 0.05],
  spacing: [0.42, 1.8, 0.01],
  length: [0.5, 10, 0.05],
  width: [0.3, 2, 0.01],
  spread: [0, 2, 0.01],
  turbulence: [0, 2, 0.01],
  intensity: [0, 3, 0.05],
  smokeDensity: [0, 2, 0.05],
  count: [0, 320, 1],
  particleSize: [0.2, 3, 0.05],
} as const

export function resolveSettings(props: Required<TrailProps>) {
  const settings = { ...props }
  for (const key of Object.keys(ranges) as (keyof typeof ranges)[]) {
    const [min, max] = ranges[key]
    settings[key] = Number.isFinite(props[key]) ? Math.max(min, Math.min(max, props[key])) : defaults[key]
  }
  const theme = Math.max(0, themes.findIndex(t => t.id === props.theme))
  if (!props.customColors) { Object.assign(settings, palette(themes[theme])) }
  return { ...settings, themeIndex: theme }
}
