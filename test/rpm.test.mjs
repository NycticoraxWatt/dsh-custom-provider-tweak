import assert from 'node:assert/strict'
import test from 'node:test'
import {
  configuredRpmPolicy,
  createRpmLimiter,
  installRpmBridge,
  parseRetryAfter,
  parseRpmLimitHeaders,
  rpmStatus,
} from '../rpm.js'

function settingsWith(providerRpm) {
  return { describe(options) {
    assert.deepEqual(options, { redactSecrets: true })
    return [{ ns: 'dsh-custom-provider-tweak', value: { providerRpm } }]
  } }
}

test('reads per-provider manual and auto RPM policy, and treats absent entries as unlimited', () => {
  const settings = settingsWith({
    manual: { mode: 'manual', rpm: 20 },
    auto: { mode: 'auto' },
    bad: { mode: 'manual', rpm: 0 },
  })
  assert.deepEqual(configuredRpmPolicy(settings, 'manual'), { mode: 'manual', rpm: 20 })
  assert.deepEqual(configuredRpmPolicy(settings, 'auto'), { mode: 'auto' })
  assert.equal(configuredRpmPolicy(settings, 'bad'), undefined)
  assert.equal(configuredRpmPolicy(settings, 'missing'), undefined)
  assert.equal(configuredRpmPolicy(undefined, 'manual'), undefined)
})

test('manual RPM uses a rolling one-minute window and queues excess requests', async () => {
  let clock = 0
  const waits = []
  const limiter = createRpmLimiter({
    now: () => clock,
    sleep: async (ms) => { waits.push(ms); clock += ms },
  })
  const policy = { mode: 'manual', rpm: 2 }
  await limiter.acquire('relay', policy)
  await limiter.acquire('relay', policy)
  await limiter.acquire('relay', policy)
  assert.deepEqual(waits, [60_000])
  assert.equal(clock, 60_000)
  await limiter.acquire('relay', policy)
  assert.deepEqual(waits, [60_000])
  assert.equal(limiter.status('relay').limit, 2)
  assert.equal(limiter.status('relay').mode, 'manual')
  await limiter.acquire('other', policy)
  assert.deepEqual(limiter.status('other'), {
    mode: 'manual', limit: 2, source: 'manual', headerLimit: undefined, learnedLimit: undefined,
    cooldownRemainingMs: 0, last429At: undefined, lastStatus: undefined, count429: 0, recentRequests: 1,
  })
})

test('auto mode learns from Retry-After and observed 2xx responses while cooling down', async () => {
  let clock = 0
  const waits = []
  const limiter = createRpmLimiter({
    now: () => clock,
    sleep: async (ms) => { waits.push(ms); clock += ms },
  })
  await limiter.acquire('relay', { mode: 'auto' })
  limiter.observe('relay', { status: 429, headers: new Headers({ 'retry-after': '9' }) })
  let status = limiter.status('relay')
  assert.equal(status.cooldownRemainingMs, 9000)
  assert.equal(status.learnedLimit, 1)
  assert.equal(status.source, '429')
  // The two in-flight requests from the burst eventually succeed; they may
  // raise the conservative learned cap, but not beyond observed acceptance.
  limiter.observe('relay', { status: 200, headers: new Headers() })
  limiter.observe('relay', { status: 200, headers: new Headers() })
  assert.equal(limiter.status('relay').learnedLimit, 2)
  await limiter.acquire('relay', { mode: 'auto' })
  assert.deepEqual(waits, [9000])
  assert.equal(clock, 9000)
  // After the cooldown the cap is stable rather than growing on every success.
  limiter.observe('relay', { status: 200, headers: new Headers() })
  assert.equal(limiter.status('relay').learnedLimit, 2)
})

test('auto mode adopts standard request-limit response headers', () => {
  let clock = 0
  const limiter = createRpmLimiter({ now: () => clock, sleep: async (ms) => { clock += ms } })
  limiter.observe('relay', { status: 429, headers: new Headers({ 'retry-after': '3' }) })
  // observe before acquire has no active policy and is intentionally ignored.
  assert.equal(limiter.status('relay'), undefined)
  return (async () => {
    await limiter.acquire('relay', { mode: 'auto' })
    limiter.observe('relay', { status: 200, headers: { 'x-ratelimit-limit-requests': '45' } })
    const status = limiter.status('relay')
    assert.equal(status.headerLimit, 45)
    assert.equal(status.limit, 45)
    assert.equal(status.source, 'headers')
  })()
})

test('parses Retry-After seconds and HTTP dates, and request-specific limit headers', () => {
  assert.equal(parseRetryAfter(new Headers({ 'retry-after': '9' }), 0), 9000)
  assert.equal(parseRetryAfter({ 'Retry-After': '1.5' }, 0), 1500)
  const now = Date.parse('2026-01-01T00:00:00Z')
  assert.equal(parseRetryAfter(new Headers({ 'retry-after': 'Thu, 01 Jan 2026 00:00:05 GMT' }), now), 5000)
  assert.equal(parseRpmLimitHeaders(new Headers({ 'x-ratelimit-limit-requests': '60' })), 60)
  assert.equal(parseRpmLimitHeaders(new Headers({ 'anthropic-ratelimit-requests-limit': '50' })), 50)
  assert.equal(parseRpmLimitHeaders(new Headers({ 'x-ratelimit-limit-tokens': '9999' })), undefined)
})

test('a pending RPM wait rejects on abort without consuming a slot', async () => {
  let clock = 0
  const limiter = createRpmLimiter({
    now: () => clock,
    sleep: (ms, signal) => new Promise((resolve, reject) => {
      if (signal?.aborted) { reject(signal.reason); return }
      const timer = setTimeout(() => { clock += ms; resolve() }, 20)
      signal?.addEventListener('abort', () => { clearTimeout(timer); reject(signal.reason) }, { once: true })
    }),
  })
  const policy = { mode: 'manual', rpm: 1 }
  await limiter.acquire('relay', policy)
  const controller = new AbortController()
  const pending = limiter.acquire('relay', policy, controller.signal)
  await new Promise(resolve => setTimeout(resolve, 5))
  controller.abort(new Error('stop'))
  await assert.rejects(pending, /stop/)
  assert.equal(clock, 0)
})

test('the Host bridge queues the next stream after a 429 and observes response headers through fetch', async () => {
  const originalFetch = globalThis.fetch
  const calls = []
  globalThis.fetch = async () => {
    calls.push(Date.now())
    if (calls.length === 1) {
      return new Response('rate limited', { status: 429, headers: { 'retry-after': '0.08' } })
    }
    return new Response('ok', { status: 200 })
  }
  const settings = settingsWith({ relay: { mode: 'auto' } })
  const cleanups = []
  let listener
  const ctx = {
    get: service => service === 'settings' ? settings : undefined,
    effect(callback) { const dispose = callback(); if (typeof dispose === 'function') cleanups.push(dispose) },
    on(event, callback) { if (event === 'llm/stream') listener = callback },
  }
  try {
    installRpmBridge(ctx)
    assert.equal(typeof listener, 'function')
    const run = () => listener({ provider: 'relay' }, () => (async function* () {
      const response = await fetch('https://example.test/v1/chat/completions')
      yield response.status
    })())
    const first = run()
    assert.deepEqual(await first.next(), { value: 429, done: false })
    await first.return()
    assert.equal(rpmStatus('relay').count429, 1)
    assert.ok(rpmStatus('relay').cooldownRemainingMs > 0)
    const second = run()
    const result = await second.next()
    assert.deepEqual(result, { value: 200, done: false })
    await second.return()
    assert.equal(calls.length, 2)
    assert.ok(calls[1] - calls[0] >= 60, `expected cooldown wait, got ${calls[1] - calls[0]}ms`)
    assert.equal(rpmStatus('relay').count429, 1)
  } finally {
    for (const dispose of cleanups.reverse()) dispose()
    globalThis.fetch = originalFetch
  }
})
