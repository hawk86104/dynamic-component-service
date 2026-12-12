# 双喷口 · 六重光焰拖尾

在组件列表搜索「双喷口」，或进入 `/#/preview/dualJetTrailComponent`。目录卡片使用 SVG 示意图。预览页可关闭通用菜单里的「显示网格」「显示轴」，保留随喷流变化的局部网格光台。

| 菜单 | 使用方法 |
| --- | --- |
| 尾流主题 | `amber` 琥珀星芒、`ice` 电弧气泡、`silk` 青粉光丝、`prism` 紫红菱晶、`cyber` 脉冲爱心、`bat` 绿烟蝙蝠 |
| 方向与喷口 | 局部 -Y 为默认方向。`angle` 为 90° 时朝 +X，180° 朝上。`tilt` 为 90° 时朝 +Z。旋转包括机身和光台。 |
| 自定义配色 | 点「载入主题色并编辑」复制当前主题的四种颜色，再修改焰心、光束、烟雾和粒子。自选色开启时，切换主题只改变造型。关闭自选色后重新跟随主题。 |
| 尾流与粒子 | 长度和间距用局部单位。浓度、粒子数分别设为零可以单独关闭烟雾、粒子。暂停后仍可调参。 |

## 挂载到模型

将组件放在模型的喷口节点下，用 `spacing` 对齐两个出口。默认按效果整体居中；启用 `lockOrigin` 后，两个出口的中点固定在父节点原点。

```vue
<script setup lang="ts">
import DualJetTrail from './components/dualJetTrailComponent.vue'
</script>

<template>
  <DualJetTrail
    theme="ice"
    :lock-origin="true"
    :show-engine="false"
    :show-floor="false"
    :spacing="0.62"
    :length="4.7"
    :angle="0"
    :tilt="0"
  />
</template>
```

组件在 TresCanvas 内使用，建议深色背景与等比缩放。光束和烟团在局部空间生成，随父节点运动，不记录世界空间历史轨迹。辉光和光台反射由局部着色器模拟，不更改宿主场景的后期处理。
