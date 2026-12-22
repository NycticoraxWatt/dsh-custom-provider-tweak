# DSH 自定义模型提供方设置插件（0.3 适配版）

面向 **DeepSeek Harness `0.3.0-rc.4`** 的社区适配分支。为自定义模型提供方配置请求头、默认思考等级和 OpenAI 协议兼容项，并在模型设置页底部配置全局请求头。提供方设置只在点击“编辑”或创建自定义提供方时显示在原生配置表单内部，折叠的提供方行保持 Harness 原样。

本仓库 [NycticoraxWatt/dsh-custom-provider-tweak](https://github.com/NycticoraxWatt/dsh-custom-provider-tweak) 由 [NycticoraxWatt](https://github.com/NycticoraxWatt) 维护，改编自 [supersealwqas/dsh-custom-provider-settings](https://github.com/supersealwqas/dsh-custom-provider-settings)（MIT）。仓库名使用 `tweak` 以区别于上游；为兼容现有 profile 配置，npm 包名、插件名和配置命名空间仍保留为 `dsh-custom-provider-settings`。本分支版本为 **0.12.0**，**没有发布到 npm**；npm 上的同名包是上游的 0.2.2 适配版，不是本分支。

> 兼容范围：本分支以 DSH `0.3.0-rc.4` 为验证基线。仍在使用 DSH `0.2.2` 的用户请安装上游 `0.10.0`，不要混用本分支。

## 这个适配版提供什么

- 在“设置 → 模型”底部提供**全局模型请求头**卡片，可填写 `User-Agent`（含预设）及任意其他请求头；清空后恢复 Harness 原有请求头行为。
- 点击自定义提供方的**编辑**按钮，或在“添加模型提供商 → 自定义模型 API”中创建提供方时，在原生配置表单内部显示可折叠的**请求头与兼容设置**：
  - 提供方局部 `User-Agent` 和其他请求头；同名时局部值覆盖全局值。
  - 提供方默认思考等级。
  - `openai-completions` 的思考参数格式（`thinkingFormat`）。
  - 使用 `system` 角色发送系统提示词（DSH 原生 `compat.supportsDeveloperRole: false`）。
- 提供方扩展字段**随原生“保存”或“创建提供商”按钮一起保存**，没有第二个保存按钮；点击原生“取消”不会保存这些草稿。折叠的提供方行、未编辑状态与非插件界面一致。
- “获取可用模型”会使用当前编辑或创建表单中**尚未保存的局部请求头草稿**；全局请求头使用已保存的值。请求经插件自己的 Host Remote 发出，桌面和网页端都不依赖额外的本地 HTTP 服务。
- 保存只写入本插件负责的路径，不重建或覆盖提供方下面的 `models`、模型能力、密钥引用或其他原生字段。
- 界面全部使用 DSH 的原生设计令牌（`--dsw-radius-*`、`--dsw-alias-settings-card-*`、按钮、输入框、边框和文字颜色），同时适配浅色与深色主题。

### 模型输入与思考等级已改用 DSH 原生控件

DSH `0.3.0-rc.4` 的模型编辑器已经原生支持每个模型的输入模态（文本 / 图片）和 `reasoningEfforts` 等级映射。因此本适配版**移除了上游 0.10.0 中重复插入的模型能力编辑器**，避免两个编辑器争抢同一字段。展开模型行后，直接使用原生的“输入类型”“推理等级”等控件即可；已有配置无需迁移。

## 安装

先完全退出目标 DeepSeek Harness 实例，再安装并重新启动。`web` 和 `desktop` profile 相互独立。

### 方式一：Release 的 TGZ 包（推荐）

从 [本仓库 Releases](https://github.com/NycticoraxWatt/dsh-custom-provider-tweak/releases/latest) 下载 `dsh-custom-provider-settings-0.12.0.tgz`。

桌面端使用程序自带的 CLI（路径按实际安装位置替换）：

```powershell
$desktopCli = 'C:\Program Files\DeepSeek Harness\resources\runtime\cli\bin\dsh.cmd'
& $desktopCli plugin --profile desktop add (Resolve-Path .\dsh-custom-provider-settings-0.12.0.tgz).Path
```

网页端 CLI：

```powershell
npx --yes -p @deepseek-ai/dsh@0.3.0-rc.4 dsh plugin --profile web add (Resolve-Path .\dsh-custom-provider-settings-0.12.0.tgz).Path
```

### 方式二：从 GitHub 源码安装

在 DSH `0.3.0-rc.4` 自带的 CLI 中：

```powershell
& $desktopCli plugin --profile desktop add github:NycticoraxWatt/dsh-custom-provider-tweak#main
```

安装过程仍会从 npm 获取运行依赖。如果所使用的包管理器不接受上述 GitHub 简写，请改用 Release TGZ 或本地打包。

### 本地打包（开发）

需要 Node.js `24.22.3` 或 `26.13.1+`：

```powershell
npm ci
npm test
New-Item -ItemType Directory -Force .\dist | Out-Null
npm pack --pack-destination .\dist
& $desktopCli plugin --profile desktop add (Resolve-Path .\dist\dsh-custom-provider-settings-0.12.0.tgz).Path
```

重新打包同版本测试时请换一个新文件名或先卸载旧包，避免包管理器沿用同路径缓存。

### 卸载

```powershell
& $desktopCli plugin --profile desktop remove dsh-custom-provider-settings
```

## 使用方法

1. 打开“设置 → 模型”。
2. 页面底部是“全局模型请求头”。修改后点击这张卡片自己的“保存”。
3. 点击带“自定义”标记提供方的“编辑”，或者点击“添加模型提供商 → 自定义模型 API”创建新提供方。只有在原生配置表单打开时，模型列表下方才会出现“请求头与兼容设置”；折叠的提供方行不会显示插件区域。
4. 在该区域填写请求头、默认思考等级、思考参数格式或 system 角色兼容项，然后点击配置底部的原生“保存”或“创建提供商”按钮。插件字段与原生字段一起提交；点击“取消”会丢弃这些草稿。
5. 需要配置模型的图片输入或每模型思考等级时，展开原生配置中的模型行，使用原生的“输入类型”“推理等级”控件；它们也会随同一个原生保存按钮保存。
6. 配置完成后新建对话并选择模型使用。

### 创建提供方时即可配置并使用请求头

在“自定义模型 API”创建表单中，原生模型列表和底部按钮之间会出现“请求头与兼容设置”。可以先填写局部请求头，再点击“获取可用模型”：发现请求会携带这些尚未保存的请求头，并合并已保存的全局请求头。选择模型并点击原生“创建提供商”后，提供方资料和插件字段会一起保存，无需先创建、再编辑。若选择其他 API 协议，表单中的思考参数格式和 system 角色选项会按该协议自动调整。

全局请求头会作用于所有模型渠道的请求；局部请求头、默认思考等级和兼容设置只出现在带“自定义”标记的已声明提供方的编辑/创建表单中。

## 保存的配置

插件继续使用上游 `0.10.0` 兼容的配置字段。DSH `0.3.0-rc.4` 将用户覆盖保存在对应 profile 的 `cordis.patch.yml`：

```yaml
- id: dsh-custom-provider-settings
  name: dsh-custom-provider-settings
  config:
    globalHeaders:
      User-Agent: my-global-client/1.0
      X-Global: all-models

- id: llm-pi-ai
  name: '@deepseek-ai/dsh-llm-pi-ai'
  config:
    providers:
      my-relay:
        displayName: My Relay
        apiKeyEnv: MY_RELAY_API_KEY
        api: openai-completions
        baseURL: https://relay.example/v1
        headers:
          User-Agent: relay-client/1.0
          X-Relay: relay-value
        reasoning: high
        compat:
          thinkingFormat: deepseek
          supportsDeveloperRole: false
        models:
          - id: example-model
            name: Example
            input: [text, image]
            reasoningEfforts:
              low: low
              medium: medium
              high: high
```

API 密钥和其他秘密仍由 Harness 的原生凭据字段管理，不要写进请求头。请求头合并顺序为：Harness 默认值 → 已保存的全局请求头 → 自定义提供方局部请求头，因此局部同名字段优先级最高。

`User-Agent` 输入框提供以下预设，也可以填写任意其他值：

- `claude-cli/2.1.161 (external, cli)`
- `claude-cli/2.1.161`
- `claude-code/1.0.0`
- `claude-code/0.1.0`
- `Kilo-Code/1.0`

## 与上游 0.10.0 的主要差异

- `engines.dsh` 为 `^0.3.0-rc.4`，`engines.node` 为 `^24.22.3 || >=26.13.1`；DSH 对等依赖更新为 Cordis `~4.2.1` 和 `dsh-typert-protocol ^0.3.0-rc.4`。
- 全局请求头继续使用官方 `settings.models.footer` 槽位；`settings.models.provider-card` 只作为不可见的提供方锚点。因为 DSH `0.3.0-rc.4` 的提供方编辑器和创建表单内部没有扩展槽位，适配版用 `MutationObserver` 仅在编辑/创建表单打开时把独立的 React 根挂载到原生表单内部，关闭后卸载；折叠行与未安装插件时视觉一致。
- 原生保存/创建按钮通过 `remote.settings.mutate` 观察写入结果，将插件字段与原生字段一起提交；仅有插件字段变化时，在原生保存成功关闭编辑器后补写插件路径。原生校验失败或取消不会保存插件草稿。
- 所有样式改为使用 DSH 的原生主题令牌，不再硬编码深色下不可读的按钮前景色，圆角和卡片层次与原生提供方卡片一致。
- Host 的草稿模型发现 Remote 适配了 `0.3` 的 TC39 装饰器上下文；`DraftModelDiscovery` 的实际网络调用路径已通过真实 `0.3.0-rc.4` Host 验证。
- 只写入请求头、`reasoning`、`compat.thinkingFormat`、`compat.supportsDeveloperRole`，不再写入 `models`。
- 模型输入类型、模型级 `reasoningEfforts` 由 DSH 原生编辑器负责；上游重复的 UI 已删除。
- 删除上游的 npm `publishConfig`，避免向 npm 上已被占用的同名包发布。

## 验证

- 针对 DSH `0.3.0-rc.4` 解析出的依赖（Cordis `4.2.1`、`dsh-typert-protocol 0.3.0-rc.4`、Schemastery `3.20.1`），35 项自动测试通过，覆盖 Host 配置验证、请求头注入、编辑与创建草稿发现、原生保存桥接、设置写入与冲突重试、描述符恢复等。
- 使用 DSH `0.3.0-rc.4` 自带 CLI 创建隔离的 `web` profile 并链接开发包，在真实页面中验证浅色/深色主题：折叠行不显示插件区域，编辑与创建表单内显示；颜色、圆角、输入框和按钮与原生控件一致。
- 实机验证：编辑时只改插件字段，原生“保存”成功写入并回显；同时修改原生显示名称与插件字段，一次保存同时生效并保留 `models`；非法请求头阻止原生保存；原生“取消”不写入插件草稿；创建自定义提供方时填写的请求头、默认等级、`thinkingFormat` 和 `supportsDeveloperRole` 随原生“创建提供商”一起保存并回显。
- 本地模拟 `/v1/models` 验证创建表单中的“获取可用模型”经 `customProviderSettings/discoverModels` 发出，实际收到未保存的 `User-Agent: new-draft/1.0`、`X-New: new-value` 和已保存的全局请求头；编辑表单的发现请求也携带未保存草稿。
- 未在自动化中重启真实的桌面 GUI；桌面端和网页端共用本适配所针对的 Web 客户端包与 Host Remote 契约。安装到当前桌面 profile 前建议先备份该 profile 的配置。

## 许可证与署名

本项目沿用 **MIT License**，详见 [LICENSE](LICENSE)。许可证保留原项目的以下版权声明：

- Copyright (c) 2026 supersealwqas
- Copyright (c) 2026 JuneLearn（上游致谢：部分思考等级客户端逻辑改编自 [JuneLearn/dsh-reasoning-settings](https://github.com/JuneLearn/dsh-reasoning-settings)）
- Copyright (c) 2026 NycticoraxWatt（本次 DSH 0.3 适配）

重新分发源码、安装包或修改版时，请保留 LICENSE 中的版权声明和 MIT 许可声明。详细变更见 [CHANGELOG.md](CHANGELOG.md)。
