# Custom provider settings for DeepSeek Harness (0.3 adaptation)

A community fork of [supersealwqas/dsh-custom-provider-settings](https://github.com/supersealwqas/dsh-custom-provider-settings) (MIT), adapted for **DeepSeek Harness `0.3.0-rc.4`** and maintained at [NycticoraxWatt/dsh-custom-provider-tweak](https://github.com/NycticoraxWatt/dsh-custom-provider-tweak). The repository uses `tweak` to distinguish it from upstream; the npm package name, plugin name, and configuration namespace remain `dsh-custom-provider-settings` so existing profile configuration keeps working.

Version **0.12.0** is distributed from GitHub and a GitHub Release TGZ. **This fork is not published on npm.** The same-named npm package is upstream `0.10.0`, which targets DSH `0.2.2` and is not this adaptation.

> Compatibility baseline: DSH `0.3.0-rc.4`. If you still run DSH `0.2.2`, use upstream `0.10.0` instead.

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

### Native model controls replace the duplicate editor

DSH `0.3.0-rc.4` natively supports per-model input modalities (text / image) and per-model `reasoningEfforts` mappings. This adaptation therefore **removes the duplicate model-capability editor from upstream 0.10.0**. Expand a model row and use the native input types and reasoning-level controls. Existing configuration needs no migration.

## Installation

Fully quit the target DeepSeek Harness instance first, install into the matching profile, then restart. The `web` and `desktop` profiles are independent.

### Option 1: Release TGZ (recommended)

Download `dsh-custom-provider-settings-0.12.0.tgz` from [this repository's Releases](https://github.com/NycticoraxWatt/dsh-custom-provider-tweak/releases/latest).

For Desktop, use the CLI bundled with the application (adjust the path if installed elsewhere):

```powershell
$desktopCli = 'C:\Program Files\DeepSeek Harness\resources\runtime\cli\bin\dsh.cmd'
& $desktopCli plugin --profile desktop add (Resolve-Path .\dsh-custom-provider-settings-0.12.0.tgz).Path
```

For Web with the CLI:

```powershell
npx --yes -p @deepseek-ai/dsh@0.3.0-rc.4 dsh plugin --profile web add (Resolve-Path .\dsh-custom-provider-settings-0.12.0.tgz).Path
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
& $desktopCli plugin --profile desktop add (Resolve-Path .\dist\dsh-custom-provider-settings-0.12.0.tgz).Path
```

When testing a rebuilt package at the same version, use a fresh filename or uninstall the previous package first so the package manager does not reuse its cached tarball.

### Uninstall

```powershell
& $desktopCli plugin --profile desktop remove dsh-custom-provider-settings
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
- Global headers continue to use the official `settings.models.footer` slot. `settings.models.provider-card` is only an invisible provider anchor. DSH `0.3.0-rc.4` has no extension slot inside its provider editor or creation form, so this adaptation uses `MutationObserver` to mount a separate React root inside the native form only while it is open, and unmounts it on close. Collapsed rows remain visually identical to an installation without the plugin.
- The native Save/Create action is bridged through `remote.settings.mutate` so plugin fields are committed alongside native fields. When only plugin fields changed, they are written after the native Save successfully closes the editor. Native validation failures and Cancel do not save plugin drafts.
- Styling now uses DSH theme tokens throughout; hard-coded foreground colors that were unreadable in dark mode are gone, and card radii/depth follow native provider cards.
- The Host draft-discovery Remote was updated to the `0.3` TC39 decorator context. Its actual network path was verified against a running `0.3.0-rc.4` Host.
- Only headers, `reasoning`, `compat.thinkingFormat`, and `compat.supportsDeveloperRole` are written. The plugin never writes `models`.
- Model input types and per-model `reasoningEfforts` belong to the native DSH editor; the duplicate upstream UI was removed.
- Upstream's npm `publishConfig` was removed so this fork cannot accidentally publish under the occupied upstream npm name.

## Verification

- 35 automated tests pass against the dependencies resolved for DSH `0.3.0-rc.4` (Cordis `4.2.1`, `dsh-typert-protocol 0.3.0-rc.4`, Schemastery `3.20.1`). They cover Host config validation, request-header injection, edit/create draft discovery, native-save bridging, revision-aware writes and conflict retry, descriptor restoration, and cleanup.
- An isolated `web` profile created with DSH `0.3.0-rc.4`'s own CLI and linked to the development package was checked in real light and dark pages: collapsed rows show no plugin area; the extension appears inside edit and create forms with native matching colors, radii, inputs, and buttons.
- Live checks covered: an extension-only edit saved and restored by native Save; a combined native display-name and extension edit saved together while preserving `models`; an invalid header blocked native Save; native Cancel discarded drafts; creating a custom provider saved headers, default level, `thinkingFormat`, and `supportsDeveloperRole` with the native Create button and restored them on reopen.
- A local mock `/v1/models` endpoint confirmed that creation-form discovery went through `customProviderSettings/discoverModels` and received the unsaved `User-Agent: new-draft/1.0`, `X-New: new-value`, and the saved global header. Edit-form discovery also used its unsaved draft.
- The real desktop GUI was not restarted as part of automation. Desktop and Web share the Web client packages and Host Remote contract targeted by this adaptation. Back up the desktop profile before installing if desired.

## License and attribution

This project remains under the **MIT License**; see [LICENSE](LICENSE). The original notices are retained:

- Copyright (c) 2026 supersealwqas
- Copyright (c) 2026 JuneLearn (upstream credits part of its reasoning-level client logic to [JuneLearn/dsh-reasoning-settings](https://github.com/JuneLearn/dsh-reasoning-settings))
- Copyright (c) 2026 NycticoraxWatt (DSH 0.3 adaptation)

When redistributing source, packages, or modified versions, keep the copyright and MIT permission notices in LICENSE. See [CHANGELOG.md](CHANGELOG.md) for adaptation details.
