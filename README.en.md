# Custom provider settings for DeepSeek Harness (0.4 adaptation)

A community fork of [supersealwqas/dsh-custom-provider-settings](https://github.com/supersealwqas/dsh-custom-provider-settings) (MIT), adapted for **DeepSeek Harness `0.4.0-rc.1`** and maintained at [NycticoraxWatt/dsh-custom-provider-tweak](https://github.com/NycticoraxWatt/dsh-custom-provider-tweak). The repository uses `tweak` to distinguish it from upstream. From 0.13.0 the package name, plugin name, Cordis settings namespace, Remote namespace, and discovery route are all `dsh-custom-provider-tweak`.

Version **0.15.0** is distributed from GitHub and a GitHub Release TGZ. **This fork is not published on npm.** Since 0.13.0 the package name, plugin name, Cordis settings namespace, Remote namespace, and discovery route are all `dsh-custom-provider-tweak` (the Remote namespace is `customProviderTweak`). Uninstall the 0.12 package before installing this version.

> Compatibility baseline: DSH `0.4.0-rc.1`. If you still run DSH `0.3.0-rc.4`, use this fork's `0.13.1`; DSH `0.2.2` users should use upstream `0.10.0` instead.

## Features

- A **Global model request headers** card at the bottom of Settings → Models. It supports `User-Agent` presets and arbitrary extra headers; clearing the values restores Harness defaults.
- A collapsible **Request headers & compatibility** area inside the native provider form when editing a custom provider or creating one through **Custom model API**:
  - Provider-local `User-Agent` and other request headers. Local names override global names.
  - Provider default reasoning level.
  - Reasoning wire format (`thinkingFormat`) for `openai-completions`.
  - Sending system prompts in the `system` role through the native `compat.supportsDeveloperRole: false` setting.
- Extension fields are saved together with the provider by the native **Save** or **Create provider** button; there is no second save button. The native **Cancel** discards these drafts. Collapsed provider rows look the same as they do without the plugin.
- **Fetch available models** uses the current edit/create form's unsaved local header draft for that request. Saved global headers are also applied. Discovery goes through the plugin's own Host Remote, so neither Desktop nor Web needs a separate local HTTP service.
- Writes are path-addressed and only touch the fields owned by this plugin. They do not rebuild or overwrite `models`, model capabilities, key references, or other native fields.
- Styling uses DSH design tokens (`--dsw-radius-*`, `--dsw-alias-settings-card-*`, native button/input/border/text tokens) and supports both light and dark themes.
- Per-provider **RPM limiting**: default/unlimited, a manual 1–100000 RPM cap with a rolling 60-second queue, or **auto-detect**. Auto mode reads standard request-limit response headers, or conservatively learns from `429` / `Retry-After` feedback and observed successful requests, then queues until the cooldown ends.
- A built-in metadata table (2400+ entries) derived from reviewed [cc-switch](https://github.com/farion1231/cc-switch) Pi model/thinking profiles and public [models.dev](https://models.dev/) data. Adding or opening a known model in the native editor immediately fills its `reasoningEfforts` and turns the reasoning switch on with the preset levels; the native **Save/Create provider** action also fills missing `name`, `contextWindow`, `maxTokens`, and `input` (text/image only in DSH). Explicit user values and custom levels are preserved. Model discovery also fills undisclosed context/output/input values before the native picker receives them.

> Auto-detect note: the test channel `https://api-direct.27api.com/v1` returned no standard rate-limit headers on success, but returned `429`, `Retry-After`, and `rate_limit_exceeded` (`group`/`user requests-per-minute limit exceeded`). Auto mode therefore cools down using `Retry-After` and estimates a conservative cap from successful requests; a first burst may still receive one 429. Set a manual RPM when the limit is known. A group-shared quota can make the learned value only a safe lower bound.

### Native model controls replace the duplicate editor

DSH `0.4.0-rc.1` (and the 0.3 line) natively supports per-model input modalities (text / image) and per-model `reasoningEfforts` mappings. This adaptation therefore **removes the duplicate model-capability editor from upstream 0.10.0**. Expand a model row and use the native input types and reasoning-level controls. Existing configuration needs no migration.

## Installation

Fully quit the target DeepSeek Harness instance first, install into the matching profile, then restart. The `web` and `desktop` profiles are independent.

### Option 1: Release TGZ (recommended)

Download `dsh-custom-provider-tweak-0.15.0.tgz` from [this repository's Releases](https://github.com/NycticoraxWatt/dsh-custom-provider-tweak/releases/latest).

For Desktop, you can also add the local directory or package through **Settings → Plugins**. To use the CLI bundled with the application (adjust the path if installed elsewhere):

```powershell
$desktopCli = 'C:\Program Files\DeepSeek Harness\resources\runtime\cli\bin\dsh.cmd'
& $desktopCli plugin --profile desktop add (Resolve-Path .\dsh-custom-provider-tweak-0.15.0.tgz).Path
```

For Linux / macOS:

```bash
dsh plugin --profile desktop add ./dsh-custom-provider-tweak-0.15.0.tgz
```

For Web with the CLI:

```bash
npx --yes -p @deepseek-ai/dsh@0.4.0-rc.1 dsh plugin --profile web add ./dsh-custom-provider-tweak-0.15.0.tgz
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
dsh plugin --profile desktop add "$(pwd)/dist/dsh-custom-provider-tweak-0.15.0.tgz"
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

DSH `0.4.0-rc.1` stores user overrides in the profile's `cordis.patch.yml`. Since 0.4, the plugin's `globalHeaders` and `providerRpm` are volatile fields of the plugin row's Config, and the settings page reads and writes them under the entry id `dsh-custom-provider-tweak`. The plugin no longer calls the removed `settings.register`; it only calls `settings.configure({ auto: false })` to opt out of the auto-generated generic form:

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

The `User-Agent` field offers these presets and also accepts arbitrary free-form values:

- `claude-cli/2.1.161 (external, cli)`
- `claude-cli/2.1.161`
- `claude-code/1.0.0`
- `claude-code/0.1.0`
- `Kilo-Code/1.0`

## Differences from upstream 0.10.0

- `engines.dsh` is `^0.4.0-rc.1`; `engines.node` is `^24.22.3 || >=26.13.1`. DSH peer dependencies are Cordis `~4.3.0` and `dsh-typert-protocol ^0.4.0-rc.1`; the Schemastery dependency is `^3.21.0`.
- Global headers continue to use the official `settings.models.footer` slot. `settings.models.provider-card` is only an invisible provider anchor. DSH `0.4.0-rc.1` still has no extension slot inside its provider editor or creation form (the `provider-card` slot renders on the provider row), so this adaptation uses `MutationObserver` to mount a separate React root inside the native form only while it is open, and unmounts it on close. Collapsed rows remain visually identical to an installation without the plugin. The 0.4 official settings-page source still uses the `__VhEq_editor` / `__VhEq_editorFooter` class suffixes and the `acme-gateway` route placeholder.
- The native Save/Create action is bridged through `remote.settings.mutate` so plugin fields are committed alongside native fields. When only plugin fields changed, they are written after the native Save successfully closes the editor. Native validation failures and Cancel do not save plugin drafts.
- Styling now uses DSH theme tokens throughout; hard-coded foreground colors that were unreadable in dark mode are gone, and card radii/depth follow native provider cards.
- The Host draft-discovery Remote keeps its manual `Remote` metadata (the TC39 initializer context). DSH 0.4's Typert Gateway parses parameter names through its SRC mode; the `discoverModels` / `enrichModels` / `getRpmStatus` signatures remain compatible. Custom Client Remotes still call `connection.rpc.call('/api', 'customProviderTweak/…')`.
- Renamed the package, plugin, Cordis settings namespace, Remote namespace, and discovery route to `dsh-custom-provider-tweak` / `customProviderTweak`. Since 0.4 the settings namespace is derived from the plugin row id and its Config volatile fields, and the plugin no longer calls `settings.register`. Old `dsh-custom-provider-settings` configuration is not migrated automatically; re-enter or move it to the new namespace.
- Client associated service keys migrated to `remote:llm` and `remote:settings`, matching Cordis 4.3's `:` key rule; property access `remote.llm` / `remote.settings` is unchanged.
- The RPM Config schema uses manual/auto branches: `manual` requires an integer `rpm` from 1 to 100000, while `auto` accepts only `mode: auto`; invalid configuration is rejected by DSH 0.4's Config validation.
- The bundled `model-catalog.json` remains static data derived from cc-switch and models.dev; it was not regenerated for the pi-ai 1.11 catalog removals. It only fills missing fields of models the user already entered or discovered.
- Added `rpm.js` for per-provider rolling-window limiting, standard rate-limit header parsing, `429`/`Retry-After` adaptive learning, and the Host `getRpmStatus` Remote.
- Added `model-catalog.js`/`model-catalog.json` for known-model metadata and the Host `enrichModels` Remote; the native save bridge fills missing model fields before writing.
- Headers, `reasoning`, `compat.thinkingFormat`, and `compat.supportsDeveloperRole` remain the provider-extension paths. Model auto-fill only fills missing fields and preserves existing configuration.
- Model input types and per-model `reasoningEfforts` belong to the native DSH editor; the duplicate upstream UI was removed.
- Upstream's npm `publishConfig` was removed so this fork cannot accidentally publish under the occupied upstream npm name.

## Verification

- 54 automated tests pass against the dependencies resolved for DSH `0.4.0-rc.1` (Cordis `4.3.0`, `dsh-typert-protocol 0.4.0-rc.1`, Schemastery `3.21.0`). They cover Host config validation, request-header injection, edit/create draft discovery, native-save bridging, RPM rolling-window/auto-learning/fetch observation, known-model enrichment, replacement of DSH's native default reasoning levels, live reasoning auto-fill, preservation of an intentional reasoning switch-off, revision-aware writes and conflict retry, descriptor restoration, and cleanup.
- The installed DSH `0.4.0-rc.1` upgrade guides (`v0.3.0-rc.4`, `v0.4.0-alpha.1`/`2`/`3`) and package sources were checked: `settings.register` was removed and settings now come from the plugin row's Config volatile fields; Cordis associated service keys are `remote:llm`/`remote:settings`; the `settings` Remote `describe`/`mutate` result shape and conflict codes, and the Typert Gateway SRC parameter parsing, remain compatible; the official settings page still uses the `__VhEq_editor`/`__VhEq_editorFooter` class suffixes and the `acme-gateway` create placeholder, and both `settings.models.provider-card` and `settings.models.footer` slots still exist.
- The workspace directory was installed into the current desktop profile as a `link:` dependency (`application: applied`). The plugin row is `fiberPhase: active`; Inspect confirms the Config schema exposes the `globalHeaders`/`providerRpm` volatile fields and both Client slot occupants are `active`.
- This session has no browser control, and the local Web service answers unauthenticated requests with 401, so the authenticated settings and model-discovery Remote endpoints cannot be called from the shell. Visual layout, save/restore, the in-form extension area, and **Fetch available models** still need manual confirmation in the signed-in desktop page.

## License and attribution

This project remains under the **MIT License**; see [LICENSE](LICENSE). The original notices are retained:

- Copyright (c) 2026 supersealwqas
- Copyright (c) 2026 JuneLearn (upstream credits part of its reasoning-level client logic to [JuneLearn/dsh-reasoning-settings](https://github.com/JuneLearn/dsh-reasoning-settings))
- Copyright (c) 2026 NycticoraxWatt (DSH 0.3 adaptation and 0.4 migration)
- Model catalog derived from [farion1231/cc-switch](https://github.com/farion1231/cc-switch) (MIT, Copyright (c) 2025 Jason Young) Pi model/thinking profiles and [models.dev](https://models.dev/) (MIT, Copyright (c) 2025 models.dev) public model data. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

When redistributing source, packages, or modified versions, keep the copyright and MIT permission notices in LICENSE. See [CHANGELOG.md](CHANGELOG.md) for adaptation details.
