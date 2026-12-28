import assert from 'node:assert/strict'
import test from 'node:test'
import { readFile } from 'node:fs/promises'

test('declares support for DSH 0.4.0-rc.1 and keeps the redistributable package contents', async () => {
  const manifest = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'))
  assert.equal(manifest.name, 'dsh-custom-provider-tweak')
  assert.equal(manifest.version, '0.16.0-dsh.0.4.0-rc.1')
  assert.equal(manifest.license, 'MIT')
  assert.equal(manifest.engines.dsh, '^0.4.0-rc.1')
  assert.equal(manifest.engines.node, '^24.22.3 || >=26.13.1')
  assert.equal(manifest.peerDependencies['@deepseek-ai/cordis'], '~4.3.0')
  assert.equal(manifest.peerDependencies['@deepseek-ai/dsh-typert-protocol'], '^0.4.0-rc.1')
  assert.equal(manifest.dsh.bundle.patch, './cordis.patch.yml')
  assert.equal(manifest.dsh.client.platform, 'web')
  assert.ok(manifest.dsh.client.inject.includes('@deepseek-ai/dsh-client-ui-settings-models'))
  for (const file of ['client.js', 'request-headers.js', 'rpm.js', 'model-catalog.js', 'model-catalog.json', 'LICENSE', 'CHANGELOG.md', 'THIRD_PARTY_NOTICES.md']) {
    assert.equal(manifest.files.includes(file), true, `${file} must ship in the package`)
  }
  assert.equal(manifest.files.some(file => file.endsWith('.tgz')), false)
  assert.equal('publishConfig' in manifest, false, 'the fork must not publish to the upstream npm name')
})

test('keeps the native provider row unchanged and mounts only inside open editors', async () => {
  const client = await readFile(new URL('../client.js', import.meta.url), 'utf8')
  assert.equal(client.includes('settings.models.provider-card'), true)
  assert.equal(client.includes('settings.models.footer'), true)
  assert.equal(client.includes('settings.modelRequest'), true)
  assert.equal(client.includes('MutationObserver'), true)
  assert.equal(client.includes('createRoot'), true)
  assert.equal(client.includes('data-dsh-mrs-anchor'), true)
  assert.equal(client.includes('data-dsh-mrs-editor-host'), true)
  assert.equal(client.includes('placeholder="acme-gateway"'), true)
  assert.equal(client.includes('react-dom/client'), true)
  assert.equal(client.includes('window.__ModuleLoader__.load'), true)
  assert.equal(client.includes('@deepseek-ai/dsh-client-ui-primitives'), false)
  assert.equal(client.includes('/dsh-custom-provider-tweak/discover-models'), true)
  assert.equal(client.includes("const REMOTE_NAMESPACE = 'customProviderTweak'"), true)
  assert.equal(client.includes('${REMOTE_NAMESPACE}/discoverModels'), true)
  assert.equal(client.includes("const SETTINGS_NAMESPACE = 'dsh-custom-provider-tweak'"), true)
  assert.equal(client.includes('rpmMode'), true)
  assert.equal(client.includes("h('div', { className: 'dsh-mrs-subhead' }, h('span', null, t('rpm')))"), false)
  assert.equal(client.includes('applyReasoningAutofill'), true)
  assert.equal(client.includes("'compat', 'supportsDeveloperRole'"), true)
  assert.equal(client.includes('--dsw-alias-button-primary-fill'), true)
  assert.equal(client.includes('--dsw-alias-settings-card-fill'), true)
  assert.equal(client.includes('--dsw-radius-xl'), true)
  assert.equal(client.includes('color:#fff'), false)
})

test('preserves both upstream copyright notices and the MIT permission text', async () => {
  const license = await readFile(new URL('../LICENSE', import.meta.url), 'utf8')
  assert.match(license, /^MIT License\r?\n/)
  assert.match(license, /Copyright \(c\) 2026 supersealwqas/)
  assert.match(license, /Copyright \(c\) 2026 JuneLearn/)
  assert.match(license, /Copyright \(c\) 2026 NycticoraxWatt \(DeepSeek Harness 0\.3 and 0\.4 adaptation\)/)
  assert.match(license, /to use, copy, modify, merge, publish, distribute, sublicense, and\/or sell/)
  assert.match(license, /The above copyright notice and this permission notice shall be included/)
})
