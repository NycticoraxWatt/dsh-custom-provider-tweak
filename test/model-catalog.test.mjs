import assert from 'node:assert/strict'
import test from 'node:test'
import {
  catalogSize,
  enrichDiscoveredModels,
  enrichProviderModels,
  lookupModelMetadata,
  normalizeModelId,
} from '../model-catalog.js'

test('built-in catalog resolves all five models exposed by the test channel', () => {
  assert.ok(catalogSize() > 2000)
  const expected = {
    'minimaxai/minimax-m3.1-flash': [1_000_000, 128_000],
    'moonshotai/kimi-k3.1-pro': [1_048_576, 131_072],
    'qwen/qwen4-35b-a3b': [1_000_000, 262_144],
    'stepfun-ai/step-5-preview': [1_000_000, 64_000],
    'z-ai/glm-5.3-flash': [1_048_576, 131_072],
  }
  for (const [id, [contextWindow, maxTokens]] of Object.entries(expected)) {
    const meta = lookupModelMetadata(id)
    assert.ok(meta, `missing metadata for ${id}`)
    assert.equal(meta.contextWindow, contextWindow)
    assert.equal(meta.maxTokens, maxTokens)
    assert.deepEqual(meta.input, ['text', 'image'])
    assert.ok(meta.efforts && Object.keys(meta.efforts).length > 0, `missing thinking levels for ${id}`)
  }
  assert.deepEqual(lookupModelMetadata('minimaxai/minimax-m3.1-flash').efforts, {
    low: 'low', medium: 'medium', high: 'high', xhigh: 'xhigh', max: 'max',
  })
  assert.deepEqual(lookupModelMetadata('moonshotai/kimi-k3.1-pro').efforts, { low: 'low', high: 'high', max: 'max' })
  assert.deepEqual(lookupModelMetadata('qwen/qwen4-35b-a3b').efforts, { off: null, low: 'low', high: 'high', xhigh: 'xhigh' })
  assert.equal(lookupModelMetadata('does-not-exist'), undefined)
  assert.equal(normalizeModelId('Vendor/Model-Name:fast[1m]'), 'model-name')
  assert.equal(normalizeModelId('org/model@2026'), 'model-2026')
})

test('discovery enrichment fills only missing fields and preserves provider-reported values', () => {
  const output = enrichDiscoveredModels([
    { id: 'moonshotai/kimi-k3.1-pro', name: 'From endpoint' },
    { id: 'z-ai/glm-5.3-flash', contextWindow: 1234, maxTokens: 99, inputModalities: ['text'] },
    { id: 'unknown-model', name: 'Unknown' },
  ])
  assert.deepEqual(output[0], {
    id: 'moonshotai/kimi-k3.1-pro', name: 'From endpoint', contextWindow: 1_048_576, maxTokens: 131_072,
    inputModalities: ['text', 'image'],
  })
  assert.equal(output[1].contextWindow, 1234)
  assert.equal(output[1].maxTokens, 99)
  assert.deepEqual(output[1].inputModalities, ['text'])
  assert.deepEqual(output[2], { id: 'unknown-model', name: 'Unknown' })
})

test('provider enrichment fills missing context, output, input, and thinking levels without overwriting choices', () => {
  const input = [
    { id: 'z-ai/glm-5.3-flash' },
    { id: 'minimaxai/minimax-m3.1-flash', contextWindow: 42, maxTokens: 7, input: ['text'], reasoningEfforts: false, name: 'My name' },
    { id: 'unknown-model', contextWindow: 10 },
  ]
  const snapshot = JSON.stringify(input)
  const { models, filled } = enrichProviderModels(input)
  assert.equal(JSON.stringify(input), snapshot, 'caller models must not be mutated')
  assert.equal(filled.length, 2)
  assert.deepEqual(filled[0], { id: 'z-ai/glm-5.3-flash', name: 'GLM-5.3 Flash', fields: ['name', 'contextWindow', 'maxTokens', 'input', 'reasoningEfforts'] })
  assert.deepEqual(models[0], {
    id: 'z-ai/glm-5.3-flash', name: 'GLM-5.3 Flash', contextWindow: 1_048_576, maxTokens: 131_072,
    input: ['text', 'image'], reasoningEfforts: { low: 'low', high: 'high', max: 'max' },
  })
  assert.deepEqual(models[1], {
    id: 'minimaxai/minimax-m3.1-flash', contextWindow: 42, maxTokens: 7, input: ['text'], reasoningEfforts: {
      low: 'low', medium: 'medium', high: 'high', xhigh: 'xhigh', max: 'max',
    }, name: 'My name',
  })
  assert.deepEqual(models[2], { id: 'unknown-model', contextWindow: 10 })
})

test('new rows with native false default get reasoning levels; an intentional off after saved levels is preserved', () => {
  const newlyAdded = enrichProviderModels([{ id: 'deepseek-v4.1-flash', reasoningEfforts: false }])
  assert.deepEqual(newlyAdded.filled[0].fields, ['name', 'contextWindow', 'maxTokens', 'input', 'reasoningEfforts'])
  assert.deepEqual(newlyAdded.models[0].reasoningEfforts, { off: null, low: 'low', high: 'high', max: 'max' })

  const previousModels = [{ id: 'deepseek-v4.1-flash', reasoningEfforts: { low: 'low', high: 'high', max: 'max' } }]
  for (const reasoningEfforts of [undefined, false, null]) {
    const row = { id: 'deepseek-v4.1-flash', name: 'DeepSeek V4.1 Flash', contextWindow: 1000000, maxTokens: 384000, input: ['text', 'image'] }
    if (reasoningEfforts !== undefined) row.reasoningEfforts = reasoningEfforts
    const kept = enrichProviderModels([row], { previousModels })
    assert.deepEqual(kept.filled, [])
    assert.equal(Object.hasOwn(kept.models[0], 'reasoningEfforts'), reasoningEfforts !== undefined)
  }

  // A legacy row that never had levels is filled, including its saved false.
  const legacy = enrichProviderModels([{ id: 'deepseek-v4.1-flash', reasoningEfforts: false }], {
    previousModels: [{ id: 'deepseek-v4.1-flash', reasoningEfforts: false }],
  })
  assert.equal(legacy.filled.length, 1)
  assert.equal(legacy.models[0].reasoningEfforts.high, 'high')
})

test('the native low/medium/high default is replaced by the known model preset', () => {
  const nativeDefault = { low: 'low', medium: 'medium', high: 'high' }
  const preset = { off: null, low: 'low', high: 'high', max: 'max' }

  const fresh = enrichProviderModels([{ id: 'deepseek-v4.1-flash', reasoningEfforts: { ...nativeDefault } }])
  assert.ok(fresh.filled[0].fields.includes('reasoningEfforts'))
  assert.deepEqual(fresh.models[0].reasoningEfforts, preset)

  // A profile saved by the earlier auto-fill is migrated as well.
  const migrated = enrichProviderModels(
    [{ id: 'deepseek-v4.1-flash', reasoningEfforts: { ...nativeDefault } }],
    { previousModels: [{ id: 'deepseek-v4.1-flash', reasoningEfforts: { ...nativeDefault } }] },
  )
  assert.deepEqual(migrated.models[0].reasoningEfforts, preset)

  // A level set the user changed is not the native default and stays untouched.
  const custom = { low: 'low', high: 'high' }
  const customRow = {
    id: 'deepseek-v4.1-flash', name: 'DeepSeek V4.1 Flash',
    contextWindow: 1000000, maxTokens: 384000, input: ['text', 'image'],
    reasoningEfforts: { ...custom },
  }
  const kept = enrichProviderModels(
    [customRow],
    { previousModels: [customRow] },
  )
  assert.deepEqual(kept.filled, [])
  assert.deepEqual(kept.models[0].reasoningEfforts, custom)
})

test('an off-only saved map does not count as enabled reasoning', () => {
  const { models, filled } = enrichProviderModels(
    [{ id: 'deepseek-v4.1-flash', reasoningEfforts: false }],
    { previousModels: [{ id: 'deepseek-v4.1-flash', reasoningEfforts: { off: null } }] },
  )
  assert.equal(filled.length, 1)
  assert.equal(models[0].reasoningEfforts.max, 'max')
})
