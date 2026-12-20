# Layout Studio 更新日志

[打开编辑器](https://nm3800.github.io/layout-studio/demo.html) · [下载离线版](https://nm3800.github.io/layout-studio/#download) · [返回项目首页](README.md)

## 2026-12-20 · 从中文指令到可编辑区块

在底部输入 `给我一个登陆栏`，可以直接生成包含标题、邮箱、密码和登录按钮的卡片。整块拖动、逐项修改和撤销都可用。这个例子在离线模式下也能执行。

### 画布与组件

- 组件库扩充至 17 种，新增登录栏、注册表单、搜索栏和可编辑商标。商标可独立导出 SVG。
- 模板扩充至 5 套，新增设计师作品集、创意大会和山野来信。
- 元素可以跨出父容器自由摆放。拖动时显示吸附线与相邻间距，多选至少三个元素后支持水平或垂直等距分布。
- 图层面板支持锁定与隐藏。新增全屏预览、快捷键帮助、移动端抽屉、长按拖动与触屏多选。

### 中文指令与 AI

- 增加 DeepSeek 直连与前端设计 Skill，可组合嵌套区块、向指定容器添加元素，或对选区微调字号、边框与颜色。多步操作通过校验后一次提交。
- 修复登录表单的 `copy` 字段解析错误，识别「登陆栏」「登录栏」「登录框」等说法，区分登录表单与单独的登录按钮。
- 保留无需密钥的离线规则、兼容接口和可选本机推理。仓库提供 Qwen2.5-Coder 的 LoRA 适配器、训练样本生成脚本和评估记录。[查看配置](frontend-ai/README.md)

### 升级与兼容

- 原有 v1 场景可以直接导入。隐藏的图层保留在场景文件中，预览和 React 导出会跳过这些图层。
- 更新 [单文件版](index-standalone.html) 与 [在线演示](https://nm3800.github.io/layout-studio/demo.html)。从旧版迁移或更换浏览器前，建议先导出 `scene.json`。
- [24 项编辑器测试](tests/scene.test.js) 与 [9 项接口测试](tests/test_planner.py) 可离线运行，覆盖新增组件、旧场景兼容、选区保护与错误处理。

[查看本次功能代码](https://github.com/Nm3800/layout-studio/compare/8739d0b...556628e) · [反馈问题](https://github.com/Nm3800/layout-studio/issues)
