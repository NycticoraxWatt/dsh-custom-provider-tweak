import assert from 'node:assert/strict'
import test from 'node:test'
import { readFile } from 'node:fs/promises'

test('declares support for DSH 0.3.0-rc.4 and keeps the redistributable package contents', async () => {
  const manifest = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'))
  assert.equal(manifest.name, 'dsh-custom-provider-settings')
  assert.equal(manifest.version, '0.11.0')
  assert.equal(manifest.license, 'MIT')
  assert.equal(manifest.engines.dsh, '^0.3.0-rc.4')
  assert.equal(manifest.engines.node, '^24.22.3 || >=26.13.1')
  assert.equal(manifest.peerDependencies['@deepseek-ai/cordis'], '~4.2.1')
  assert.equal(manifest.peerDependencies['@deepseek-ai/dsh-typert-protocol'], '^0.3.0-rc.4')
  assert.equal(manifest.dsh.bundle.patch, './cordis.patch.yml')
  assert.equal(manifest.dsh.client.platform, 'web')
  assert.ok(manifest.dsh.client.inject.includes('@deepseek-ai/dsh-client-ui-settings-models'))
  for (const file of ['client.js', 'request-headers.js', 'LICENSE', 'CHANGELOG.md']) {
    assert.equal(manifest.files.includes(file), true, `${file} must ship in the package`)
  }
  assert.equal(manifest.files.some(file => file.endsWith('.tgz')), false)
  assert.equal('publishConfig' in manifest, false, 'the fork must not publish to the upstream npm name')
})

test('uses the 0.3 Models slots instead of the removed DOM scraping integration', async () => {
  const client = await readFile(new URL('../client.js', import.meta.url), 'utf8')
  assert.equal(client.includes('settings.models.provider-card'), true)
  assert.equal(client.includes('settings.models.footer'), true)
  assert.equal(client.includes('settings.modelRequest'), true)
  assert.equal(client.includes('MutationObserver'), false)
  assert.equal(client.includes('createRoot'), false)
  assert.equal(client.includes('window.__ModuleLoader__.load'), true)
  assert.equal(client.includes('@deepseek-ai/dsh-client-ui-primitives'), false)
  assert.equal(client.includes('/dsh-custom-provider-settings/discover-models'), true)
  assert.equal(client.includes('customProviderSettings/discoverModels'), true)
  assert.equal(client.includes("'compat', 'supportsDeveloperRole'"), true)
})

test('preserves both upstream copyright notices and the MIT permission text', async () => {
  const license = await readFile(new URL('../LICENSE', import.meta.url), 'utf8')
  assert.match(license, /^MIT License\r?\n/)
  assert.match(license, /Copyright \(c\) 2026 supersealwqas/)
  assert.match(license, /Copyright \(c\) 2026 JuneLearn/)
  assert.match(license, /Copyright \(c\) 2026 NycticoraxWatt \(DeepSeek Harness 0\.3 adaptation\)/)
  assert.match(license, /to use, copy, modify, merge, publish, distribute, sublicense, and\/or sell/)
  assert.match(license, /The above copyright notice and this permission notice shall be included/)
})
