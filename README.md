<p align="center">
  <a href="https://nm3800.github.io/layout-studio/demo.html"><img src="docs/assets/layout-studio.png" width="100%" alt="Layout Studio — 在浏览器里设计网页，导出 React 与 Tailwind CSS" /></a>
</p>

<h3 align="center">用中文生成组件，在画布上拖到位，导出 React + Tailwind CSS。</h3>
<p align="center">
  <b><a href="https://nm3800.github.io/layout-studio/demo.html">打开编辑器 ↗</a></b>　·　
  <a href="https://nm3800.github.io/layout-studio/#download">下载离线版</a>　·　
  <a href="CHANGELOG.md">更新日志</a>　·　
  <a href="README.en.md">English</a>
</p>

**Layout Studio** 是一个开源的可视化网页编辑器。直接在浏览器里搭建作品集、产品页或表单。编辑器只需一个 HTML 文件，免安装、免注册，离线也能用中文指令改布局。

## 从「给我一个登录栏」开始

1. [打开编辑器](https://nm3800.github.io/layout-studio/demo.html)，在底部输入 `给我一个登录栏`，按回车。这个例子不需要 API Key。
2. 拖动选区上方的手柄移动整张卡片，或单独拖动输入框和按钮。双击按钮就能改字。
3. 输入 `换成深色主题`，切到「手机」查看窄屏效果。按 `P` 预览，按 `Esc` 返回。

<p align="center">
  <a href="https://nm3800.github.io/layout-studio/demo.html"><img src="docs/assets/login-demo.gif" width="70%" alt="操作实录：输入中文指令生成登录栏，拖动卡片时显示间距，最后换成深色主题" /></a>
  <a href="docs/assets/editor-mobile.png"><img src="docs/assets/editor-mobile.png" width="25.8%" alt="手机上的 Layout Studio 作品集编辑界面" /></a>
</p>

[查看桌面大图](docs/assets/editor-desktop.png) · [体验五套模板](https://nm3800.github.io/layout-studio/) · [查看本次更新](CHANGELOG.md)

## 哪些地方可以继续改？

| 想做的事 | 在编辑器中操作 |
| --- | --- |
| 搭出页面 | 从作品集、创意大会、山野来信、SaaS 落地页或定价页开始。也可以把 17 种组件直接拖进画布。 |
| 调整位置 | 把元素拖出原容器，参考吸附线和实时距离摆放。按住 `Alt` 临时关闭吸附，取消自由定位可恢复原排版。 |
| 排齐一组卡片 | `Shift` 多选后整组移动。选中至少三个元素，按水平或垂直方向等距分布。 |
| 保留两个方案 | 锁定不想动的图层，隐藏暂时不用的内容。隐藏项仍保存在草稿中，预览和 React 导出会跳过它们。 |
| 适配手机 | 桌面、平板和手机分别保存位置。触屏支持双指缩放、长按拖动和图层多选。 |
| 设计品牌标识 | 输入 `给我生成一个商标`，调整图形、文字、尺寸和颜色，再下载 SVG。 |

## 用中文改稿

| 模式 | 可以试试 | 准备工作 |
| --- | --- | --- |
| 本地规则 | `生成三个不同风格的按钮`，选中一个再输入 `加上 2px 红色边框` | 打开即用，无需联网 |
| DeepSeek 直连 | `做个预约区，姓名和电话并排，下面放一个绿色的预约按钮` | 配置自己的密钥，使用项目内的 [前端设计 Skill](.agents/skills/frontend-design/SKILL.md) |
| 本机前端 LoRA | `生成一个渐变按钮` | 准备 Qwen2.5-Coder 基座，加载仓库内的适配器 |

直连模式下，DeepSeek 用原生组件组合区块。编辑器检查目标图层和属性，所有步骤通过后一起应用，可以一次撤销。Windows 用户可设置环境变量 `DEEPSEEK_API_KEY`，双击 `start-ai.cmd` 启动本机网关。仅使用直连时需要 Python 3.9+，无需下载本机模型。

> 启用云端助手会将指令和页面上下文发送给所选服务，可能产生费用。草稿保存在当前浏览器，跨设备编辑请导出场景文件。详见 [接口配置、数据范围和可选联合模式](frontend-ai/README.md)。

## 从设计到代码

点击「导出代码」，按需要保存以下文件。

| 文件 | 用途 |
| --- | --- |
| `Page.tsx` | React 页面组件，使用 Tailwind CSS 工具类。自由摆放的元素保留绝对定位。 |
| `theme.css` | 在项目中引入这份样式，复用画布的颜色、圆角和字体。 |
| `scene.json` | 保留图层树、隐藏内容与各端的坐标。重新导入可继续编辑，兼容旧版 v1 场景。 |

表单与搜索栏提供可编辑的前端界面。登录验证、数据提交和搜索服务由使用方接入。导出后请在目标设备上检查自由定位元素的位置。

<details>
<summary><b>快捷键与手势</b></summary>

| 操作 | 快捷键 |
| --- | --- |
| 查看帮助或聚焦指令栏 | `?` 或 `/` |
| 缩放画布 | `Ctrl / ⌘` + 滚轮，或双指捏合 |
| 微调位置 | 方向键移动 1 px，按住 `Shift` 移动 10 px |
| 调整层级 | `[` 降一层，`]` 升一层 |
| 锁定或隐藏 | `L` 或 `H` |
| 复制或删除 | `Ctrl / ⌘ + D` 或 `Delete` |
| 撤销或重做 | `Ctrl / ⌘ + Z` 或 `Ctrl / ⌘ + Shift + Z` |

</details>

<details>
<summary><b>本地开发、构建与测试</b></summary>

```bash
git clone https://github.com/Nm3800/layout-studio.git
cd layout-studio
node --test tests/scene.test.js
python -B tests/test_planner.py
node build-standalone.js
```

- 直接在浏览器打开 `index.html` 可调试编辑器。核心使用原生 HTML、CSS 和 JavaScript，无需安装 npm 包。
- [scene.js](scene.js) 管理场景树、校验、模板与导出。[app.js](app.js) 处理拖动、属性、历史和指令。[frontend-ai](frontend-ai/) 提供可选网关、训练代码和适配器。
- 构建后将 `index-standalone.html` 复制到 `docs/demo.html`。推送对 `docs/` 的更改到 `main` 会触发 [GitHub Pages 部署](.github/workflows/deploy-pages.yml)。
- 场景和接口测试都可以离线运行。需要本机推理时再按 [模型说明](frontend-ai/README.md) 准备额外依赖。

</details>

## 反馈与许可

遇到问题？欢迎在 [Issues](https://github.com/Nm3800/layout-studio/issues) 附上浏览器版本、操作步骤、实际结果和期望效果。请先移除截图与示例中的密钥和个人信息。

[MIT License](LICENSE) · [English documentation](README.en.md) · [在线编辑器](https://nm3800.github.io/layout-studio/demo.html)
