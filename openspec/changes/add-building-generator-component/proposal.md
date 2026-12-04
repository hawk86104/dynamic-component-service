## Why

场景里需要能按楼层、占地和立面参数重新生成的港式街楼，方便重复布置不同尺寸和外观的建筑。

## What Changes

- 新增「港式建筑生成器」动态组件，复用 BuildingGeneratorThreeJS 的随机布局算法、模型零件和贴图。
- 在服务的参数面板提供原项目 `building settings` 分组。迁移范围为建筑模型与建筑参数。
- 在首页「数字资产」提供实况多帧 WebP 和首帧封面。

## Capabilities

### New Capabilities

- `building-generator`: 通过建筑参数生成可复用的 Three.js 建筑，支持局部材质更新和目录动图。

### Modified Capabilities

无。

## Impact

变更涉及组件目录、`src/dcsConfig.ts`、组件素材与首页预览。回滚时撤销目录注册，并移除本次新增的组件、署名和预览文件。
