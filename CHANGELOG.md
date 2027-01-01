# Changelog

## 0.16.3-dsh-V0.4.1-alpha.2 - 2027-01-01

- Target DSH `0.4.1-alpha.2` and align the lockfile with its Typert protocol `0.4.1-alpha.2`, Cordis `4.3.1-alpha.3` and Schemastery `3.21.1-alpha.3`. Node requirements are unchanged.
- Test real Cordis activation, model discovery without an HTTP server, and cleanup on disposal. No changes to provider settings or saved data are needed.

## 0.16.2-dsh.0.4.1-alpha.1 - 2026-12-29

- Adapt to DeepSeek Harness `0.4.1-alpha.1`: `engines.dsh` is `^0.4.1-alpha.1`, DSH peers are Cordis `~4.3.1-alpha.1` and `dsh-typert-protocol ^0.4.1-alpha.1`, and the Schemastery dependency is `^3.21.1-alpha.1`.
- Remove `@deepseek-ai/dsh-client-runtime` from `dsh.client.inject`; that package is gone in DSH 0.4.1-alpha.1. The settings slots, editor DOM, `settings.configure`, model discovery, web server registration, and Typert Remote APIs remain compatible.
- Keep the DSH 0.4.1-alpha.1 session-mode change (Creator/Standard merged into Agent mode) out of scope: the plugin does not depend on session modes.
- Keep the built-in model catalog from cc-switch/models.dev unchanged; it was not regenerated from the pi-ai 1.12.0 catalog.
- Add the official "powered by dsh" badge to `README.md` and `README.en.md`.
- Update tests and publish the release TGZ for this version.

## 0.16.1-dsh.0.4.0-rc.1 - 2026-12-29

- Add localized Plugin Manager metadata in `locale/en.json` and `locale/zh.json`, so the plugin title and description follow the DSH language.
- Export `./locale/*.json` and include the locale files in the published package.
- Publish the release TGZ for this version.

## 0.16.0-dsh.0.4.0-rc.1 - 2026-12-29

- Add per-provider retry and timeout controls to the request settings section: max retries, stream idle timeout, and request timeout are written to the native `llm-pi-ai` provider fields (`retryPolicy.maxRetries`, `streamIdleTimeoutMs`, `timeoutMs`). Defaults remain 5 retries and 300000 ms; retry mode, error codes, and backoff remain in the native Customized section.
- Show effective retry/timeout values, validate drafts before the native Save, and write only the fields the user edited so changes made in the native retry editor are not overwritten.
- Document retries and timeouts, including the `Stream ended without finish_reason` → `TRANSPORT` behavior and the UniAPI-style upstream retry case.
- Adopt the `0.16.0-dsh.0.4.0-rc.1` version scheme and replace the upstream-difference README section with a short origin/credits note.
- Update tests; all 60 tests pass.

## 0.15.0 - 2026-12-29

- Remove the duplicated "RPM limit" heading in the provider settings section; the field label appears once.
- Fill a known model's `reasoningEfforts` in the native editor as soon as its row is added or opened, so the reasoning switch turns on with the catalog preset instead of staying off until a later save.
- Replace DSH's untouched native default `low/medium/high` trio with the known model's catalog preset (for example `deepseek-v4.1-flash` gets `off/low/high/max`); custom level sets and an intentional switch-off are preserved.
- Add regression tests for native-default replacement and live reasoning auto-fill; all 55 tests pass.

## 0.14.0 - 2026-12-29

- Adapt the fork to DeepSeek Harness `0.4.0-rc.1`: `engines.dsh` is `^0.4.0-rc.1`, DSH peers are Cordis `~4.3.0` and `dsh-typert-protocol ^0.4.0-rc.1`, and the Schemastery dependency is `^3.21.0`.
- Move plugin settings to the 0.4 Config-driven volatile fields. `settings.register` is removed in DSH 0.4, so the plugin no longer calls it; `globalHeaders` and `providerRpm` are projected from the plugin row (entry id `dsh-custom-provider-tweak`), and the plugin only calls `settings.configure({ auto: false }, ctx.fiber)` to keep its own Models page.
- Tighten the RPM Config schema into manual/auto branches: `manual` requires an integer `rpm` from 1 to 100000, and `auto` accepts only `mode: auto`.
- Migrate Client associated service injection keys to `remote:llm` and `remote:settings` for Cordis 4.3; property access remains `remote.llm` / `remote.settings`.
- Keep compatibility with DSH 0.4 provider editor DOM (`_editor` / `_editorFooter` classes, `acme-gateway` create placeholder), the `settings.models.provider-card` and `settings.models.footer` slots, the `settings` Remote `describe`/`mutate` result shape and `settings/conflict` code, the Typert Gateway SRC parameter parsing, and the custom `customProviderTweak` RPC through `connection.rpc.call`.
- Update the test assertions and dependency lock to 0.4.0-rc.1; all 49 tests pass.
- Update README installation and compatibility notes for DSH 0.4.0-rc.1 and Linux/macOS CLI usage.

## 0.13.1 - 2026-12-22

- Fix known reasoning models not being auto-enabled when the native draft stores `reasoningEfforts: false` or clears the field. New rows and legacy rows without levels now receive the built-in thinking-level map (for example `deepseek-v4.1-flash`).
- Distinguish an intentional switch-off by comparing with the previously saved model list: a known model that already had saved levels and is cleared in this edit stays off. The previous-model context is passed through the `enrichModels` Remote.
- Add regression coverage for false defaults, new rows, legacy false rows, intentional off, and client previous-model RPC context (49 tests total).

## 0.13.0 - 2026-12-22

- Rename package, plugin, Cordis settings namespace, Remote namespace, and discovery route to `dsh-custom-provider-tweak` / `customProviderTweak`; old 0.12 namespace configuration is not migrated automatically.
- Add per-provider RPM policy: default unlimited, manual rolling 60-second limiter, or auto-detect from standard response headers and `429`/`Retry-After` feedback; expose status through `getRpmStatus`.
- Add built-in model metadata (2,470 entries) derived from cc-switch's reviewed Pi model/thinking profiles and models.dev; `enrichModels` fills missing name, context, max output, input modalities, and `reasoningEfforts` during native Save/Create without overwriting explicit values.
- Model discovery enriches undisclosed context/output/input metadata before the native picker adopts candidates.
- Add third-party notices for cc-switch and models.dev.

## 0.12.0 - 2026-12-22

- Show provider headers and compatibility settings only inside the native edit/create form; collapsed provider rows look unchanged.
- Support configuring headers, default reasoning level, thinking format, and system-role compatibility during custom provider creation.
- Save extension fields with the native Save/Create button; Cancel discards drafts and invalid headers block native save.
- Apply the creation form's unsaved local headers to "Fetch available models" and adapt the compatibility controls when the native API protocol changes.
- Restyle both the provider section and global header card with DSH theme tokens for matching light/dark depth, radii, inputs, and buttons.

## 0.11.0 - 2026-12-22

Community adaptation for DeepSeek Harness `0.3.0-rc.4`.

- Publish the fork as the `NycticoraxWatt/dsh-custom-provider-tweak` repository. The package/plugin/config name stays `dsh-custom-provider-settings` for upgrade compatibility.
- Move the Models settings UI to the official `settings.models.provider-card` and `settings.models.footer` slots. The previous DOM scraping and React root injection are removed.
- Use the `0.3` settings document for provider headers, default reasoning level, reasoning wire format, and `supportsDeveloperRole`. Writes are path-addressed and never rewrite `models`.
- Retire the duplicate per-model input/reasoning editor: Harness `0.3` now edits those fields natively.
- Apply a provider's unsaved header draft to its next model-discovery request through the plugin's own Remote; saved global headers still apply to every discovery request.
- Update the plain-JavaScript Remote registration for the `0.3` TC39 decorator context and update DSH peer/engine versions.
- Remove the npm `publishConfig`: this fork is distributed from GitHub and does not publish to the upstream npm package name.

The original copyright and MIT license notices are retained in `LICENSE`. The upstream project is [supersealwqas/dsh-custom-provider-settings](https://github.com/supersealwqas/dsh-custom-provider-settings).
