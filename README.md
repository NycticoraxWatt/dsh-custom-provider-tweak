# DSH 自定义模型提供方设置插件（0.4 适配版）

面向 **DeepSeek Harness `0.4.1-alpha.1`** 的社区维护版本。为自定义模型提供方配置请求头、默认思考等级、每提供方重试次数与超时，以及 OpenAI 协议兼容项，并在模型设置页底部配置全局请求头。提供方设置只在点击“编辑”或创建自定义提供方时显示在原生配置表单内部，折叠的提供方行保持 Harness 原样。

本仓库 [NycticoraxWatt/dsh-custom-provider-tweak](https://github.com/NycticoraxWatt/dsh-custom-provider-tweak) 由 [NycticoraxWatt](https://github.com/NycticoraxWatt) 维护，基于 [supersealwqas/dsh-custom-provider-settings](https://github.com/supersealwqas/dsh-custom-provider-settings)（MIT）改编；部分思考等级客户端逻辑参考 [JuneLearn/dsh-reasoning-settings](https://github.com/JuneLearn/dsh-reasoning-settings)，内置模型目录和思考档位参考 [cc-switch](https://github.com/farion1231/cc-switch) 与 [models.dev](https://models.dev/)。插件名、包名与 Cordis 配置命名空间为 `dsh-custom-provider-tweak`。本分支**没有发布到 npm**。

> 兼容范围：本分支以 DSH `0.4.1-alpha.1` 为验证基线。仍在使用 DSH `0.4.0-rc.1` 的用户请安装本分支 `0.16.1`，DSH `0.3.0-rc.4` 的用户请安装本分支 `0.13.1`，DSH `0.2.2` 用户请安装上游 `0.10.0`，不要混用本分支。

## 这个适配版提供什么

- 插件管理器与设置页中的插件名称、描述支持中英文（`locale/en.json`、`locale/zh.json`）。
- 在“设置 → 模型”底部提供**全局模型请求头**卡片，可填写 `User-Agent`（含预设）及任意其他请求头；清空后恢复 Harness 原有请求头行为。
- 点击自定义提供方的**编辑**按钮，或在“添加模型提供商 → 自定义模型 API”中创建提供方时，在原生配置表单内部显示可折叠的**请求头、重试与兼容设置**：
  - 提供方局部 `User-Agent` 和其他请求头；同名时局部值覆盖全局值。
  - 提供方默认思考等级。
  - 每提供方最大重试次数、流空闲超时和请求超时。
  - `openai-completions` 的思考参数格式（`thinkingFormat`）。
  - 使用 `system` 角色发送系统提示词（DSH 原生 `compat.supportsDeveloperRole: false`）。
- 提供方扩展字段**随原生“保存”或“创建提供商”按钮一起保存**，没有第二个保存按钮；点击原生“取消”不会保存这些草稿。折叠的提供方行、未编辑状态与非插件界面一致。
- “获取可用模型”会使用当前编辑或创建表单中**尚未保存的局部请求头草稿**；全局请求头使用已保存的值。请求经插件自己的 Host Remote 发出，桌面和网页端都不依赖额外的本地 HTTP 服务。
- 每提供方重试次数写入 DSH 原生 `retryPolicy.maxRetries`（默认 5 次），流空闲超时写入 `streamIdleTimeoutMs`（默认 300000 毫秒 / 5 分钟），请求超时写入 `timeoutMs`（留空使用 pi-ai SDK 默认值）。这些字段随原生“保存/创建提供商”按钮提交；重试模式、错误码与退避仍可在原生“自定义”区域设置。
- 保存只写入本插件负责的路径，不重建或覆盖提供方下面的 `models`、模型能力、密钥引用或其他未在插件中编辑的原生字段。
- 界面全部使用 DSH 的原生设计令牌（`--dsw-radius-*`、`--dsw-alias-settings-card-*`、按钮、输入框、边框和文字颜色），同时适配浅色与深色主题。
- 为每个自定义提供方单独配置 **RPM（每分钟请求数）限制**：默认/留空不限制、手动限制、自动探测。手动模式使用 60 秒滚动窗口排队，超过上限的模型流会等待到窗口释放；自动模式读取标准限流响应头，或从 `429` 与 `Retry-After` 反馈逐步学习安全上限并在冷却期间排队。
- 参考 [cc-switch](https://github.com/farion1231/cc-switch) 的已审核 Pi 模型目录/思考档位和 [models.dev](https://models.dev/) 公共模型数据，内置已知模型参数表（2400+ 条目）。在原生模型编辑器中添加或展开已知模型时，会立即补全其 `reasoningEfforts` 并让思考开关按预设打开；在原生“保存/创建提供商”时，再为缺失的名称、上下文窗口、最大输出和输入模态补全。明确的用户值和自定义等级不会被覆盖。模型发现结果也会补全未披露的上下文/输出/输入信息。

> 关于 RPM 自动探测：测试渠道 `https://api-direct.27api.com/v1` 的成功响应没有标准限流响应头，但会返回 `429`、`Retry-After` 和 `rate_limit_exceeded` 错误。自动模式首次遇到限流后会用 `Retry-After` 冷却，并以当前窗口已成功完成的请求数保守估计 RPM（随后在冷却期内结合在途成功请求调整），因此首轮突发可能仍会先收到一次 429；已知上限时建议直接填手动 RPM。不同上游/分组共享额度时，探测值只能作为安全下限。

### 重试与超时

- DSH 默认对每个提供方重试 5 次。`Stream ended without finish_reason` 会被 DSH 归类为 `TRANSPORT` 并参与重试；在插件的“最大重试次数”中可调大上限，`0` 表示不重试。
- “流空闲超时”直接对应 `pi-ai stream idle timeout after ...ms` 报错，默认 `300000` 毫秒（5 分钟）。当上游中间层（例如 UniAPI）在重试期间长时间没有输出时，可调大该值。
- “请求超时”对应 pi-ai SDK 的 `timeoutMs`，留空使用 SDK 默认值；如果上游重试总时长较长，建议同时调大。
- 重试策略的模式（仅临时错误 / 所有错误）、错误码和退避仍通过原生“自定义”区域设置；插件只写入重试次数和超时字段，不会覆盖这些设置。

### 模型输入与思考等级使用 DSH 原生控件

DSH `0.4.1-alpha.1` 的模型编辑器原生支持每个模型的输入模态（文本 / 图片）和 `reasoningEfforts` 等级映射。展开模型行后，直接使用原生的“输入类型”“推理等级”等控件即可。

## 安装

先完全退出目标 DeepSeek Harness 实例，再安装并重新启动。`web` 和 `desktop` profile 相互独立。

### 方式一：Release 的 TGZ 包（推荐）

从 [本仓库 Releases](https://github.com/NycticoraxWatt/dsh-custom-provider-tweak/releases/latest) 下载 `dsh-custom-provider-tweak-0.16.2-dsh.0.4.1-alpha.1.tgz`。

桌面端也可以在“设置 → 插件”中添加本地目录或本地包。使用程序自带 CLI 时（路径按实际安装位置替换）：

```powershell
$desktopCli = 'C:\Program Files\DeepSeek Harness\resources\runtime\cli\bin\dsh.cmd'
& $desktopCli plugin --profile desktop add (Resolve-Path .\dsh-custom-provider-tweak-0.16.2-dsh.0.4.1-alpha.1.tgz).Path
```

Linux / macOS 的 CLI：

```bash
dsh plugin --profile desktop add ./dsh-custom-provider-tweak-0.16.2-dsh.0.4.1-alpha.1.tgz
```

网页端 CLI：

```bash
npx --yes -p @deepseek-ai/dsh@0.4.1-alpha.1 dsh plugin --profile web add ./dsh-custom-provider-tweak-0.16.2-dsh.0.4.1-alpha.1.tgz
```

### 方式二：从 GitHub 源码安装

在 DSH `0.4.1-alpha.1` 自带的 CLI 中：

```powershell
& $desktopCli plugin --profile desktop add github:NycticoraxWatt/dsh-custom-provider-tweak#main
```

```bash
dsh plugin --profile desktop add github:NycticoraxWatt/dsh-custom-provider-tweak#main
```

安装过程仍会从 npm 获取运行依赖。如果所使用的包管理器不接受上述 GitHub 简写，请改用 Release TGZ 或本地打包。

### 本地打包（开发）

需要 Node.js `24.22.3` 或 `26.13.1+`：

```bash
npm ci
npm test
mkdir -p dist
npm pack --pack-destination dist
dsh plugin --profile desktop add "$(pwd)/dist/dsh-custom-provider-tweak-0.16.2-dsh.0.4.1-alpha.1.tgz"
```

重新打包同版本测试时请换一个新文件名或先卸载旧包，避免包管理器沿用同路径缓存。

### 卸载

```bash
dsh plugin --profile desktop remove dsh-custom-provider-tweak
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

### RPM 限制

在提供方编辑/创建表单的“请求头与兼容设置”中，找到“RPM 限制”：

- **默认（不限制）**：删除该提供方的 RPM 配置，不排队。
- **手动限制**：填写 1–100000 的整数，作为该提供方每分钟最多发起的模型请求数；同一提供方的模型流共享这个额度。
- **自动探测**：未观察到限流时不限速；遇到带标准请求限额头（如 `x-ratelimit-limit-requests`、`anthropic-ratelimit-requests-limit`）的响应时采用该值；否则从 `429`、`Retry-After` 和成功请求数保守学习，并在冷却期内排队。编辑界面会显示当前学习到的 RPM、冷却剩余秒数或最近 429 状态。

RPM 限制按提供方路由生效，不会改变模型能力或请求内容；取消/清空该字段不会影响其他设置。限速只作用于模型流，不计入“获取可用模型”的探测请求。

### 已知模型参数自动填充

原生模型编辑器仍然可以手动设置所有参数。当填写或通过“获取可用模型”选择一个内置表已知的模型（例如 `z-ai/glm-5.3-flash`、`moonshotai/kimi-k3.1-pro`、`minimaxai/minimax-m3.1-flash`、`stepfun-ai/step-5-preview`、`qwen/qwen4-35b-a3b`）时：

- 点击原生“保存/创建提供商”会自动补全缺失的 `name`、`contextWindow`、`maxTokens`、`input`（DSH 仅支持 `text`/`image`）和 `reasoningEfforts`，并弹出补全摘要。
- 在原生模型编辑器中添加、展开或选择已知模型后，它的 `reasoningEfforts` 会立即写入草稿，思考开关自动打开并显示内置目录的预设档位（例如 `deepseek-v4.1-flash` 使用 `off`/`low`/`high`/`max`），不必等到保存后重新打开。
- 只补空字段；你已经填写的非空值会保留。已知且支持思考的模型在新行、旧版遗留的 `reasoningEfforts: false` 或字段为空时会自动开启思考等级；如果当前等级恰好是 DSH 原生开关填入的 `low`/`medium`/`high`，会被替换为该模型的目录预设；如果该模型之前已保存了思考等级、本次编辑又把开关关闭，则视为明确关闭并保持关闭。其他自定义等级组合会保留。
- 模型发现会先补全响应未披露的上下文、最大输出和输入模态，再交给原生选择器。

内置表由 `model-catalog.json` 随包提供，不需要联网获取；数据来源与许可见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

## 保存的配置

DSH `0.4.1-alpha.1` 将用户覆盖保存在对应 profile 的 `cordis.patch.yml`。从 0.4 起，插件的 `globalHeaders` 与 `providerRpm` 就是插件行 Config 的 volatile 字段，设置页按条目 id `dsh-custom-provider-tweak` 读写；插件不再调用已移除的 `settings.register`，只调用 `settings.configure({ auto: false })` 关闭自动生成的通用表单：

```yaml
- id: dsh-custom-provider-tweak
  name: dsh-custom-provider-tweak
  config:
    globalHeaders:
      User-Agent: my-global-client/1.0
      X-Global: all-models
    providerRpm:
      my-relay:
        mode: manual
        rpm: 20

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
        retryPolicy:
          mode: normal
          maxRetries: 10
        streamIdleTimeoutMs: 900000
        timeoutMs: 900000
        models:
          - id: example-model
            name: Example
            input: [text, image]
            contextWindow: 1000000
            maxTokens: 131072
            reasoningEfforts:
              low: low
              medium: medium
              high: high
```

API 密钥和其他秘密仍由 Harness 的原生凭据字段管理，不要写进请求头。请求头合并顺序为：Harness 默认值 → 已保存的全局请求头 → 自定义提供方局部请求头，因此局部同名字段优先级最高。

`retryPolicy`、`streamIdleTimeoutMs` 和 `timeoutMs` 都是 DSH 原生提供方字段；其中 `timeoutMs` 可省略，省略时由 pi-ai SDK 决定请求超时。插件设置页写入的也是这些字段。

`User-Agent` 输入框提供以下预设，也可以填写任意其他值：

- `claude-cli/2.1.161 (external, cli)`
- `claude-cli/2.1.161`
- `claude-code/1.0.0`
- `claude-code/0.1.0`
- `Kilo-Code/1.0`

## 来源与致谢

本项目基于 [supersealwqas/dsh-custom-provider-settings](https://github.com/supersealwqas/dsh-custom-provider-settings)（MIT）改编，部分思考等级客户端逻辑参考 [JuneLearn/dsh-reasoning-settings](https://github.com/JuneLearn/dsh-reasoning-settings)，模型目录与思考档位参考 [cc-switch](https://github.com/farion1231/cc-switch) 与 [models.dev](https://models.dev/)。版权与第三方声明见 [LICENSE](LICENSE) 与 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

## 验证

- 针对 DSH `0.4.1-alpha.1` 解析出的依赖（Cordis `4.3.1-alpha.1`、`dsh-typert-protocol 0.4.1-alpha.1`、Schemastery `3.21.1-alpha.1`），60 项自动测试通过，覆盖 Host 配置验证、请求头注入、编辑与创建草稿发现、原生保存桥接、每提供方重试与超时字段读写和校验、RPM 滚动窗口/自动学习/响应观察、已知模型补全、原生默认思考档位替换、思考开关即时补全、明确关闭思考等级的保留、设置写入与冲突重试、描述符恢复等。
- 对照已安装的 DSH `0.4.1-alpha.1` 升级指南（`v0.4.1-alpha.1`、`v0.4.0-rc.2` 等）与包源码核对：`settings.register` 已移除，设置改为插件行 Config 的 volatile 字段；Cordis 关联服务键改为 `remote:llm`/`remote:settings`；`settings` Remote 的 `describe`/`mutate` 结果形状、冲突码，以及 Typert Gateway 的 SRC 参数解析保持兼容；官方设置页仍使用 `__VhEq_editor`/`__VhEq_editorFooter` 类名和 `acme-gateway` 创建占位符，`settings.models.provider-card`/`settings.models.footer` 槽位仍存在；客户端注入列表已移除 0.4.1 删除的 `@deepseek-ai/dsh-client-runtime`。DSH 0.4.1-alpha.1 的会话模式变更（创造/标准合并为智能体模式）不影响本插件。
- 核对 DSH `0.4.1-alpha.1` 的 `dsh-llm`、`dsh-llm-pi-ai` 源码：默认重试 5 次（`retryPolicy.maxRetries`），流空闲超时默认 `300000` 毫秒（`streamIdleTimeoutMs`），请求超时通过 `timeoutMs` 传给 pi-ai SDK；`Stream ended without finish_reason` 被归类为 `TRANSPORT` 并参与重试。插件写入的正是这些原生提供方字段。
- 内置模型表仍来自 cc-switch 与 models.dev 的静态数据；本次未随 pi-ai 1.12.0 目录删减重新生成，避免丢失自定义提供方仍可能使用的模型元数据。
- 已将工作区目录以 `link:` 方式安装到当前 desktop profile，安装结果为 `application: applied`；插件行 `fiberPhase: active`，Inspect 确认 Config schema 暴露 `globalHeaders`/`providerRpm` 两个 volatile 字段，且两个 Client Slot 的占用者均为 `active`。
- 本机可用 headless Chrome，但当前 Web 服务对未认证请求返回 401（“连接到此 Host”配对页），因此无法从 shell 直接调用认证后的设置与模型发现接口；设置页视觉效果、保存回显、编辑/创建表单内插件区域与“获取可用模型”需在已登录的桌面页面人工确认。

## 许可证与署名

本项目沿用 **MIT License**，详见 [LICENSE](LICENSE)。许可证保留原项目的以下版权声明：

- Copyright (c) 2026 supersealwqas
- Copyright (c) 2026 JuneLearn（上游致谢：部分思考等级客户端逻辑改编自 [JuneLearn/dsh-reasoning-settings](https://github.com/JuneLearn/dsh-reasoning-settings)）
- Copyright (c) 2026 NycticoraxWatt（DSH 0.3 适配与 0.4 迁移）
- 模型目录参考 [farion1231/cc-switch](https://github.com/farion1231/cc-switch)（MIT, Copyright (c) 2025 Jason Young）的 Pi 模型目录和思考档位，以及 [models.dev](https://models.dev/)（MIT, Copyright (c) 2025 models.dev）的公共模型数据；完整声明见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

重新分发源码、安装包或修改版时，请保留 LICENSE 中的版权声明和 MIT 许可声明。详细变更见 [CHANGELOG.md](CHANGELOG.md)。

---

[![](https://img.shields.io/badge/powered_by-dsh-4D6BFE?style=flat-square&logo=deepseek&logoColor=white)](https://github.com/deepseek-ai/deepseek-harness)
