# Changelog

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
