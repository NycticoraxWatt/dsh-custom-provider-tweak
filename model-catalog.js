/** Built-in model capability metadata used to fill known models. */
import { readFileSync } from 'node:fs'

const snapshot = JSON.parse(readFileSync(new URL('./model-catalog.json', import.meta.url), 'utf8'))
const MODELS = snapshot.models

/** Strip a provider namespace, variant suffix, and provider-specific decorations. */
export function normalizeModelId(id) {
  const afterSlash = String(id ?? '').slice(String(id ?? '').lastIndexOf('/') + 1)
  let normalized = (afterSlash.split(':')[0] ?? '').trim().replace(/@/g, '-').toLowerCase()
  if (normalized.endsWith('[1m]')) normalized = normalized.slice(0, -5).trim()
  return normalized
}

/** Look up one model's known metadata by normalized id. */
export function lookupModelMetadata(id) {
  const key = normalizeModelId(id)
  if (key.length === 0) return undefined
  const metadata = MODELS[key]
  return metadata === undefined ? undefined : { ...metadata, efforts: metadata.efforts === undefined ? undefined : { ...metadata.efforts } }
}

export function catalogSize() {
  return Object.keys(MODELS).length
}

function missingPositive(value) {
  return typeof value !== 'number' || !Number.isFinite(value) || value <= 0
}

function missingInput(value) {
  return !Array.isArray(value) || value.length === 0
}

/**
 * Fill only fields a discovery response did not disclose. Native adoption of a
 * discovered model already copies these four fields into the provider draft.
 */
export function enrichDiscoveredModels(models) {
  if (!Array.isArray(models)) return models
  return models.map((model) => {
    if (model === null || typeof model !== 'object' || typeof model.id !== 'string') return model
    const meta = lookupModelMetadata(model.id)
    if (meta === undefined) return model
    const next = { ...model }
    if (missingPositive(next.contextWindow) && missingPositive(meta.contextWindow) === false) next.contextWindow = meta.contextWindow
    if (missingPositive(next.maxTokens) && missingPositive(meta.maxTokens) === false) next.maxTokens = meta.maxTokens
    if (missingInput(next.inputModalities) && Array.isArray(meta.input) && meta.input.length > 0) next.inputModalities = [...meta.input]
    if ((typeof next.name !== 'string' || next.name.length === 0) && typeof meta.name === 'string') next.name = meta.name
    return next
  })
}

function missingEfforts(value) {
  if (value === undefined || value === null) return true
  // DSH's model editor uses `false` as "the reasoning switch is off", and an
  // absent value as the same state for new rows. Both are missing for a known
  // reasoning model; an intentional off is detected against the saved profile.
  if (value === false) return true
  return typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length === 0
}

function hasEnabledEfforts(model) {
  const value = model?.reasoningEfforts
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).some(level => level !== 'off')
}

// DSH's native reasoning switch fills this generic trio when it is turned on.
// A known model's catalog often declares a different set (deepseek-v4.1-flash
// uses off/low/high/max), so recognize the untouched native default and replace
// it with the catalog preset. Any other value is a user choice and is kept.
const NATIVE_DEFAULT_EFFORTS = { low: 'low', medium: 'medium', high: 'high' }

function isNativeDefaultEfforts(value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false
  const entries = Object.entries(value)
  return entries.length === 3
    && entries.every(([level, wire]) => NATIVE_DEFAULT_EFFORTS[level] === wire)
}

function sameJson(left, right) {
  return JSON.stringify(left) === JSON.stringify(right)
}

/**
 * Fill missing model parameters from the built-in table. Existing non-empty
 * user values are preserved. Used by the native provider Save/Create bridge
 * before the settings write is sent.
 *
 * `previousModels` is the provider's saved model list before this edit. A
 * known reasoning model whose previously saved levels were enabled and are now
 * cleared is an intentional switch-off and stays off. A newly added row (or a
 * legacy row that never had levels) is filled, including when the native draft
 * materializes `reasoningEfforts: false`.
 */
export function enrichProviderModels(models, { previousModels = [] } = {}) {
  if (!Array.isArray(models)) return { models, filled: [] }
  const previousById = new Map()
  for (const previous of Array.isArray(previousModels) ? previousModels : []) {
    if (previous !== null && typeof previous === 'object' && typeof previous.id === 'string') previousById.set(previous.id, previous)
  }
  const filled = []
  const output = models.map((model) => {
    if (model === null || typeof model !== 'object' || typeof model.id !== 'string') return model
    const meta = lookupModelMetadata(model.id)
    if (meta === undefined) return model
    const next = { ...model }
    const fields = []
    if ((typeof next.name !== 'string' || next.name.length === 0) && typeof meta.name === 'string') {
      next.name = meta.name
      fields.push('name')
    }
    if (missingPositive(next.contextWindow) && missingPositive(meta.contextWindow) === false) {
      next.contextWindow = meta.contextWindow
      fields.push('contextWindow')
    }
    if (missingPositive(next.maxTokens) && missingPositive(meta.maxTokens) === false) {
      next.maxTokens = meta.maxTokens
      fields.push('maxTokens')
    }
    if (missingInput(next.input) && Array.isArray(meta.input) && meta.input.length > 0) {
      next.input = [...meta.input]
      fields.push('input')
    }
    if (isNativeDefaultEfforts(next.reasoningEfforts)
      && meta.efforts !== undefined && !sameJson(next.reasoningEfforts, meta.efforts)) {
      next.reasoningEfforts = { ...meta.efforts }
      fields.push('reasoningEfforts')
    } else if (missingEfforts(next.reasoningEfforts) && !hasEnabledEfforts(previousById.get(model.id))) {
      if (meta.reasoning === false) {
        next.reasoningEfforts = false
        fields.push('reasoningEfforts')
      } else if (meta.efforts !== undefined) {
        next.reasoningEfforts = { ...meta.efforts }
        fields.push('reasoningEfforts')
      }
    }
    if (fields.length > 0) filled.push({ id: model.id, name: meta.name, fields })
    return fields.length > 0 ? next : model
  })
  return { models: output, filled }
}

/** Metadata of the test channel models, for diagnostics and documentation. */
export function catalogSummary(ids) {
  return ids.map(id => ({ id, metadata: lookupModelMetadata(id) }))
}

export const __test = { snapshot, MODELS }
