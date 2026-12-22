/** Cordis plugin for model request headers and custom-provider settings. */
import z from '@deepseek-ai/schemastery'
import { Remote, TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol'
import { installRequestHeaderBridge, runWithRequestHeaders } from './request-headers.js'
import { configuredRpmPolicy, installRpmBridge, rpmStatus } from './rpm.js'
import { enrichDiscoveredModels, enrichProviderModels } from './model-catalog.js'

export const name = 'dsh-custom-provider-tweak'
export const inject = ['llm', 'settings']

export const SETTINGS_NAMESPACE = 'dsh-custom-provider-tweak'
const HTTP_TOKEN = /^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/
const HeaderSchema = z.dict(z.string().pattern(/^[^\r\n]*$/).required(), z.string().pattern(HTTP_TOKEN))
const RpmEntrySchema = z.object({
  mode: z.union(['manual', 'auto']).required(),
  rpm: z.number().min(1).max(100000),
})
const RpmSchema = z.dict(RpmEntrySchema)
const SettingsSchema = z.object({
  globalHeaders: HeaderSchema.default({}),
  providerRpm: RpmSchema.default({}),
})
export const Config = z.object({
  globalHeaders: HeaderSchema.default({}).volatile(),
  providerRpm: RpmSchema.default({}).volatile(),
})

const DISCOVERY_PATH = '/dsh-custom-provider-tweak/discover-models'
const REMOTE_NAMESPACE = 'customProviderTweak'
const MAX_BODY_BYTES = 128 * 1024

function requestHeader(req, name) {
  const value = req.headers?.[name]
  return typeof value === 'string' ? value : undefined
}

function parseAuthority(value) {
  try {
    return new URL(`http://${value}`)
  } catch {
    return undefined
  }
}

function isLoopbackHostname(hostname) {
  if (hostname === 'localhost' || hostname === '[::1]') return true
  const parts = hostname.split('.')
  return parts.length === 4 && parts[0] === '127'
    && parts.every(part => /^\d{1,3}$/.test(part) && Number(part) <= 255)
}

function isTrustedDiscoveryRequest(req) {
  const host = requestHeader(req, 'host')
  if (host === undefined) return false
  const hostURL = parseAuthority(host)
  if (hostURL === undefined || !isLoopbackHostname(hostURL.hostname)) return false
  if (requestHeader(req, 'sec-fetch-site')?.toLowerCase() === 'cross-site') return false
  const origin = requestHeader(req, 'origin')
  if (origin !== undefined) {
    try {
      if (new URL(origin).host !== hostURL.host) return false
    } catch {
      return false
    }
  }
  return true
}

class RequestError extends Error {
  constructor(message, status = 400) {
    super(message)
    this.status = status
  }
}

function objectOf(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value : {}
}

function writeJson(res, status, value) {
  const body = JSON.stringify(value)
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
  res.end(body)
}

async function readJson(req) {
  const chunks = []
  let total = 0
  for await (const chunk of req) {
    total += chunk.byteLength
    if (total > MAX_BODY_BYTES) throw new RequestError('request body is too large', 413)
    chunks.push(chunk)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new RequestError('request body must be valid JSON')
  }
}

function stringField(value, name, required = false) {
  if (typeof value !== 'string' || (required && value.length === 0)) {
    throw new RequestError(`${name} must be a ${required ? 'non-empty ' : ''}string`)
  }
  return value
}

function requestHeaders(value) {
  const raw = objectOf(value)
  const entries = []
  for (const [name, headerValue] of Object.entries(raw)) {
    stringField(name, 'header name', true)
    if (!HTTP_TOKEN.test(name)) throw new RequestError('header name is invalid')
    const parsed = stringField(headerValue, `header ${name}`)
    if (/\r|\n/.test(parsed)) throw new RequestError(`header ${name} contains a line break`)
    entries.push([name, parsed])
  }
  return Object.fromEntries(entries)
}

function validateProviderRpm(value) {
  for (const [provider, rawEntry] of Object.entries(objectOf(value))) {
    stringField(provider, 'provider', true)
    const entry = objectOf(rawEntry)
    if (entry.mode === 'auto') continue
    if (entry.mode !== 'manual') throw new RequestError('RPM mode must be "manual" or "auto"')
    if (!Number.isInteger(entry.rpm) || entry.rpm < 1 || entry.rpm > 100000) {
      throw new RequestError(`RPM for provider ${provider} must be an integer from 1 to 100000`)
    }
  }
}

function mergeHeaders(...sources) {
  const merged = new Map()
  for (const source of sources) {
    for (const [name, value] of Object.entries(objectOf(source))) {
      if (typeof value !== 'string') continue
      merged.set(name.toLowerCase(), [name, value])
    }
  }
  return Object.fromEntries(merged.values())
}

function discoveryRequest(ctx, input) {
  const body = objectOf(input)
  const provider = stringField(body.provider, 'provider')
  const baseURL = stringField(body.baseURL, 'baseURL', true)
  const api = stringField(body.api, 'api')
  const apiKey = body.apiKey === undefined ? undefined : stringField(body.apiKey, 'apiKey', true)
  const descriptors = ctx.get?.('settings')?.describe?.({ redactSecrets: true }) ?? []
  const headers = mergeHeaders(
    requestHeaders(objectOf(descriptors.find(entry => String(entry?.ns) === SETTINGS_NAMESPACE)?.value).globalHeaders),
    requestHeaders(body.headers),
  )
  const providers = objectOf(objectOf(descriptors.find(entry => String(entry?.ns) === 'llm-pi-ai')?.value).providers)
  const stored = objectOf(providers[provider])
  // Native discovery rewrites these after reading saved headers. Preserve its
  // current defaults and credential resolution while replacing all draft fields.
  const nativeHeaders = new Set(['accept', 'user-agent'])
  if (api === 'anthropic-messages') nativeHeaders.add('anthropic-version')
  if (apiKey !== undefined || typeof stored.apiKeyEnv === 'string') {
    nativeHeaders.add(api === 'anthropic-messages' ? 'x-api-key' : 'authorization')
  }
  const removeHeaders = Object.keys(objectOf(stored.headers)).filter(name => !nativeHeaders.has(name.toLowerCase()))
  return {
    headers,
    removeHeaders,
    request: { provider, baseURL, api, headers, ...apiKey === undefined ? {} : { apiKey } },
  }
}

async function discoverWithDraftHeaders(ctx, input, signal) {
  if (Buffer.byteLength(JSON.stringify(input) ?? '') > MAX_BODY_BYTES) {
    throw new RequestError('request body is too large', 413)
  }
  const { request, headers, removeHeaders } = discoveryRequest(ctx, input)
  try {
    const models = await runWithRequestHeaders(headers,
      () => ctx.llm.discoverModels('llm-pi-ai', request, signal), removeHeaders)
    return enrichDiscoveredModels(models)
  } catch {
    if (signal?.aborted) throw signal.reason
    throw new Error('model discovery failed')
  }
}

class DraftModelDiscovery extends TypertRemoteService {
  static inject = ['llm', 'settings']

  constructor(ctx) {
    super(ctx, REMOTE_NAMESPACE)
    // Apply the public @Remote metadata in plain JavaScript, without a build step.
    // DSH 0.3 takes a TC39 decorator context here: the initializer marks this
    // instance's prototype, which remoteMethods() and the Gateway both read.
    for (const method of ['discoverModels', 'enrichModels', 'getRpmStatus']) {
      Remote(this[method], {
        private: false,
        static: false,
        name: method,
        addInitializer: initialize => initialize.call(this),
      })
    }
  }

  async discoverModels(request, signal) {
    return discoverWithDraftHeaders(this.ctx, request, signal)
  }

  async enrichModels(providerId, models, previousModels) {
    stringField(providerId, 'providerId')
    if (!Array.isArray(models) || models.length > 500) {
      throw new RequestError('models must be an array of at most 500 entries')
    }
    if (previousModels !== undefined && (!Array.isArray(previousModels) || previousModels.length > 500)) {
      throw new RequestError('previousModels must be an array of at most 500 entries')
    }
    return enrichProviderModels(models, { previousModels })
  }

  async getRpmStatus(providerId) {
    const live = rpmStatus(providerId)
    if (live !== undefined) return live
    const policy = configuredRpmPolicy(this.ctx.get?.('settings'), providerId)
    if (policy === undefined) return null
    return {
      mode: policy.mode,
      limit: policy.mode === 'manual' ? policy.rpm : undefined,
      source: policy.mode === 'manual' ? 'manual' : undefined,
      headerLimit: undefined,
      learnedLimit: undefined,
      cooldownRemainingMs: 0,
      last429At: undefined,
      lastStatus: undefined,
      count429: 0,
      recentRequests: 0,
    }
  }
}

function installDiscoveryRoute(ctx) {
  const handler = async (req, res) => {
    if (!isTrustedDiscoveryRequest(req)) {
      writeJson(res, 403, { error: 'forbidden' })
      return
    }
    if (req.method !== 'POST') {
      res.setHeader('allow', 'POST')
      writeJson(res, 405, { error: 'method not allowed' })
      return
    }
    const contentType = requestHeader(req, 'content-type')?.split(';', 1)[0]?.trim().toLowerCase()
    if (contentType !== 'application/json') {
      writeJson(res, 415, { error: 'content type must be application/json' })
      return
    }
    try {
      const models = await discoverWithDraftHeaders(ctx, await readJson(req))
      writeJson(res, 200, { models })
    } catch (error) {
      const status = error instanceof RequestError ? error.status : 502
      writeJson(res, status, { error: error instanceof RequestError ? error.message : 'model discovery failed' })
    }
  }
  return ctx.webServer.register({ kind: 'exact', path: DISCOVERY_PATH, handler })
}

/**
 * Install request-scoped header injection for llm-pi-ai calls and discovery.
 * @param ctx - Cordis context that owns the listeners and cleanup effects.
 * @returns nothing; the context owns every installed effect.
 */
export function apply(ctx) {
  const settings = ctx.get?.('settings') ?? ctx.settings
  if (typeof settings?.register === 'function') {
    settings.register(SETTINGS_NAMESPACE, SettingsSchema, {
      base: { globalHeaders: {}, providerRpm: {} },
      validate: value => {
        requestHeaders(value.globalHeaders)
        validateProviderRpm(value.providerRpm)
      },
    })
  } else if (typeof settings?.configure === 'function') {
    ctx.effect(() => settings.configure({ auto: false }, ctx.fiber))
  }
  installRequestHeaderBridge(ctx)
  installRpmBridge(ctx)
  if (typeof ctx.plugin === 'function') ctx.plugin(DraftModelDiscovery)
  if (typeof ctx.inject === 'function') {
    ctx.inject(['webServer'], webCtx => {
      webCtx.effect(() => installDiscoveryRoute(webCtx), 'dsh-custom-provider-tweak.discovery-route')
    })
  } else if (ctx.webServer !== undefined) {
    ctx.effect(() => installDiscoveryRoute(ctx), 'dsh-custom-provider-tweak.discovery-route')
  }
}

export { DISCOVERY_PATH, REMOTE_NAMESPACE }
export const __test = { MAX_BODY_BYTES, DraftModelDiscovery, installDiscoveryRoute, isTrustedDiscoveryRequest, validateProviderRpm }
