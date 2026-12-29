# Custom provider settings for DeepSeek Harness (0.4 adaptation)

A community-maintained plugin for **DeepSeek Harness `0.4.1-alpha.1`**, maintained at [NycticoraxWatt/dsh-custom-provider-tweak](https://github.com/NycticoraxWatt/dsh-custom-provider-tweak). It is based on [supersealwqas/dsh-custom-provider-settings](https://github.com/supersealwqas/dsh-custom-provider-settings) (MIT); part of the reasoning-level client logic references [JuneLearn/dsh-reasoning-settings](https://github.com/JuneLearn/dsh-reasoning-settings), and the built-in model catalog references [cc-switch](https://github.com/farion1231/cc-switch) and [models.dev](https://models.dev/). The package name, plugin name, and Cordis settings namespace are `dsh-custom-provider-tweak`.

Version **0.16.2-dsh.0.4.1-alpha.1** is distributed from GitHub and a GitHub Release TGZ. **This fork is not published on npm.** Uninstall the old `dsh-custom-provider-settings` package before installing this version.

> Compatibility baseline: DSH `0.4.1-alpha.1`. If you still run DSH `0.4.0-rc.1`, use this fork's `0.16.1`; DSH `0.3.0-rc.4` users should use this fork's `0.13.1`; DSH `0.2.2` users should use upstream `0.10.0` instead.

## Features

- Plugin Manager and Settings show localized plugin titles and descriptions in English and Chinese (`locale/en.json`, `locale/zh.json`).
- A **Global model request headers** card at the bottom of Settings → Models. It supports `User-Agent` presets and arbitrary extra headers; clearing the values restores Harness defaults.
- A collapsible **Request headers, retry & compatibility** area inside the native provider form when editing a custom provider or creating one through **Custom model API**:
  - Provider-local `User-Agent` and other request headers. Local names override global names.
  - Provider default reasoning level.
  - Per-provider max retries, stream idle timeout, and request timeout.
  - Reasoning wire format (`thinkingFormat`) for `openai-completions`.
  - Sending system prompts in the `system` role through the native `compat.supportsDeveloperRole: false` setting.
- Extension fields are saved together with the provider by the native **Save** or **Create provider** button; there is no second save button. The native **Cancel** discards these drafts. Collapsed provider rows look the same as they do without the plugin.
- **Fetch available models** uses the current edit/create form's unsaved local header draft for that request. Saved global headers are also applied. Discovery goes through the plugin's own Host Remote, so neither Desktop nor Web needs a separate local HTTP service.
- Per-provider retry count writes the native `retryPolicy.maxRetries` (default 5), the stream idle timeout writes `streamIdleTimeoutMs` (default 300000 ms / 5 minutes), and the request timeout writes `timeoutMs` (leave blank for the pi-ai SDK default). They are submitted with the native **Save/Create provider** button; retry mode, error codes, and backoff remain available under the native Customized section.
- Writes are path-addressed and only touch the fields owned by this plugin. They do not rebuild or overwrite `models`, model capabilities, key references, or other native fields the plugin does not edit.
- Styling uses DSH design tokens (`--dsw-radius-*`, `--dsw-alias-settings-card-*`, native button/input/border/text tokens) and supports both light and dark themes.
- Per-provider **RPM limiting**: default/unlimited, a manual 1–100000 RPM cap with a rolling 60-second queue, or **auto-detect**. Auto mode reads standard request-limit response headers, or conservatively learns from `429` / `Retry-After` feedback and observed successful requests, then queues until the cooldown ends.
- A built-in metadata table (2400+ entries) derived from reviewed [cc-switch](https://github.com/farion1231/cc-switch) Pi model/thinking profiles and public [models.dev](https://models.dev/) data. Adding or opening a known model in the native editor immediately fills its `reasoningEfforts` and turns the reasoning switch on with the preset levels; the native **Save/Create provider** action also fills missing `name`, `contextWindow`, `maxTokens`, and `input` (text/image only in DSH). Explicit user values and custom levels are preserved. Model discovery also fills undisclosed context/output/input values before the native picker receives them.

> Auto-detect note: the test channel `https://api-direct.27api.com/v1` returned no standard rate-limit headers on success, but returned `429`, `Retry-After`, and `rate_limit_exceeded` (`group`/`user requests-per-minute limit exceeded`). Auto mode therefore cools down using `Retry-After` and estimates a conservative cap from successful requests; a first burst may still receive one 429. Set a manual RPM when the limit is known. A group-shared quota can make the learned value only a safe lower bound.

### Retries and timeouts

- DSH retries each provider 5 times by default. `Stream ended without finish_reason` is classified as `TRANSPORT` and retried; raise the plugin's **Max retries** value for a longer limit, or set `0` to disable retries.
- **Stream idle timeout** maps to the `pi-ai stream idle timeout after ...ms` error and defaults to `300000` ms (5 minutes). Raise it when an upstream middleware such as UniAPI can stay silent while retrying.
- **Request timeout** maps to the pi-ai SDK's `timeoutMs`; leave it blank for the SDK default. Raise it too when upstream retries can take longer than the SDK timeout.
- The retry mode (transient errors / all errors), error codes, and backoff remain under the native Customized section. The plugin only writes the retry count and timeout fields and does not overwrite those settings.

### Native model controls

DSH `0.4.1-alpha.1` natively supports per-model input modalities (text / image) and per-model `reasoningEfforts` mappings. Expand a model row and use the native input types and reasoning-level controls.

## Installation

Fully quit the target DeepSeek Harness instance first, install into the matching profile, then restart. The `web` and `desktop` profiles are independent.

### Option 1: Release TGZ (recommended)

Download `dsh-custom-provider-tweak-0.16.2-dsh.0.4.1-alpha.1.tgz` from [this repository's Releases](https://github.com/NycticoraxWatt/dsh-custom-provider-tweak/releases/latest).

For Desktop, you can also add the local directory or package through **Settings → Plugins**. To use the CLI bundled with the application (adjust the path if installed elsewhere):

```powershell
$desktopCli = 'C:\Program Files\DeepSeek Harness\resources\runtime\cli\bin\dsh.cmd'
& $desktopCli plugin --profile desktop add (Resolve-Path .\dsh-custom-provider-tweak-0.16.2-dsh.0.4.1-alpha.1.tgz).Path
```

For Linux / macOS:

```bash
dsh plugin --profile desktop add ./dsh-custom-provider-tweak-0.16.2-dsh.0.4.1-alpha.1.tgz
```

For Web with the CLI:

```bash
npx --yes -p @deepseek-ai/dsh@0.4.1-alpha.1 dsh plugin --profile web add ./dsh-custom-provider-tweak-0.16.2-dsh.0.4.1-alpha.1.tgz
```

### Option 2: Install from GitHub source

```powershell
& $desktopCli plugin --profile desktop add github:NycticoraxWatt/dsh-custom-provider-tweak#main
```

```bash
dsh plugin --profile desktop add github:NycticoraxWatt/dsh-custom-provider-tweak#main
```

Runtime dependencies are still fetched from npm. If your package manager rejects that GitHub shorthand, use the Release TGZ or pack the checkout locally.

### Build from source (development)

Requires Node.js `24.22.3` or `26.13.1+`:

```bash
npm ci
npm test
mkdir -p dist
npm pack --pack-destination dist
dsh plugin --profile desktop add "$(pwd)/dist/dsh-custom-provider-tweak-0.16.2-dsh.0.4.1-alpha.1.tgz"
```

When testing a rebuilt package at the same version, use a fresh filename or uninstall the previous package first so the package manager does not reuse its cached tarball.

### Uninstall

```bash
dsh plugin --profile desktop remove dsh-custom-provider-tweak
```

## Usage

1. Open **Settings → Models**.
2. The **Global model request headers** card is at the bottom of the page. Edit it and click that card's own **Save**.
3. Click **Edit** on a provider tagged **Custom**, or open **Add model provider → Custom model API** to create one. **Request headers & compatibility** appears inside the native form only while that editor or creation form is open; collapsed provider rows show no plugin area.
4. Set request headers, default reasoning level, reasoning format, or system-role compatibility, then click the native **Save** or **Create provider** button at the bottom of the form. Plugin and native fields commit together. The native **Cancel** discards both.
5. To edit image input or per-model reasoning levels, expand a native model row and use its input-type and reasoning-level controls; the same native Save button commits them.
6. Start a new conversation and select the model.

### Configure headers while creating a provider

The **Custom model API** creation form shows **Request headers & compatibility** between its model list and action footer. You can enter local headers and click **Fetch available models** immediately: that discovery request carries the unsaved headers and the saved global headers. Selecting models and clicking the native **Create provider** button saves the provider profile and plugin fields together; there is no need to create first and edit afterwards. Changing the API protocol updates the available reasoning-format and system-role controls in place.

Global headers affect every model provider route. Local overrides, default reasoning level, and compatibility settings appear only in the edit/create form of saved, hand-declared providers tagged **Custom**.

### RPM limit

The provider editor/creation form exposes **RPM limit** under **Request headers & compatibility**:

- **Default (unlimited)** removes the per-provider RPM entry and does not queue.
- **Manual limit** accepts an integer 1–100000. Model streams for that provider share a rolling 60-second window; excess streams wait for the window to release.
- **Auto-detect** starts unlimited until evidence arrives. It adopts standard headers such as `x-ratelimit-limit-requests` or `anthropic-ratelimit-requests-limit`; without them it learns from `429`, `Retry-After`, and successful responses. The editor shows the learned RPM, cooldown seconds, or recent 429 state. Limiting applies to model streams only, not discovery probes.

### Known-model parameter auto-fill

The native editor still allows manual configuration. When a known model (for example `z-ai/glm-5.3-flash`, `moonshotai/kimi-k3.1-pro`, `minimaxai/minimax-m3.1-flash`, `stepfun-ai/step-5-preview`, `qwen/qwen4-35b-a3b`) is entered or adopted from discovery, its `reasoningEfforts` is written to the draft immediately, so the reasoning switch turns on and shows the catalog preset (for example `off`/`low`/`high`/`max` for `deepseek-v4.1-flash`) without waiting for a save and reopen. Clicking the native **Save/Create provider** also fills missing `name`, `contextWindow`, `maxTokens`, and `input` and shows a summary toast. Non-empty user values are kept. Known reasoning models are auto-enabled for new rows and legacy rows whose `reasoningEfforts` is `false` or absent; a level set that is exactly DSH's native switch default `low`/`medium`/`high` is replaced by the model's catalog preset; if the same model previously had saved levels and this edit turns its switch off, that intentional off is preserved. Other custom level sets are kept. The catalog ships in `model-catalog.json`; attribution is in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Stored configuration

DSH `0.4.1-alpha.1` stores user overrides in the profile's `cordis.patch.yml`. Since 0.4, the plugin's `globalHeaders` and `providerRpm` are volatile fields of the plugin row's Config, and the settings page reads and writes them under the entry id `dsh-custom-provider-tweak`. The plugin no longer calls the removed `settings.register`; it only calls `settings.configure({ auto: false })` to opt out of the auto-generated generic form:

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
          X-Relay: yes-value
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

API keys and other secrets remain in Harness credentials; do not put them in request headers. Header precedence is Harness defaults → saved global headers → custom-provider local headers. A local value wins on a same-named header.

`retryPolicy`, `streamIdleTimeoutMs`, and `timeoutMs` are native DSH provider fields. `timeoutMs` may be omitted, in which case the pi-ai SDK decides the request timeout. The plugin settings page writes these same fields.

The `User-Agent` field offers these presets and also accepts arbitrary free-form values:

- `claude-cli/2.1.161 (external, cli)`
- `claude-cli/2.1.161`
- `claude-code/1.0.0`
- `claude-code/0.1.0`
- `Kilo-Code/1.0`

## Origin and credits

This project is based on [supersealwqas/dsh-custom-provider-settings](https://github.com/supersealwqas/dsh-custom-provider-settings) (MIT). Part of the reasoning-level client logic references [JuneLearn/dsh-reasoning-settings](https://github.com/JuneLearn/dsh-reasoning-settings), and the built-in model catalog and reasoning levels reference [cc-switch](https://github.com/farion1231/cc-switch) and [models.dev](https://models.dev/). See [LICENSE](LICENSE) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for copyright and third-party notices.

## Verification

- 60 automated tests pass against the dependencies resolved for DSH `0.4.1-alpha.1` (Cordis `4.3.1-alpha.1`, `dsh-typert-protocol 0.4.1-alpha.1`, Schemastery `3.21.1-alpha.1`). They cover Host config validation, request-header injection, edit/create draft discovery, native-save bridging, per-provider retry/timeout field reads, writes, and validation, RPM rolling-window/auto-learning/fetch observation, known-model enrichment, replacement of DSH's native default reasoning levels, live reasoning auto-fill, preservation of an intentional reasoning switch-off, revision-aware writes and conflict retry, descriptor restoration, and cleanup.
- The installed DSH `0.4.1-alpha.1` upgrade guides (`v0.4.1-alpha.1`, `v0.4.0-rc.2`, etc.) and package sources were checked: `settings.register` was removed and settings now come from the plugin row's Config volatile fields; Cordis associated service keys are `remote:llm`/`remote:settings`; the `settings` Remote `describe`/`mutate` result shape and conflict codes, and the Typert Gateway SRC parameter parsing, remain compatible; the official settings page still uses the `__VhEq_editor`/`__VhEq_editorFooter` class suffixes and the `acme-gateway` create placeholder, and both `settings.models.provider-card` and `settings.models.footer` slots still exist; the client inject list now omits `@deepseek-ai/dsh-client-runtime`, which DSH 0.4.1 removed. The DSH 0.4.1-alpha.1 session-mode change (Creator/Standard merged into Agent mode) does not affect this plugin.
- DSH `0.4.1-alpha.1` `dsh-llm` and `dsh-llm-pi-ai` sources were checked: the default is 5 retries (`retryPolicy.maxRetries`), the stream idle timeout defaults to `300000` ms (`streamIdleTimeoutMs`), and the request timeout is passed to the pi-ai SDK through `timeoutMs`. `Stream ended without finish_reason` is classified as `TRANSPORT` and retried. The plugin writes these native provider fields.
- The built-in model catalog remains the static cc-switch/models.dev snapshot; it was not regenerated from the pi-ai 1.12.0 catalog so custom providers keep metadata for models that pi-ai removed.
- The workspace directory was installed into the current desktop profile as a `link:` dependency (`application: applied`). The plugin row is `fiberPhase: active`; Inspect confirms the Config schema exposes the `globalHeaders`/`providerRpm` volatile fields and both Client slot occupants are `active`.
- Headless Chrome is available locally, but the Web service answers unauthenticated requests with 401 (the “Connect to this Host” pairing page), so the authenticated settings and model-discovery Remote endpoints cannot be called from the shell. Visual layout, save/restore, the in-form extension area, and **Fetch available models** still need manual confirmation in the signed-in desktop page.

## License and attribution

This project remains under the **MIT License**; see [LICENSE](LICENSE). The original notices are retained:

- Copyright (c) 2026 supersealwqas
- Copyright (c) 2026 JuneLearn (upstream credits part of its reasoning-level client logic to [JuneLearn/dsh-reasoning-settings](https://github.com/JuneLearn/dsh-reasoning-settings))
- Copyright (c) 2026 NycticoraxWatt (DSH 0.3 adaptation and 0.4 migration)
- Model catalog derived from [farion1231/cc-switch](https://github.com/farion1231/cc-switch) (MIT, Copyright (c) 2025 Jason Young) Pi model/thinking profiles and [models.dev](https://models.dev/) (MIT, Copyright (c) 2025 models.dev) public model data. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

When redistributing source, packages, or modified versions, keep the copyright and MIT permission notices in LICENSE. See [CHANGELOG.md](CHANGELOG.md) for adaptation details.

---

[![](https://img.shields.io/badge/powered_by-dsh-4D6BFE?style=flat-square&logo=deepseek&logoColor=white)](https://github.com/deepseek-ai/deepseek-harness)
