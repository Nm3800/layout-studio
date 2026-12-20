<p align="center">
  <a href="https://nm3800.github.io/layout-studio/demo.html"><img src="docs/assets/layout-studio.png" width="100%" alt="Layout Studio, a visual page builder for React and Tailwind CSS" /></a>
</p>

<h3 align="center">Design a responsive page in your browser. Export React and Tailwind CSS.</h3>
<p align="center">
  <b><a href="https://nm3800.github.io/layout-studio/demo.html">Open editor ↗</a></b> ·
  <a href="https://nm3800.github.io/layout-studio/#download">Download offline HTML</a> ·
  <a href="README.md">简体中文</a>
</p>

**Layout Studio** is an open-source drag-and-drop page builder. The editor runs in a single HTML file with no runtime dependencies. It works offline and requires no account. The interface and built-in text commands are in Chinese.

## Try it in a minute

1. [Open the editor](https://nm3800.github.io/layout-studio/demo.html). Paste `给我一个登录栏` into the command bar at the bottom and press Enter to add a login form. No API key is needed.
2. Drag the handle above the selection to move the entire form. Drag a single field to move it independently. Hold `Alt` to suspend snapping.
3. Enter `换成深色主题` to switch to dark mode. Press `P` to preview, then `Esc` to return.

<p align="center">
  <img src="docs/assets/login-demo.gif" width="70%" alt="Adding a login form, dragging it with distance guides and switching to dark mode" />
  <img src="docs/assets/editor-mobile.png" width="25.8%" alt="Editing a portfolio on a phone" />
</p>

| Control | What it does |
| --- | --- |
| 插入 · Insert | Start with a portfolio, event, newsletter, product or pricing template. Drag any of 17 components onto the canvas. |
| 图层 · Layers | Lock or hide a group, move objects across containers, or select three or more layers to distribute the space between them. |
| 桌面 / 平板 / 手机 · Devices | Adjust the positions for desktop, tablet and phone independently. |
| 导出代码 · Export | Save `Page.tsx` and `theme.css` for a React project with Tailwind CSS. Keep `scene.json` to resume editing on another device. |

The exported form is a UI prototype. Connect authentication and other business logic in your application. Browser drafts are local, so export the scene before clearing site data.

## Optional AI tools

The offline editor recognizes common Chinese commands. For custom layouts, the direct integration sends the command and a summary of visible layers to DeepSeek using the project's [frontend design skill](.agents/skills/frontend-design/SKILL.md). Cloud requests can incur charges. The editor validates each step before applying the entire change as one undoable action.

To use the loopback gateway, set `DEEPSEEK_API_KEY` in your environment and run `python -B frontend-ai/serve.py` with Python 3.9 or newer. Open [the local editor](http://127.0.0.1:8765/design). On Windows, `start-ai.cmd` launches both. The optional local LoRA runs on Qwen2.5-Coder. See the [setup and training notes in Chinese](frontend-ai/README.md).

## Develop locally

```sh
git clone https://github.com/Nm3800/layout-studio.git
cd layout-studio
node --test tests/scene.test.js
python -B tests/test_planner.py
node build-standalone.js
```

Open `index.html` to work on the source files. After rebuilding, copy `index-standalone.html` to `docs/demo.html` to update the hosted version. Both test suites run offline.

[Report an issue](https://github.com/Nm3800/layout-studio/issues) · [MIT License](LICENSE) · [Changelog in Chinese](CHANGELOG.md)
