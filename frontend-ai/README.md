# Layout Studio 中文前端助手

## 在 Windows 使用

1. 双击 `start-ai.cmd` 启动[本机编辑器](http://127.0.0.1:8765/design)。配置了 DEEPSEEK_API_KEY 且没有其他偏好时默认显示「DeepSeek · 设计」。如有旧偏好，在底部选择「DeepSeek 直连 · 前端设计 Skill」。保留命令窗口，按 Ctrl+C 可退出。服务重启后应刷新页面。
2. 单独打开 `index-standalone.html` 时也可以手动输入密钥直连。若浏览器阻止跨域请求，可改用本机编辑器。文件页面与 HTTP 页面各自保存草稿，可以通过 scene.json 在两者间迁移。
3. 试试下面的中文指令。小修改直接应用。换整页前会要求确认。多个步骤全部通过校验后才会写入，按 Ctrl+Z 可一起撤销。

| 想做的事 | 示例 |
| --- | --- |
| 生成矢量标志 | 给我生成一个商标 |
| 修改品牌 | 商标文字改成「云岚」 / 商标换成山峰造型 / 商标改成紫色 |
| 比较按钮样式 | 给我做三个不同风格的按钮 |
| 自定义按钮 | 生成一个渐变按钮，文字为「立即预约」，加上 2px 红色边框 |
| 改选中元素 | 给它加上边框 / 去掉边框 / 往右移 20px |
| 调整标题或正文 | 选中文字后说「变大一点」或「再小点」，也可说「标题字号调大 4px」或「正文设为 18px」 |
| 添加区块 | 我想在最底下放上邮箱订阅表单 |
| 登录栏 | 给我一个登陆栏 |
| 自定义组合 | 做个优惠码兑换区，包含标题、优惠码输入框和兑换按钮 |
| 放进现有区块 | 在选中的卡片里加一个「限时」徽章 |
| 改整页 | 把整页换成产品落地页，主色换成紫色，标题改为星河协作 |

商标可以改名、调大小和颜色、切换六种矢量图案，或在属性面板点「下载 SVG 商标」。这是可编辑的标志设计草案。组件可继续拖动、设属性和导出。用中文分号分开较复杂的步骤，单次最多 8 步。位置指令请先选中目标并单独执行。整页替换以现有五套可编辑模板为基础。表单、搜索等是前端布局示例，未连接业务服务。

调整字号会保留标题级别、文案和拖动位置。相对调整以各端当前字号为起点，标题默认增减 4 px，正文增减 2 px。指定确切字号时，桌面和手机使用同一个值，范围为 8 到 160 px。属性面板可分别微调桌面和手机字号。

## DeepSeek 直连与前端设计 Skill

直连时，DeepSeek 是唯一的生成模型。本机网关使用 Python 3.9 及以上版本的标准库，从环境变量取密钥，读取项目内的 [SKILL.md](../.agents/skills/frontend-design/SKILL.md) 正文作为系统提示，向官方对话接口请求一次 JSON 方案。直连无需 GPU、Qwen、PyTorch 或 LoRA。每次生成或测试可能产生费用，测试只使用示例。请求失败时保留原指令和画布，不会自动重试或切换模型。

编辑器将设计动作映射到原生组件，校验目标、锁定、样式和尺寸，再一次性提交。按 Ctrl+Z 可撤销整个组合。直连模式可用纵向、横向和网格容器嵌套组件。选中外层容器后拖动顶部手柄可移动整个区块，每个子图层也能单独编辑和拖动。

简单的登录、注册、搜索、订阅与联系表单可用离线指令添加。若直连返回的单个新增动作格式有误，且指令只要求其中一种表单，编辑器会提示使用内置表单。多步操作、自定义子树和指定容器的修改仍须全部校验通过。明确指定方向与像素的移动指令由编辑器直接计算。

更新 Skill 后，本机网关会在下一次请求时重新读取。单文件的 Skill 在构建时内嵌，修改后在项目根目录执行 `node build-standalone.js` 并同步 `docs/demo.html`。

## 文件与环境

- 单文件编辑器和离线规则没有运行时依赖。单独选择「本机前端 LoRA」时仅在本机推理，无需云端密钥。
- 仓库包含 LoRA 适配器，不含约 3.09 GB 的基座和 PyTorch 环境。Windows 启动器默认把本地环境放在 `.local-ai/`。若已准备好 `ai-env` 和 `qwen-coder`，可将两者的共同父目录写入本机的 `.local-ai/runtime.txt` 第一行。请只选择自己信任的 Python 环境。
- 只有需要离线 LoRA 或联合模式时才需要下载本机模型。新机器可安装 [uv](https://docs.astral.sh/uv/)，退出已有服务后联网运行一次 `start-ai.cmd --lora`。启动器会在项目下的 `.local-ai` 准备 Python 3.11、PyTorch 和固定版本的 Qwen 基座。请预留约 20 GB 可用空间。本机推理首次调用时才加载权重。
- 如果已有兼容的 PyTorch 环境和本地基座，可手动启动 `python -B frontend-ai/serve.py --base "模型目录"`。端口 8765 被其他应用占用时请先关闭占用该端口的程序。
- 两种 DeepSeek 模式发送指令、主题、选中图层 ID 和最多 49 个可见图层的摘要。摘要含图层类型、父子关系和截短的文案，直连还包含断点和选中图层的部分样式。不会附带图片数据、隐藏图层或草稿历史。选择「其他 OpenAI 兼容接口」时浏览器仍向所配置的接口发送精简后的场景 JSON。
- 本机服务读取 DEEPSEEK_API_KEY，前端只能看到是否已配置。也可在设置页输入自己的密钥，联合模式下该密钥由本机 Python 服务转交 DeepSeek。默认只保存在当前标签页，勾选长期保存才会明文写入 localStorage。点「清除配置」可移除浏览器保存的密钥。

## 可选的联合生成流程

1. DeepSeek 将自然语言拆解为含简短动作指令和设计参数的 JSON 方案，最多 8 步。一次执行只向 DeepSeek 发一次请求。
2. 本机 Qwen2.5-Coder 加载本项目的 LoRA，逐步识别动作。DeepSeek 返回的操作对象不能替代本机推理。LoRA 适配器的权重与 Qwen 基座匹配，不会上传到 DeepSeek。
3. 编辑器结合选区和图层树校验类型、属性、锁定状态和整页替换。步骤全部通过后一次写入。用户可取消，或一次撤销全部改动。联合模式失败时保留原指令和画布，提示具体原因。点「仅本次用本机重试」可使用本机 LoRA 和离线规则，不再请求云端。按像素移动的快捷指令直接按本地几何计算执行。
4. 新版默认模型为 deepseek-flash，官方接口使用 [JSON Output](https://api-docs.deepseek.com/zh-cn/guides/json_mode/)。如有旧版服务仍在运行，请先关闭旧版，再启动新版并刷新页面。

## 本机 API

仅监听 127.0.0.1。请勿将端口暴露到公网。服务不记录请求内容。直连与联合接口仅允许本机编辑器同源页面使用本机环境变量，另需当前服务的会话标识。从其他本机客户端调用时须自带 DeepSeek Bearer 密钥。离线端点不使用密钥。

- `POST /v1/studio/design` 为直连端点。请求示例为 `{"command":"给我生成一个商标","context":{},"model":"deepseek-flash"}`，返回含 skill、steps、model 和 tokens 的方案，例如 `{"skill":"frontend-design","steps":[{"add":"logo","props":{"motif":"orbit","text":"星野"}}]}`。
- `POST /v1/studio/edit` 为可选的联合端点。请求结构与直连相同，返回含 command、plan、params、target 的 steps 数组。两个端点每次均调用一次 DeepSeek，指令上限为 1500 字符。
- `GET /health` 返回设备和模型状态
- `GET /v1/models` 返回可用模型
- `POST /v1/chat/completions` 只在本机推理，读取最后一条 user 消息，最多 512 个字符，返回编辑动作，字段在 `choices[0].message.content`，类型为 JSON 字符串

```powershell
$payload = @{
  model = 'layout-studio-frontend'
  messages = @(@{role='user'; content='给这个加上边框'})
} | ConvertTo-Json -Depth 4
$result = Invoke-RestMethod -Method Post -Uri 'http://127.0.0.1:8765/v1/chat/completions' -ContentType 'application/json' -Body ([Text.Encoding]::UTF8.GetBytes($payload))
$result.choices[0].message.content
```

服务只负责识别意图。例如 `{"selected":{"border":true}}` 由编辑器结合当前选区解析并验证。复杂指令的拆分、相对位移、精确文案、多个按钮及颜色匹配由编辑器处理。单独调用 API 不会改变浏览器里的画布。

## 旧版联合接口实测（不计入直连测试）

使用独立示例画布完成了 3 次 DeepSeek → 本机 LoRA → 编辑器联调，均返回 HTTP 200。每组确认应用后，撤销一次即可回到初始示例。

| 测试 | 实际结果 | DeepSeek 返回的 token 用量 |
| --- | --- | ---: |
| 给我生成一个商标 | 蓝色折纸图形、Forma 字标、48 px | 851 |
| 绿色胶囊按钮和 2 px 蓝色边框 | 按钮文案为“预约演示”，两步合并提交 | 891 |
| 产品落地页、紫色主色和新标题 | 切换布局、设置主题、主标题改成“星河协作” | 867 |

[示例返回数据](../tests/hybrid.samples.json) 可通过下方 Node 测试离线回放。通过这些示例并不保证其他开放式指令都能成功。

## 训练与评估

[Qwen2.5-Coder-1.5B-Instruct](https://huggingface.co/Qwen/Qwen2.5-Coder-1.5B-Instruct/tree/2e1fd397ee46e1388853d2af2c993145b0f1098a) 是所用基座，目录中的适配器采用 PEFT LoRA。训练使用 1,921 条程序生成的中文动作样本，不含用户项目、聊天或草稿。目标层为 q、k、v、o 投影，秩 16，alpha 32，可训练参数 4,358,144。每批 7 条，2 轮共 550 步，仅计算回答部分的损失。

在项目根目录、已准备的 CUDA BF16 环境中运行以下命令可重训到独立目录。用于训练的权重及依赖版本见 `examples.py`、`requirements.txt` 和启动脚本。

```powershell
python -B frontend-ai/train.py --base "模型目录" --batch 7 --out .local-ai/retrained
node --test tests/scene.test.js
python -B tests/test_planner.py
```

[评估记录](adapter/evaluation.json) 逐条列出模型回答和目标。相同短系统提示、贪心解码、最多 40 个新 token，比较解析后 JSON 是否完全相同。微调前 0/36，微调后 36/36。截图中的“给我生成一个商标”仅用于留出测试。测试集使用独立措辞，覆盖同一套动作类型。这衡量的是固定格式的指令识别，无法推算任意前端开发需求的正确率。未知意图可能识别错误，建议检查画布，必要时撤销或拆成短句。
