<p align="center">
  <img src="docs/assets/banner.svg" alt="Layout Studio — 像画画一样，用鼠标拖出网页布局" width="100%" />
</p>

<p align="center">
  <a href="https://nm3800.github.io/layout-studio/"><img src="https://img.shields.io/badge/%E5%9C%A8%E7%BA%BF%E4%BD%93%E9%AA%8C-Live%20Demo-4f46e5?style=for-the-badge&logo=githubpages&logoColor=white" alt="在线体验" /></a>
  <a href="https://nm3800.github.io/layout-studio/demo.html"><img src="https://img.shields.io/badge/%E7%BC%96%E8%BE%91%E5%99%A8-%E7%AB%8B%E5%8D%B3%E6%89%93%E5%BC%80-22d3ee?style=for-the-badge&logo=googlechrome&logoColor=white" alt="打开编辑器" /></a>
  <img src="https://img.shields.io/badge/React%20%2B%20Tailwind-%E5%AF%BC%E5%87%BA%E5%8D%B3%E7%94%A8-0ea5e9?style=for-the-badge&logo=react&logoColor=white" alt="导出 React + Tailwind" />
  <img src="https://img.shields.io/badge/License-MIT-10b981?style=for-the-badge" alt="MIT License" />
</p>

<h3 align="center">像画画一样，用鼠标拖出你的网页布局。</h3>

<p align="center">
  Layout Studio 是一个长在浏览器里的可视化布局工作台。<br/>
  <b>按住任意元素就能拖到任意位置</b>，松手自动吸附对齐；一句话改布局，一键导出 React + Tailwind。
</p>

---

## 立即体验

| 入口 | 说明 |
| --- | --- |
| 🌐 **[在线预览站](https://nm3800.github.io/layout-studio/)** | 项目介绍 + 页面内嵌的在线编辑器，手机端也适配 |
| ✏️ **[在线编辑器](https://nm3800.github.io/layout-studio/demo.html)** | 打开即用的完整编辑器，数据只保存在你自己的浏览器 |
| 📦 **[单文件版本](index-standalone.html)** | 一个 HTML 就是全部应用，下载后双击离线可用 |

<p align="center">
  <img src="docs/assets/screenshot-desktop.svg" alt="Layout Studio 桌面端界面：左侧组件与模板、中间画布与一句话指令、右侧属性面板" width="920" />
</p>
<p align="center"><sub>桌面端：左侧组件与模板 · 中间画布与一句话指令 · 右侧属性面板　　手机端：同一页面自适应，底部操作条 + 抽屉</sub></p>

<p align="center">
  <img src="docs/assets/screenshot-mobile.svg" alt="Layout Studio 手机端界面" width="250" />
</p>

---

## 它能做什么

| 模块 | 能力 |
| --- | --- |
| **自由拖动（核心）** | 按住任意元素拖到父容器内任意位置；原位自动留占位、容器不塌缩；松手按「元素对齐 / 8px 网格」吸附，青色参考线实时提示 |
| **多选与对齐** | `Shift` + 点击多选，整组保持相对位置一起拖动；左 / 水平居中 / 右、上 / 垂直居中 / 下六向一键对齐 |
| **层级可控** | 拖过的元素自动置顶；置顶 / 置底 / 上移 / 下移一层，`[` `]` 快捷键调整 z 序 |
| **三套断点** | 自由坐标按桌面 / 平板 / 手机分别保存，切换断点或缩放窗口时等比换算并钳制在父容器内 |
| **画布缩放** | 50%–150% 缩放：工具栏按钮、`Ctrl/⌘ + 滚轮`、触屏双指捏合；缩放后拖动落点依旧精准 |
| **原位改字** | 双击标题、正文、按钮、徽章即可原位编辑；`Enter` 确认、`Esc` 取消、点别处自动提交 |
| **一句话指令** | 内置本地中文规则引擎：改标题、换主题、加按钮、换模板……；也可接入任意 OpenAI 兼容接口，模型只返回受约束的 ops，由编辑器校验后应用 |
| **组件库** | 13 种组件：横向容器、区块、卡片、三栏 / 双列 / 四列网格、标题、正文、按钮、输入框、图片（本地上传）、徽章、分割线；标题 / 正文支持色调与字重 |
| **模板与草稿** | 2 套现成模板一键载入；最多 10 份本机草稿保存 / 载入 / 删除；自动保存当前场景 |
| **导入导出** | 导出 React + Tailwind 的 `Page.tsx`、`theme.css`、`scene.json`；支持选文件或粘贴 JSON 导入还原 |
| **撤销重做** | 每一步操作（拖动、对齐、改字、导入、恢复模板……）都可撤销 / 重做 |
| **数据本地** | 不注册、不登录、无后端；场景、草稿、API 配置全部只存在浏览器 localStorage |

---

## 快捷键

| 操作 | 快捷键 / 手势 |
| --- | --- |
| 自由摆放元素 | 按住元素拖动（按住 `Alt` 临时关闭吸附） |
| 多选 / 整组拖动 | `Shift` + 点击，然后直接拖动其中一个 |
| 微调选中自由元素 | 方向键 1px，`Shift` + 方向键 10px |
| 原位编辑文字 | 双击文字元素 |
| 缩放画布 | `Ctrl/⌘` + 滚轮、双指捏合，或工具栏 `− 100% ＋` |
| 调整层级 | `]` 上移一层，`[` 下移一层 |
| 复制 / 删除 | `Ctrl/⌘ + D` / `Delete`（或 `Backspace`） |
| 撤销 / 重做 | `Ctrl/⌘ + Z` / `Ctrl/⌘ + Y`（或 `Ctrl/⌘ + Shift + Z`） |

---

## 快速开始

### 直接使用

- 打开 **[在线编辑器](https://nm3800.github.io/layout-studio/demo.html)**；
- 或者下载仓库里的 [`index-standalone.html`](index-standalone.html)，双击用浏览器打开，离线也能用；
- 或者把整个仓库拉到本地，用浏览器打开 `index.html`（需要和其余源文件放在同一目录）。

### 本地修改与重新构建

项目没有任何 npm 依赖，只有原生 HTML / CSS / JavaScript。改完源码后运行构建脚本，把四个源文件内联成一个单文件 HTML：

```bash
# 1. 编辑 index.html / scene.js / app.js / styles.css / scene.css 后重新构建
node build-standalone.js

# 2. 把新构建同步到在线体验页（docs/demo.html）
cp index-standalone.html docs/demo.html      # Windows PowerShell: Copy-Item index-standalone.html docs/demo.html
```

推送到 `main` 后，GitHub Actions 会自动把 `docs/` 发布到 GitHub Pages。

### 项目结构

```text
layout-studio/
├─ index.html              # 编辑器页面骨架（桌面 / 手机共用同一份）
├─ scene.js                # 场景模型：Schema 校验、ops、模板、指令解析、React / CSS / JSON 导出
├─ app.js                  # 编辑器交互：拖拽引擎、多选对齐、缩放、属性面板、历史、草稿、导入导出
├─ styles.css              # 编辑器界面样式（弹性布局，≤820px 自动变手机形态）
├─ scene.css               # 画布内的页面渲染样式
├─ build-standalone.js     # 零依赖打包脚本：生成 index-standalone.html
├─ index-standalone.html   # 单文件构建产物
├─ docs/                   # GitHub Pages 站点（项目介绍页 + 在线 Demo + 视觉素材）
└─ .github/workflows/      # 自动部署 Pages 的工作流
```

---

## 布局即数据

整个页面是一棵受约束的场景树，保存在 `scene.json` 里。自由定位节点除了常规属性外，还带有 `free / x / y / w / z` 与按断点保存的 `freeBy`：

```json
{
  "version": 1,
  "theme": { "accent": "blue", "mode": "light", "radius": "md", "font": "sans" },
  "root": {
    "id": "root",
    "type": "Stack",
    "props": { "gap": 9, "pad": 9, "maxW": "page" },
    "children": [
      {
        "id": "n_heading",
        "type": "Heading",
        "props": {
          "text": "把团队的想法，更快变成产品",
          "level": 1,
          "tone": "default",
          "weight": "medium",
          "free": true,
          "x": 120, "y": 64, "w": 560, "z": 2,
          "freeBy": {
            "mobile": { "x": 24, "y": 48, "w": 340, "pw": 390 }
          }
        }
      }
    ]
  }
}
```

- **节点类型**：`Stack / Grid / Heading / Text / Button / Input / Image / Badge / Divider`
- **6 种操作（ops）**：`add_node` / `remove_node` / `move_node` / `update_props` / `convert_node` / `set_theme`
- **导出**：`Page.tsx`（React + Tailwind，自由节点输出 `absolute` + 精确坐标）、`theme.css`（主题 token）、`scene.json`（唯一数据源）
- **AI 协作**：模型只被允许返回 ops 列表；`scene.js` 的 `applyOps` 会逐条校验，非法输出自动重试，最终回退本地规则

### 关于 AI 接口（可选，不填也能用）

1. 点右上角「API 设置」，填写任意 OpenAI 兼容接口的 **Base URL**、**API Key**、**模型名称**，可先点「测试连接」；
2. Key 只保存在当前浏览器的 `localStorage`，由浏览器直连你填写的地址，不经过任何中间服务器；
3. 直接用 `file://` 打开时，部分接口可能被浏览器跨域（CORS）拦截——请使用[在线编辑器](https://nm3800.github.io/layout-studio/demo.html)，或通过本地 HTTP 服务器打开，或换用支持浏览器直连的接口；
4. 不填写时，所有指令由内置本地规则解析，核心功能完全可用。

---

## 已知边界

- 建议使用较新的 Chrome / Edge / Firefox / Safari；界面针对桌面鼠标与手机触控分别做了适配。
- 数据只存在当前浏览器：清缓存或换设备不会同步，重要布局请导出 `scene.json` 或保存草稿。
- 草稿最多 10 份，超出会提示；`scene.json` 导入前会做完整 Schema 校验，非法文件会被拒绝并提示原因。
- 自由元素的横向范围受父容器宽度约束：如果父容器被挤得很窄，元素会被钳制在容器内，需要先放宽容器或让更多兄弟元素一起自由定位。

---

## 反馈与许可

- 遇到 bug 或有想法，欢迎提 [Issue](https://github.com/Nm3800/layout-studio/issues)。
- 项目基于 [MIT License](LICENSE) 开源，随意使用、修改、分发。
- 如果这个项目让你觉得「拖一拖就排好版」还不错，点个 Star ⭐ 就是最好的鼓励。

<p align="center"><sub>Made with vanilla HTML / CSS / JS · 无框架、无依赖、无后端</sub></p>
