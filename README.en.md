# Custom provider settings for DeepSeek Harness (0.3 adaptation)

A community fork of [supersealwqas/dsh-custom-provider-settings](https://github.com/supersealwqas/dsh-custom-provider-settings) (MIT), adapted for **DeepSeek Harness `0.3.0-rc.4`** and maintained at [NycticoraxWatt/dsh-custom-provider-tweak](https://github.com/NycticoraxWatt/dsh-custom-provider-tweak). The repository uses `tweak` to distinguish it from upstream; the npm package name, plugin name, and configuration namespace remain `dsh-custom-provider-settings` so existing profile configuration keeps working.

Version **0.11.0** is distributed from GitHub and a GitHub Release TGZ. **This fork is not published on npm.** The same-named npm package is upstream `0.10.0`, which targets DSH `0.2.2` and is not this adaptation.

> Compatibility baseline: DSH `0.3.0-rc.4`. If you still run DSH `0.2.2`, use upstream `0.10.0` instead.

## Features

- A **Global model request headers** card at the bottom of Settings → Models. It supports `User-Agent` presets and arbitrary extra headers; clearing the values restores Harness defaults.
- A collapsible **Request headers & compatibility** area on every saved custom provider card:
  - Provider-local `User-Agent` and other request headers. Local names override global names.
  - Provider default reasoning level.
  - Reasoning wire format (`thinkingFormat`) for `openai-completions`.
  - Sending system prompts in the `system` role through the native `compat.supportsDeveloperRole: false` setting.
- **Fetch available models** uses the provider's unsaved local header draft for that request. Saved global headers are also applied. Discovery goes through the plugin's own Host Remote, so neither Desktop nor Web needs a separate local HTTP service.
- Writes are path-addressed and only touch the fields owned by this plugin. They do not rebuild or overwrite `models`, model capabilities, key references, or other native fields.

### Native model controls replace the duplicate editor

DSH `0.3.0-rc.4` natively supports per-model input modalities (text / image) and per-model `reasoningEfforts` mappings. This adaptation therefore **removes the duplicate model-capability editor from upstream 0.10.0**. Expand a model row and use the native input types and reasoning-level controls. Existing configuration needs no migration.

## Installation

Fully quit the target DeepSeek Harness instance first, install into the matching profile, then restart. The `web` and `desktop` profiles are independent.

### Option 1: Release TGZ (recommended)

Download `dsh-custom-provider-settings-0.11.0.tgz` from [this repository's Releases](https://github.com/NycticoraxWatt/dsh-custom-provider-tweak/releases/latest).

For Desktop, use the CLI bundled with the application (adjust the path if installed elsewhere):

```powershell
$desktopCli = 'C:\Program Files\DeepSeek Harness\resources\runtime\cli\bin\dsh.cmd'
& $desktopCli plugin --profile desktop add (Resolve-Path .\dsh-custom-provider-settings-0.11.0.tgz).Path
```

For Web with the CLI:

```powershell
npx --yes -p @deepseek-ai/dsh@0.3.0-rc.4 dsh plugin --profile web add (Resolve-Path .\dsh-custom-provider-settings-0.11.0.tgz).Path
```

### Option 2: Install from GitHub source

```powershell
& $desktopCli plugin --profile desktop add github:NycticoraxWatt/dsh-custom-provider-tweak#main
```

Runtime dependencies are still fetched from npm. If your package manager rejects that GitHub shorthand, use the Release TGZ or pack the checkout locally.

### Build from source (development)

Requires Node.js `24.22.3` or `26.13.1+`:

```powershell
npm ci
npm test
New-Item -ItemType Directory -Force .\dist | Out-Null
npm pack --pack-destination .\dist
& $desktopCli plugin --profile desktop add (Resolve-Path .\dist\dsh-custom-provider-settings-0.11.0.tgz).Path
```

When testing a rebuilt package at the same version, use a fresh filename or uninstall the previous package first so the package manager does not reuse its cached tarball.

### Uninstall

```powershell
& $desktopCli plugin --profile desktop remove dsh-custom-provider-settings
```

## Usage

1. Open **Settings → Models**.
2. The **Global model request headers** card is at the bottom of the page. Edit it and click that card's own **Save**.
3. Find a provider tagged **Custom**, expand **Request headers & compatibility**, and set its request headers, default reasoning level, reasoning format, or system-role compatibility. Click **that area's own Save**. It is a separate write from the native provider editor's Save; you do not need to press both together.
4. To edit image input or per-model reasoning levels, click the native **Edit**, expand the model row, use the native input-type and reasoning-level controls, and click the native **Save**.
5. Start a new conversation and select the model.

### Create the provider first when using draft headers for discovery

DSH `0.3.0-rc.4` dispatches the provider extension slot on saved provider cards and catalog drafts. The hand-declared custom-API creation card has no such slot before its first save. To bootstrap one:

1. Click **Add model provider → Custom model API**, enter at least one model manually, and create the provider.
2. Click **Edit** on that provider and expand **Request headers & compatibility**. Enter local request headers. **Do not press the extension's Save yet** to test draft behavior.
3. Click the native model list's **Fetch available models**. The request carries the current unsaved local header draft and the saved global headers.
4. Select discovered models and save the native provider. The header draft can then be persisted separately with the extension's **Save**.

Global headers affect every model provider route. Local overrides and the extension area appear only for saved, hand-declared providers tagged **Custom**.

## Stored configuration

The adapter keeps upstream `0.10.0`-compatible field names. DSH `0.3.0-rc.4` stores user overrides in the profile's `cordis.patch.yml`:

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
          X-Relay: yes-value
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

API keys and other secrets remain in Harness credentials; do not put them in request headers. Header precedence is Harness defaults → saved global headers → custom-provider local headers. A local value wins on a same-named header.

The `User-Agent` field offers these presets and also accepts arbitrary free-form values:

- `claude-cli/2.1.161 (external, cli)`
- `claude-cli/2.1.161`
- `claude-code/1.0.0`
- `claude-code/0.1.0`
- `Kilo-Code/1.0`

## Differences from upstream 0.10.0

- `engines.dsh` is `^0.3.0-rc.4`; `engines.node` is `^24.22.3 || >=26.13.1`. DSH peer dependencies are Cordis `~4.2.1` and `dsh-typert-protocol ^0.3.0-rc.4`.
- The client now registers the official `settings.models.provider-card` slot (keyed by the `llm-pi-ai` adapter namespace) and `settings.models.footer`. DOM scraping, label matching, and the page's second React root are gone.
- The client no longer imports `react-dom/client` or UI primitives. There is no `MutationObserver` or `createRoot`.
- The Host draft-discovery Remote was updated to the `0.3` TC39 decorator context. Its actual network path was verified against a running `0.3.0-rc.4` Host.
- Only headers, `reasoning`, `compat.thinkingFormat`, and `compat.supportsDeveloperRole` are written. The plugin never writes `models`.
- Model input types and per-model `reasoningEfforts` belong to the native DSH editor; the duplicate upstream UI was removed.
- Upstream's npm `publishConfig` was removed so this fork cannot accidentally publish under the occupied upstream npm name.

## Verification

- 31 automated tests pass against the dependencies resolved for DSH `0.3.0-rc.4` (Cordis `4.2.1`, `dsh-typert-protocol 0.3.0-rc.4`, Schemastery `3.20.1`). They cover Host config validation, request-header injection, draft discovery, client slot registration, revision-aware writes and conflict retry, and discovery-wrapper disposal.
- An isolated `web` profile created with DSH `0.3.0-rc.4`'s own CLI installed the TGZ. Live-page checks covered plugin loading, global-header save/persistence, provider extension save with native `models` preserved, values after refresh, and coexistence of the native editor and extension.
- A local mock `/v1/models` endpoint confirmed that discovery hit `customProviderSettings/discoverModels` and received the unsaved `User-Agent: unsaved-discovery/9.9`, `X-Relay: unsaved-value`, and saved global `X-Global`.
- The real desktop GUI was not restarted as part of automation. Desktop and Web share the Web client packages and Host Remote contract targeted by this adaptation. Back up the desktop profile before installing if desired.

## License and attribution

This project remains under the **MIT License**; see [LICENSE](LICENSE). The original notices are retained:

- Copyright (c) 2026 supersealwqas
- Copyright (c) 2026 JuneLearn (upstream credits part of its reasoning-level client logic to [JuneLearn/dsh-reasoning-settings](https://github.com/JuneLearn/dsh-reasoning-settings))
- Copyright (c) 2026 NycticoraxWatt (DSH 0.3 adaptation)

When redistributing source, packages, or modified versions, keep the copyright and MIT permission notices in LICENSE. See [CHANGELOG.md](CHANGELOG.md) for adaptation details.
