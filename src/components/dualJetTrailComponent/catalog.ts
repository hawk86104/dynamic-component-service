import type { ConfigSchemaItem } from '../../views/createConfigPane'
import { defaults, ranges, themes, type TrailProps } from './defaults'

function slider(key: keyof typeof ranges, name: string, group: string): ConfigSchemaItem {
  const [min, max, step] = ranges[key]
  return { name, group, com: 'Slider', min, max, step }
}

const color = (name: string): ConfigSchemaItem => ({ name, com: 'ColorPicker', group: '自定义配色' })

const config: Record<keyof TrailProps | 'editPalette', ConfigSchemaItem> = {
  theme: { name: '尾流主题', com: 'Select', options: themes.map(t => ({ label: t.name, value: t.id })) },
  playing: { name: '播放动画', com: 'Switch' },
  speed: slider('speed', '流动速度', '方向与喷口'),
  angle: slider('angle', '转向 (°)', '方向与喷口'),
  tilt: slider('tilt', '前后倾斜 (°)', '方向与喷口'),
  lockOrigin: { name: '固定喷口中心', com: 'Switch', group: '方向与喷口' },
  spacing: slider('spacing', '喷口间距', '方向与喷口'),
  showEngine: { name: '金属机身', com: 'Switch', group: '方向与喷口' },
  showFloor: { name: '网格光台', com: 'Switch', group: '方向与喷口' },
  editPalette: { name: '载入主题色并编辑', com: 'ActionButton', group: '自定义配色' },
  customColors: { name: '启用自选色', com: 'Switch', group: '自定义配色' },
  core: color('焰心'),
  beam: color('光束'),
  smoke: color('烟雾'),
  spark: color('粒子'),
  length: slider('length', '尾流长度', '尾流与粒子'),
  width: slider('width', '光束宽度', '尾流与粒子'),
  intensity: slider('intensity', '辉光亮度', '尾流与粒子'),
  smokeDensity: slider('smokeDensity', '烟雾浓度', '尾流与粒子'),
  spread: slider('spread', '烟雾扩散', '尾流与粒子'),
  turbulence: slider('turbulence', '湍流强度', '尾流与粒子'),
  count: slider('count', '粒子数量', '尾流与粒子'),
  particleSize: slider('particleSize', '粒子大小', '尾流与粒子'),
}

export const dualJetTrailEntry = {
  name: '双喷口 · 六重光焰拖尾',
  type: 'dualJetTrailComponent',
  comFile: './src/components/dualJetTrailComponent.vue',
  previewPath: './preview/dualJetTrail.svg',
  previewPosterPath: './preview/dualJetTrail.poster.svg',
  description: '转向 0° 朝下，90° 朝右，正倾角朝前。点击「载入主题色并编辑」可独立调色，关闭自选色恢复主题。挂载模型时可固定喷口中心并关闭机身与光台。',
  default: { ...defaults },
  // Align the local front with the catalog camera at (5, 5, 5), leaving a slight view of the deck.
  defaultObject3D: { rotation: { x: -0.61764, y: 0.68397, z: 0.4219 } },
  config,
}
