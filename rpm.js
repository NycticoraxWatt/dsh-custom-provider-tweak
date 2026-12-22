/** Per-provider requests-per-minute (RPM) limiting and adaptive detection. */
import { AsyncLocalStorage } from 'node:async_hooks'

const SETTINGS_NAMESPACE = 'dsh-custom-provider-tweak'
const WINDOW_MS = 60_000
const RUNTIME_KEY = Symbol.for('dsh-custom-provider-tweak.rpm-runtime')

const runtime = globalThis[RUNTIME_KEY] ??= {
  storage: new AsyncLocalStorage(),
  controllers: new Map(),
  fetchEntries: new Map(),
  fetch: undefined,
}

function objectOf(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value : {}
}

function positiveInteger(value) {
  return typeof value === 'number' && Number.isFinite(value) && Number.isInteger(value) && value > 0
}

export function configuredRpmPolicy(settings, provider) {
  if (settings === undefined || typeof settings.describe !== 'function') return undefined
  if (typeof provider !== 'string' || provider.length === 0) return undefined
  let descriptors
  try {
    descriptors = settings.describe({ redactSecrets: true })
  } catch {
    return undefined
  }
  const descriptor = descriptors.find(entry => String(entry?.ns) === SETTINGS_NAMESPACE)
  const entry = objectOf(objectOf(objectOf(descriptor?.value).providerRpm)[provider])
  if (entry.mode === 'auto') return { mode: 'auto' }
  if (entry.mode === 'manual' && positiveInteger(entry.rpm)) return { mode: 'manual', rpm: entry.rpm }
  return undefined
}

function headerOf(headers, name) {
  if (headers === undefined || headers === null) return undefined
  if (typeof headers.get === 'function') {
    const value = headers.get(name)
    return value === null ? undefined : value
  }
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === name) return value === undefined || value === null ? undefined : String(value)
  }
  return undefined
}

const REQUEST_LIMIT_HEADERS = [
  'x-ratelimit-limit-requests',
  'anthropic-ratelimit-requests-limit',
  'x-ratelimit-requests-limit',
  'ratelimit-limit',
  'x-ratelimit-limit',
]

export function parseRpmLimitHeaders(headers) {
  for (const name of REQUEST_LIMIT_HEADERS) {
    const raw = headerOf(headers, name)
    if (raw === undefined) continue
    const value = Number(String(raw).trim())
    if (Number.isFinite(value) && value > 0) return Math.floor(value)
  }
  return undefined
}

/** Parse Retry-After seconds or HTTP-date into milliseconds. */
export function parseRetryAfter(headers, now = Date.now()) {
  const raw = headerOf(headers, 'retry-after')
  if (raw === undefined) return undefined
  const text = String(raw).trim()
  if (/^\d+(?:\.\d+)?$/.test(text)) return Math.max(0, Math.ceil(Number(text) * 1000))
  const at = Date.parse(text)
  return Number.isFinite(at) ? Math.max(0, at - now) : undefined
}

function abortError(signal) {
  if (signal?.reason instanceof Error) return signal.reason
  const error = new Error('RPM wait aborted')
  error.name = 'AbortError'
  return error
}

function wait(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(abortError(signal))
      return
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, Math.max(0, ms))
    function onAbort() {
      clearTimeout(timer)
      reject(abortError(signal))
    }
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

export function createRpmLimiter({ now = Date.now, sleep = wait } = {}) {
  const states = new Map()

  const stateOf = (provider) => {
    let state = states.get(provider)
    if (state === undefined) {
      state = {
        queue: Promise.resolve(),
        timestamps: [],
        policy: undefined,
        headerLimit: undefined,
        learnedLimit: undefined,
        source: undefined,
        cooldownUntil: 0,
        last429At: undefined,
        lastStatus: undefined,
        lastSuccessAt: undefined,
        count429: 0,
        successes: [],
        learningAfter429: false,
        clearWindowAfterCooldown: false,
      }
      states.set(provider, state)
    }
    return state
  }

  const asyncSleep = (ms, signal) => sleep(ms, signal)

  const reserve = async (state, policy, signal) => {
    for (;;) {
      if (signal?.aborted) throw abortError(signal)
      const at = now()
      if (state.cooldownUntil > at) {
        await asyncSleep(state.cooldownUntil - at, signal)
        continue
      }
      if (state.clearWindowAfterCooldown) {
        state.timestamps = []
        state.successes = []
        state.learningAfter429 = false
        state.clearWindowAfterCooldown = false
      }
      const limit = policy.mode === 'manual'
        ? policy.rpm
        : state.headerLimit ?? state.learnedLimit
      if (!positiveInteger(limit)) {
        state.timestamps.push(at)
        return
      }
      state.timestamps = state.timestamps.filter(timestamp => at - timestamp < WINDOW_MS)
      if (state.timestamps.length < limit) {
        state.timestamps.push(at)
        return
      }
      await asyncSleep(state.timestamps[0] + WINDOW_MS - at, signal)
    }
  }

  const acquire = async (provider, policy, signal) => {
    if (policy === undefined || (policy.mode !== 'manual' && policy.mode !== 'auto')) return
    const state = stateOf(provider)
    state.policy = policy
    const previous = state.queue
    let release
    const gate = new Promise(resolve => { release = resolve })
    state.queue = previous.then(() => gate)
    await previous
    try {
      await reserve(state, policy, signal)
    } finally {
      release()
    }
  }

  const observe = (provider, response) => {
    const state = states.get(provider)
    if (state === undefined || state.policy === undefined) return
    const at = now()
    const status = Number(response?.status)
    if (!Number.isFinite(status)) return
    state.lastStatus = status
    const headerLimit = parseRpmLimitHeaders(response?.headers)
    if (headerLimit !== undefined) {
      state.headerLimit = headerLimit
      state.source = 'headers'
    }
    if (status === 429) {
      state.count429 += 1
      state.last429At = at
      const retryAfter = parseRetryAfter(response?.headers, at)
      state.cooldownUntil = Math.max(state.cooldownUntil, at + (retryAfter ?? WINDOW_MS))
      state.clearWindowAfterCooldown = true
      if (state.policy.mode === 'auto' && headerLimit === undefined) {
        const observed = state.successes.filter(timestamp => at - timestamp < WINDOW_MS).length
        state.learnedLimit = Math.max(1, observed)
        state.source = '429'
        state.learningAfter429 = true
      }
    } else if (status >= 200 && status < 300) {
      state.lastSuccessAt = at
      if (state.policy.mode === 'auto') {
        state.successes = state.successes.filter(timestamp => at - timestamp < WINDOW_MS)
        state.successes.push(at)
        if (state.learningAfter429 && headerLimit === undefined) {
          state.learnedLimit = Math.max(1, state.successes.length)
        }
      }
    }
  }

  const status = (provider) => {
    const state = states.get(provider)
    if (state === undefined) return undefined
    const at = now()
    const policy = state.policy
    const limit = policy?.mode === 'manual' ? policy.rpm : state.headerLimit ?? state.learnedLimit
    const timestamps = state.timestamps.filter(timestamp => at - timestamp < WINDOW_MS)
    const cooldownRemainingMs = Math.max(0, state.cooldownUntil - at)
    return {
      mode: policy?.mode,
      limit,
      source: state.source ?? (policy?.mode === 'manual' ? 'manual' : undefined),
      headerLimit: state.headerLimit,
      learnedLimit: state.learnedLimit,
      cooldownRemainingMs,
      last429At: state.last429At,
      lastStatus: state.lastStatus,
      count429: state.count429,
      recentRequests: timestamps.length,
    }
  }

  const snapshot = () => {
    const result = {}
    for (const provider of states.keys()) result[provider] = status(provider)
    return result
  }

  return { acquire, observe, status, snapshot, states }
}

export function rpmStatus(provider) {
  const controllers = [...runtime.controllers.values()]
  const controller = controllers[controllers.length - 1]
  if (controller === undefined) return provider === undefined ? {} : undefined
  return provider === undefined ? controller.snapshot() : controller.status(provider)
}

function scopedRpmStream(storage, context, next) {
  return (async function* () {
    const iterable = storage.run(context, next)
    const iterator = iterable[Symbol.asyncIterator]()
    let exhausted = false
    try {
      for (;;) {
        const result = await storage.run(context, () => iterator.next())
        if (result.done) {
          exhausted = true
          return
        }
        yield result.value
      }
    } finally {
      if (!exhausted && typeof iterator.return === 'function') {
        await storage.run(context, () => iterator.return())
      }
    }
  })()
}

function installFetchObserver(ctx) {
  const token = Symbol('dsh-custom-provider-tweak.rpm-fetch')
  ctx.effect(() => {
    runtime.fetchEntries.set(token, true)
    if (runtime.fetch === undefined) {
      const base = globalThis.fetch
      const wrapped = async function rpmScopedFetch(input, init) {
        const context = runtime.storage.getStore()
        const response = await base.call(this, input, init)
        if (context !== undefined && context.provider !== undefined) {
          try {
            context.controller.observe(context.provider, { status: response.status, headers: response.headers })
          } catch {
            // Observing rate-limit metadata must never break the model stream.
          }
        }
        return response
      }
      runtime.fetch = { base, wrapped }
      globalThis.fetch = wrapped
    }
    return () => {
      runtime.fetchEntries.delete(token)
      if (runtime.fetchEntries.size !== 0 || runtime.fetch === undefined) return
      if (globalThis.fetch === runtime.fetch.wrapped) globalThis.fetch = runtime.fetch.base
      runtime.fetch = undefined
    }
  }, 'dsh-custom-provider-tweak.rpm-fetch')
}

/**
 * Queue model streams per provider and observe their responses. Only providers
 * with an explicit manual or auto RPM entry are limited.
 */
export function installRpmBridge(ctx) {
  const controller = createRpmLimiter()
  const token = Symbol('dsh-custom-provider-tweak.rpm')
  installFetchObserver(ctx)
  ctx.effect(() => {
    runtime.controllers.set(token, controller)
    return () => { runtime.controllers.delete(token) }
  }, 'dsh-custom-provider-tweak.rpm-controller')
  ctx.on('llm/stream', (options, next) => {
    const provider = typeof options?.provider === 'string' ? options.provider : ''
    const policy = configuredRpmPolicy(ctx.get?.('settings'), provider)
    if (policy === undefined) return next()
    return (async function* () {
      await controller.acquire(provider, policy, options?.signal)
      const context = { provider, controller }
      const output = scopedRpmStream(runtime.storage, context, next)
      yield* output
    })()
  })
  return controller
}

export const __test = { SETTINGS_NAMESPACE, WINDOW_MS, headerOf }
