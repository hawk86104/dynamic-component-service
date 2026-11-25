# Vibe3D Sci-Fi Kit

模型和生成器来自固定的 [Vibe3D 上游提交](https://github.com/vibe-stack/vibe3d/tree/d8f86a02469eb862220c2fa4b2bb1fe4d03b41a3)。模型目录沿用了上游 `assets/prototypes` 和 `src/asset-forge/generator` 的相对路径。首页缩略图来自该提交的 `apps/recorder/public/model-previews/armored-cargo-crate.webp`。

源码仍使用上游的几何生成与材质配方。导入指向宿主的 Three.js r180。WebGL 视图使用上游 GLB 烘焙逻辑生成标准材质，工业工具箱保留箱盖和信号，蒸汽效果属于上游 WebGPU 预览。

MIT 授权随服务从 `public/licenses/vibe3d.txt` 发布。
