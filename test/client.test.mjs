import assert from 'node:assert/strict'
import test from 'node:test'

async function loadClient() {
  let definition
  globalThis.window = { __ModuleLoader__: { load(value) { definition = value } } }
  await import(`../client.js?test=${crypto.randomUUID()}`)
  assert.equal(definition.id, 'dsh-custom-provider-tweak')
  const React = {
    Fragment: Symbol('Fragment'),
    createElement(type, props, ...children) { return { type, props: { ...props, children } } },
    useEffect() {},
    useRef(value) { return { current: value } },
    useState(value) { return [typeof value === 'function' ? value() : value, () => {}] },
  }
  const plugin = definition.factory((id) => {
    if (id === 'react') return React
    if (id === 'react-dom/client') return { createRoot: () => ({ render() {}, unmount() {} }) }
    throw new Error(`unexpected dependency: ${id}`)
  })
  return plugin
}

function providerNamespace(overrides = {}) {
  return {
    ns: 'llm-pi-ai',
    revision: 7,
    value: {
      providers: {
        relay: {
          displayName: 'Relay',
          api: 'openai-completions',
          reasoning: 'high',
          compat: { supportsDeveloperRole: false, thinkingFormat: 'deepseek' },
          models: [{ id: 'alpha', name: 'Alpha', input: ['text', 'image'], reasoningEfforts: { high: 'high' } }],
        },
      },
    },
    user: {
      providers: {
        relay: {
          headers: { 'User-Agent': 'relay/1.0', 'X-Tenant': 'demo' },
          compat: { supportsDeveloperRole: false },
        },
      },
    },
    ...overrides,
  }
}

function flush() {
  return new Promise(resolve => setImmediate(resolve))
}

test('registers into the DSH 0.4 Models slots with its locale and styles', async () => {
  const plugin = await loadClient()
  assert.deepEqual(plugin.inject, ['slots', 'locale', 'connection', 'remote', 'remote:llm', 'remote:settings'])
  globalThis.document = {
    body: {
      appendChild() {},
      querySelectorAll() { return [] },
      addEventListener() {},
      removeEventListener() {},
    },
    createElement() { return { dataset: {}, textContent: '', remove() {} } },
    head: { appendChild() {} },
    querySelectorAll() { return [] },
    addEventListener() {},
    removeEventListener() {},
  }
  globalThis.MutationObserver = class {
    observe() {}
    disconnect() {}
  }

  const sessions = []
  let localeRegistration
  const settingsUpdates = []
  const remote = {
    llm: { discoverModels: async () => ({ ok: true, value: [] }) },
    settings: {
      describe: async () => ({ ok: true, value: { writable: true, namespaces: [providerNamespace()] } }),
      mutate: async () => ({ ok: true, value: {} }),
    },
    $on(event, listener) {
      settingsUpdates.push({ event, listener })
      return () => {}
    },
  }
  const ctx = {
    slots: {
      inject(name, callback) {
        sessions.push(callback())
      },
      register(options, component) {
        return { kind: 'registration', options, component }
      },
    },
    locale: {
      register(namespace, dictionaries) { localeRegistration = { namespace, dictionaries } },
      bind(namespace) { return key => `${namespace}:${key}` },
    },
    remote,
    connection: { rpc: { call: async () => ({ ok: true, value: [] }) } },
    get(name) {
      if (name === 'locale') return ctx.locale
      if (name === 'remote') return remote
      if (name === 'connection') return ctx.connection
      if (name === 'slots') return ctx.slots
      return undefined
    },
    effect(callback) {
      const dispose = callback()
      return () => { if (typeof dispose === 'function') dispose() }
    },
  }

  assert.doesNotThrow(() => plugin.apply(ctx))
  await flush()

  assert.equal(sessions.length, 2)
  assert.equal(sessions[0].options.name, 'settings.models.provider-card')
  assert.equal(sessions[0].options.key, 'llm-pi-ai')
  assert.equal(typeof sessions[0].component, 'function')
  assert.equal(sessions[1].options.name, 'settings.models.footer')
  assert.equal(sessions[1].options.id, 'dsh-custom-provider-tweak.global-headers')
  assert.equal(sessions[1].options.order, 100)
  assert.equal(localeRegistration.namespace, 'settings.modelRequest')
  assert.equal(typeof localeRegistration.dictionaries.zh.save, 'string')
  assert.equal(typeof localeRegistration.dictionaries.en.save, 'string')
  assert.equal(settingsUpdates[0].event, 'settings/document-updated')

  // Disposal is wired through ctx.effect and restores the discovery descriptor.
  const descriptor = Object.getOwnPropertyDescriptor(remote.llm, 'discoverModels')
  assert.equal(descriptor.get !== undefined, true)
})

test('reads editable provider extensions from the 0.3 settings view without copying models', async () => {
  const plugin = await loadClient()
  const { providerDraft } = plugin.__test
  const draft = providerDraft(providerNamespace(), 'relay', { displayName: 'Relay UI' })
  assert.equal(draft.id, 'relay')
  assert.equal(draft.name, 'Relay UI')
  assert.equal(draft.api, 'openai-completions')
  assert.equal(draft.defaultEffort, 'high')
  assert.equal(draft.systemRole, true)
  assert.equal(draft.thinkingFormat, 'deepseek')
  assert.equal(draft.userAgent, 'relay/1.0')
  assert.deepEqual(draft.headers.map(({ name, value }) => ({ name, value })), [{ name: 'X-Tenant', value: 'demo' }])
  assert.equal('models' in draft, false)

  const userOverrides = providerNamespace({
    user: {
      providers: {
        relay: {
          headers: { 'User-Agent': 'relay/2.0' },
          reasoning: 'low',
          compat: { thinkingFormat: 'qwen', supportsDeveloperRole: true },
        },
      },
    },
  })
  const overridden = providerDraft(userOverrides, 'relay', { displayName: 'Relay' })
  assert.equal(overridden.defaultEffort, 'low')
  assert.equal(overridden.thinkingFormat, 'qwen')
  assert.equal(overridden.systemRole, false)
  assert.equal(overridden.userAgent, 'relay/2.0')
  assert.deepEqual(overridden.headers, [])
})

test('persists only owned provider paths and leaves native model capabilities untouched', async () => {
  const plugin = await loadClient()
  const { providerDraft, extensionOps } = plugin.__test
  const draft = providerDraft(providerNamespace(), 'relay', { displayName: 'Relay' })
  assert.deepEqual(extensionOps(draft), [
    { op: 'set', path: ['providers', 'relay', 'headers'], value: { 'User-Agent': 'relay/1.0', 'X-Tenant': 'demo' } },
    { op: 'set', path: ['providers', 'relay', 'reasoning'], value: 'high' },
    { op: 'set', path: ['providers', 'relay', 'compat', 'thinkingFormat'], value: 'deepseek' },
    { op: 'set', path: ['providers', 'relay', 'compat', 'supportsDeveloperRole'], value: false },
  ])
  assert.equal(extensionOps(draft).some(op => op.path.includes('models')), false)

  assert.deepEqual(extensionOps({
    ...draft,
    userAgent: '',
    headers: [],
    defaultEffort: '',
    systemRole: false,
    thinkingFormat: '',
  }), [
    { op: 'unset', path: ['providers', 'relay', 'headers'] },
    { op: 'unset', path: ['providers', 'relay', 'reasoning'] },
    { op: 'unset', path: ['providers', 'relay', 'compat', 'thinkingFormat'] },
    { op: 'unset', path: ['providers', 'relay', 'compat', 'supportsDeveloperRole'] },
  ])

  assert.deepEqual(extensionOps({ ...draft, api: 'openai-responses', systemRole: false, thinkingFormat: '' }).at(-1), {
    op: 'unset', path: ['providers', 'relay', 'compat', 'supportsDeveloperRole'],
  })
  assert.deepEqual(extensionOps({ ...draft, api: 'anthropic-messages' }).slice(2), [])
})

test('reads per-provider retry and timeout fields from the native provider profile', async () => {
  const plugin = await loadClient()
  const { providerDraft } = plugin.__test
  const namespace = providerNamespace({
    value: {
      providers: {
        relay: {
          displayName: 'Relay',
          api: 'openai-completions',
          retryPolicy: { mode: 'normal', maxRetries: 9 },
          timeoutMs: 700000,
          streamIdleTimeoutMs: 600000,
        },
      },
    },
    user: {
      providers: {
        relay: {
          retryPolicy: { mode: 'normal', maxRetries: 12, backoff: { initialDelayMs: 1000 } },
          timeoutMs: 900000,
          streamIdleTimeoutMs: 800000,
        },
      },
    },
  })
  const draft = providerDraft(namespace, 'relay', { displayName: 'Relay' })
  assert.equal(draft.retryMode, 'normal')
  assert.equal(draft.retryMaxRetries, '12')
  assert.equal(draft.retryUserPolicy, true)
  assert.equal(draft.retryCustomized, true)
  assert.equal(draft.requestTimeoutMs, '900000')
  assert.equal(draft.streamIdleTimeoutMs, '800000')
  assert.equal(draft.retryTouched, false)
  assert.equal(draft.requestTimeoutTouched, false)
  assert.equal(draft.streamIdleTimeoutTouched, false)

  const inherited = providerDraft(providerNamespace({
    value: {
      providers: {
        relay: {
          retryPolicy: { mode: 'normal', maxRetries: 9 },
          timeoutMs: 700000,
          streamIdleTimeoutMs: 600000,
        },
      },
    },
    user: { providers: { relay: {} } },
  }), 'relay')
  assert.equal(inherited.retryMaxRetries, '9')
  assert.equal(inherited.retryUserPolicy, false)
  assert.equal(inherited.retryCustomized, false)
  assert.equal(inherited.requestTimeoutMs, '700000')
  assert.equal(inherited.streamIdleTimeoutMs, '600000')

  const always = providerDraft(providerNamespace({
    user: { providers: { relay: { retryPolicy: { mode: 'always' } } } },
  }), 'relay')
  assert.equal(always.retryMode, 'always')
  assert.equal(always.retryMaxRetries, '')
})

test('writes retry and timeout fields to the native provider paths only when edited', async () => {
  const plugin = await loadClient()
  const { providerDraft, extensionOps } = plugin.__test
  const base = providerDraft(providerNamespace(), 'relay')
  assert.equal(extensionOps(base).some(op =>
    op.path.includes('retryPolicy') || op.path.includes('timeoutMs') || op.path.includes('streamIdleTimeoutMs')), false)

  assert.deepEqual(extensionOps({
    ...base, retryTouched: true, retryMode: 'normal', retryMaxRetries: '12',
  }).at(-1), {
    op: 'set', path: ['providers', 'relay', 'retryPolicy'], value: { mode: 'normal', maxRetries: 12 },
  })

  assert.deepEqual(extensionOps({
    ...base, retryTouched: true, retryMode: 'normal', retryUserPolicy: true,
    retryCustomized: true, retryMaxRetries: '20',
  }).at(-1), {
    op: 'set', path: ['providers', 'relay', 'retryPolicy', 'maxRetries'], value: 20,
  })

  assert.deepEqual(extensionOps({
    ...base, retryTouched: true, retryMode: 'normal', retryUserPolicy: true,
    retryCustomized: false, retryMaxRetries: '',
  }).at(-1), {
    op: 'unset', path: ['providers', 'relay', 'retryPolicy'],
  })

  assert.deepEqual(extensionOps({
    ...base, retryTouched: true, retryMode: 'normal', retryUserPolicy: true,
    retryCustomized: true, retryMaxRetries: '',
  }).at(-1), {
    op: 'unset', path: ['providers', 'relay', 'retryPolicy', 'maxRetries'],
  })

  assert.equal(extensionOps({
    ...base, retryTouched: true, retryMode: 'always', retryMaxRetries: '3',
  }).some(op => op.path.includes('retryPolicy')), false)

  assert.deepEqual(extensionOps({
    ...base,
    requestTimeoutMs: '900000', requestTimeoutTouched: true,
    streamIdleTimeoutMs: '600000', streamIdleTimeoutTouched: true,
  }).slice(-2), [
    { op: 'set', path: ['providers', 'relay', 'timeoutMs'], value: 900000 },
    { op: 'set', path: ['providers', 'relay', 'streamIdleTimeoutMs'], value: 600000 },
  ])

  assert.deepEqual(extensionOps({
    ...base,
    requestTimeoutMs: '', requestTimeoutTouched: true,
    streamIdleTimeoutMs: '', streamIdleTimeoutTouched: true,
  }).slice(-2), [
    { op: 'unset', path: ['providers', 'relay', 'timeoutMs'] },
    { op: 'unset', path: ['providers', 'relay', 'streamIdleTimeoutMs'] },
  ])
})

test('validates retry counts and timeout drafts before native save', async () => {
  const plugin = await loadClient()
  const { validateRetryDraft } = plugin.__test
  assert.equal(validateRetryDraft({
    retryMode: 'normal', retryMaxRetries: '', requestTimeoutMs: '', streamIdleTimeoutMs: '',
  }), undefined)
  assert.equal(validateRetryDraft({ retryMode: 'normal', retryMaxRetries: '0', retryTouched: true }), undefined)
  assert.equal(validateRetryDraft({
    retryMode: 'normal', retryMaxRetries: '5', retryTouched: true,
    streamIdleTimeoutMs: '300000', streamIdleTimeoutTouched: true,
    requestTimeoutMs: '600000', requestTimeoutTouched: true,
  }), undefined)
  for (const retryMaxRetries of ['-1', '1.5', 'abc', '9007199254740992']) {
    assert.equal(validateRetryDraft({ retryMode: 'normal', retryMaxRetries, retryTouched: true }).key, 'retryValidation')
  }
  assert.equal(validateRetryDraft({ retryMode: 'always', retryMaxRetries: 'abc', retryTouched: true }), undefined)
  assert.equal(validateRetryDraft({
    retryMode: 'normal', streamIdleTimeoutMs: '0', streamIdleTimeoutTouched: true,
  }).key, 'timeoutValidation')
  assert.equal(validateRetryDraft({
    retryMode: 'normal', streamIdleTimeoutMs: '2147483648', streamIdleTimeoutTouched: true,
  }).key, 'timeoutValidation')
  assert.equal(validateRetryDraft({
    retryMode: 'normal', requestTimeoutMs: 'abc', requestTimeoutTouched: true,
  }).key, 'timeoutValidation')
  // An untouched inherited value is not written and must not block the native Save.
  assert.equal(validateRetryDraft({ retryMode: 'normal', requestTimeoutMs: '0' }), undefined)
})

test('validates and builds case-insensitive header dictionaries', async () => {
  const plugin = await loadClient()
  const { headerState, globalHeaderDraft, validateHeaderDraft, buildHeaders, buildGlobalHeaders, globalOps } = plugin.__test
  const state = headerState({
    'user-agent': 'lower/1.0', 'User-Agent': 'upper/1.0', 'X-Client': 'first', 'x-client': 'last',
  })
  assert.equal(state.userAgent, 'upper/1.0')
  assert.deepEqual(state.otherHeaders.map(({ name, value }) => ({ name, value })), [{ name: 'x-client', value: 'last' }])

  const draft = globalHeaderDraft({ globalHeaders: { 'User-Agent': 'global/1.0', 'X-Client': 'all' } })
  assert.deepEqual(buildGlobalHeaders(draft), { 'User-Agent': 'global/1.0', 'X-Client': 'all' })
  assert.deepEqual(globalOps(draft), [{
    op: 'set', path: ['globalHeaders'], value: { 'User-Agent': 'global/1.0', 'X-Client': 'all' },
  }])
  assert.deepEqual(globalOps({ userAgent: '', headers: [] }), [{ op: 'unset', path: ['globalHeaders'] }])

  assert.equal(validateHeaderDraft({ userAgent: '', headers: [] }), undefined)
  assert.equal(validateHeaderDraft({ userAgent: '', headers: [{ name: 'X-Test', value: 'ok' }] }), undefined)
  assert.equal(validateHeaderDraft({ userAgent: 'a\nb', headers: [] }).key, 'validationHeaderValue')
  assert.equal(validateHeaderDraft({ userAgent: '', headers: [{ name: 'Bad Header', value: 'x' }] }).key, 'validationHeaderName')
  assert.equal(validateHeaderDraft({ userAgent: '', headers: [{ name: 'X-Test', value: 'x\r\ny' }] }).key, 'validationHeaderValue')
  assert.equal(validateHeaderDraft({ userAgent: 'ua', headers: [{ name: 'user-agent', value: 'x' }] }).key, 'validationUserAgentDuplicate')
  assert.equal(validateHeaderDraft({ userAgent: '', headers: [
    { id: '1', name: 'X-Test', value: 'one' }, { id: '2', name: 'x-test', value: 'two' },
  ] }).key, 'validationHeaderDuplicate')
  assert.deepEqual(buildHeaders({ userAgent: 'ua', headers: [{ name: ' X-One ', value: '1' }] }), {
    'User-Agent': 'ua', 'X-One': '1',
  })
})

test('manager refreshes on pushed settings updates, writes with revisions, and retries conflicts', async () => {
  const plugin = await loadClient()
  const { createManager } = plugin.__test
  const first = providerNamespace()
  let next = first
  let revision = 1
  let mutationCalls = 0
  let eventListener
  const mutations = []
  const remote = {
    settings: {
      describe: async () => ({ ok: true, value: { writable: true, namespaces: [{ ...next, revision }] } }),
      mutate: async (ns, ops, expectedRevision) => {
        mutationCalls += 1
        mutations.push([ns, ops, expectedRevision])
        if (mutationCalls === 1) {
          revision = 2
          return { ok: false, error: { code: 'settings/conflict', message: 'stale revision' } }
        }
        assert.equal(expectedRevision, 2)
        next = providerNamespace({
          user: { providers: { relay: { headers: { 'X-New': 'yes' }, reasoning: 'low' } } },
        })
        revision = 3
        return { ok: true, value: {} }
      },
    },
    $on(event, listener) {
      assert.equal(event, 'settings/document-updated')
      eventListener = listener
      return () => { eventListener = undefined }
    },
  }
  const manager = createManager({ remote, connection: {} })
  const stop = manager.start()
  const initial = await manager.ensure()
  assert.equal(initial.writable, true)
  assert.equal(manager.current().namespaces[0].revision, 1)

  let buildCalls = 0
  await manager.update('llm-pi-ai', namespace => {
    buildCalls += 1
    return [{ op: 'set', path: ['providers', 'relay', 'headers'], value: { 'X-New': namespace.revision === 2 ? 'yes' : 'bad' } }]
  })
  assert.equal(mutationCalls, 2)
  assert.equal(buildCalls, 2)
  assert.equal(mutations[0][2], 1)
  assert.equal(mutations[1][2], 2)
  assert.equal(manager.current().namespaces[0].revision, 3)
  assert.equal(manager.current().namespaces[0].user.providers.relay.headers['X-New'], 'yes')

  // A later pushed invalidation refreshes the published view.
  revision = 4
  eventListener('llm-pi-ai', 4)
  await flush()
  assert.equal(manager.current().namespaces[0].revision, 4)

  stop()
  assert.equal(eventListener, undefined)
  assert.equal(manager.current(), undefined)
  assert.equal(manager.drafts.size, 0)
})

test('manager reports non-conflict failures without retrying them', async () => {
  const plugin = await loadClient()
  const { createManager } = plugin.__test
  let calls = 0
  const manager = createManager({
    remote: {
      settings: {
        describe: async () => ({ ok: true, value: { writable: true, namespaces: [providerNamespace()] } }),
        mutate: async () => {
          calls += 1
          return { ok: false, error: { code: 'settings/invalid', message: 'field refused' } }
        },
      },
    },
    connection: {},
  })
  await assert.rejects(manager.update('llm-pi-ai', () => []), /field refused/)
  assert.equal(calls, 1)
  const missing = createManager({
    remote: { settings: { describe: async () => ({ ok: true, value: { writable: true, namespaces: [] } }) } },
    connection: {},
  })
  await assert.rejects(missing.update('missing', () => []), /namespace "missing" is unavailable/)
})

test('tracks one discovery draft per provider and removes only its own registration', async () => {
  const plugin = await loadClient()
  const { createManager } = plugin.__test
  const manager = createManager({ remote: {}, connection: {} })
  const first = () => ({ 'User-Agent': 'first' })
  const second = () => ({ 'User-Agent': 'second' })
  const removeFirst = manager.registerDraft('relay', first)
  manager.registerDraft('relay', second)
  removeFirst()
  assert.equal(manager.drafts.get('relay'), second)
  manager.registerDraft('relay', first)()
  assert.equal(manager.drafts.has('relay'), false)
})

test('unsaved provider draft headers travel through the custom Remote for model discovery', async () => {
  const plugin = await loadClient()
  const { installDiscoveryBridge } = plugin.__test
  const originalCalls = []
  const original = function (...args) {
    originalCalls.push({ receiver: this, args })
    return Promise.resolve({ ok: true, value: [{ id: 'native' }] })
  }
  const remote = { llm: { caller: 'native' } }
  Object.defineProperty(remote.llm, 'discoverModels', {
    configurable: true, enumerable: true,
    get() { const receiver = this; return (...args) => original.apply(receiver, args) },
  })
  const originalDescriptor = Object.getOwnPropertyDescriptor(remote.llm, 'discoverModels')
  const drafts = new Map([['relay', () => ({ 'User-Agent': 'draft/2.0', 'X-Route': 'relay' })]])
  const rpcCalls = []
  const connection = { rpc: { call: async (...args) => {
    rpcCalls.push(args)
    return { ok: true, value: [{ id: 'draft-model' }] }
  } } }
  const stop = installDiscoveryBridge({ remote, connection, drafts })
  const signal = new AbortController().signal
  const request = { provider: 'relay', baseURL: 'https://relay.example/v1', api: 'openai-completions', apiKey: 'test-key' }
  const result = await remote.llm.discoverModels('llm-pi-ai', request, signal)
  assert.deepEqual(result, { ok: true, value: [{ id: 'draft-model' }] })
  assert.deepEqual(rpcCalls[0], ['/api', 'customProviderTweak/discoverModels', { args: { request: {
    ...request, headers: { 'User-Agent': 'draft/2.0', 'X-Route': 'relay' },
  } } }, signal])
  assert.equal(originalCalls.length, 0)

  // A provider without an active extension keeps the native implementation and receiver.
  const caller = Object.assign(Object.create(remote.llm), { caller: 'models-page' })
  assert.deepEqual(await caller.discoverModels('llm-pi-ai', { provider: 'untouched' }), {
    ok: true, value: [{ id: 'native' }],
  })
  assert.equal(originalCalls[0].receiver, caller)
  assert.equal(originalCalls[0].args.length, 2)
  assert.deepEqual(await remote.llm.discoverModels('other-adapter', { provider: 'relay' }), {
    ok: true, value: [{ id: 'native' }],
  })

  // Clearing the provider draft sends an empty local header set; the Host
  // bridge removes the saved local extras while keeping defaults and secrets.
  drafts.set('relay', () => ({}))
  await remote.llm.discoverModels('llm-pi-ai', { provider: 'relay' })
  assert.deepEqual(rpcCalls[1][2].args.request.headers, {})

  stop()
  assert.deepEqual(Object.getOwnPropertyDescriptor(remote.llm, 'discoverModels'), originalDescriptor)
})

test('discovery hides RPC failures and supports the browser route as a fallback', async () => {
  const plugin = await loadClient()
  const { installDiscoveryBridge } = plugin.__test
  const remote = { llm: { discoverModels: async () => ({ ok: true, value: [] }) } }
  const drafts = new Map([['relay', () => ({ 'User-Agent': 'draft/1.0' })]])
  let stop = installDiscoveryBridge({
    remote,
    connection: { rpc: { call: async () => { throw new Error('upstream secret detail') } } },
    drafts,
  })
  assert.deepEqual(await remote.llm.discoverModels('llm-pi-ai', { provider: 'relay' }), {
    ok: false, error: { code: 'model-discovery-failed', message: 'upstream secret detail' },
  })
  stop()

  const nativeFetch = globalThis.fetch
  const requests = []
  globalThis.fetch = async (url, init) => {
    requests.push({ url, init })
    return new Response(JSON.stringify({ models: [{ id: 'http-model' }] }), {
      status: 200, headers: { 'content-type': 'application/json' },
    })
  }
  try {
    stop = installDiscoveryBridge({ remote, connection: {}, drafts })
    const signal = new AbortController().signal
    const answer = await remote.llm.discoverModels('llm-pi-ai', { provider: 'relay', baseURL: 'https://relay.example/v1' }, signal)
    assert.deepEqual(answer, { ok: true, value: [{ id: 'http-model' }] })
    assert.equal(requests[0].url, '/dsh-custom-provider-tweak/discover-models')
    assert.equal(requests[0].init.method, 'POST')
    assert.equal(requests[0].init.signal, signal)
    assert.deepEqual(JSON.parse(requests[0].init.body), {
      provider: 'relay', baseURL: 'https://relay.example/v1', headers: { 'User-Agent': 'draft/1.0' },
    })
  } finally {
    stop()
    globalThis.fetch = nativeFetch
  }
})

test('creation draft headers reach the custom Remote when native discovery omits the provider id', async () => {
  const plugin = await loadClient()
  const { installDiscoveryBridge, NEW_DRAFT_KEY } = plugin.__test
  const remote = { llm: { discoverModels: async () => ({ ok: true, value: [] }) } }
  const drafts = new Map([[NEW_DRAFT_KEY, () => ({ 'User-Agent': 'brand-new/1.0', 'X-New': 'yes' })]])
  const rpcCalls = []
  const stop = installDiscoveryBridge({
    remote,
    connection: { rpc: { call: async (...args) => { rpcCalls.push(args); return { ok: true, value: [{ id: 'draft' }] } } } },
    drafts,
  })
  try {
    const answer = await remote.llm.discoverModels('llm-pi-ai', {
      baseURL: 'https://new.example/v1', api: 'openai-completions', apiKey: 'test-key',
    })
    assert.deepEqual(answer, { ok: true, value: [{ id: 'draft' }] })
    assert.deepEqual(rpcCalls[0][2].args.request, {
      provider: '', baseURL: 'https://new.example/v1', api: 'openai-completions', apiKey: 'test-key',
      headers: { 'User-Agent': 'brand-new/1.0', 'X-New': 'yes' },
    })
  } finally {
    stop()
  }
})

test('native provider writes flush the extension draft and restore the mutate descriptor', async () => {
  const plugin = await loadClient()
  const { createManager, providerDraft, extensionOps } = plugin.__test
  const calls = []
  const remote = {
    settings: {
      describe: async () => ({ ok: true, value: { writable: true, namespaces: [providerNamespace()] } }),
      mutate: async (ns, ops, revision) => { calls.push([ns, ops, revision]); return { ok: true, value: {} } },
    },
    $on() { return () => {} },
  }
  const originalDescriptor = Object.getOwnPropertyDescriptor(remote.settings, 'mutate')
  const manager = createManager({ remote, connection: {} })
  const stop = manager.start()
  try {
    await manager.ensure()
    const draft = {
      ...providerDraft(providerNamespace(), 'relay'),
      userAgent: 'draft/2.0',
      headers: [{ id: '1', name: 'X-Draft', value: 'yes' }],
      defaultEffort: 'low',
      thinkingFormat: 'qwen',
      systemRole: true,
    }
    const pending = manager.armNativeSave({
      editorRoot: { isConnected: true }, providerId: 'relay', draft, kind: 'edit', submitButton: {},
    })
    const nativeOps = [{ op: 'set', path: ['providers', 'relay', 'displayName'], value: 'Renamed' }]
    const response = await remote.settings.mutate('llm-pi-ai', nativeOps, 7)
    assert.deepEqual(response, { ok: true, value: {} })
    assert.equal(calls.length, 2)
    assert.deepEqual(calls[0][1], nativeOps)
    assert.deepEqual(calls[1][1], extensionOps({ ...draft, id: 'relay' }))
    assert.equal(calls[1][2], 7)
    assert.equal(pending.handled, true)
    assert.equal(manager.pendingEntries().length, 0)
  } finally {
    stop()
  }
  assert.deepEqual(Object.getOwnPropertyDescriptor(remote.settings, 'mutate'), originalDescriptor)
})

test('model enrichment sends the saved model list so an intentional reasoning switch-off is distinguishable', async () => {
  const plugin = await loadClient()
  const { createManager } = plugin.__test
  const rpcCalls = []
  const remote = {
    settings: { describe: async () => ({ ok: true, value: { writable: true, namespaces: [providerNamespace()] } }) },
    $on() { return () => {} },
  }
  const connection = { rpc: { call: async (...args) => {
    rpcCalls.push(args)
    return { ok: true, value: { models: [{ id: 'deepseek-v4.1-flash', reasoningEfforts: { low: 'low' } }], filled: [{ id: 'deepseek-v4.1-flash', fields: ['reasoningEfforts'] }] } }
  } } }
  const manager = createManager({ remote, connection })
  const stop = manager.start()
  try {
    await manager.ensure()
    const models = [{ id: 'deepseek-v4.1-flash', reasoningEfforts: false }]
    const result = await manager.enrichProviderOps([{ op: 'set', path: ['providers', 'relay', 'models'], value: models }])
    assert.equal(rpcCalls.length, 1)
    assert.equal(rpcCalls[0][1], 'customProviderTweak/enrichModels')
    assert.equal(rpcCalls[0][2].args.providerId, 'relay')
    assert.deepEqual(rpcCalls[0][2].args.models, models)
    assert.deepEqual(rpcCalls[0][2].args.previousModels, [{ id: 'alpha', name: 'Alpha', input: ['text', 'image'], reasoningEfforts: { high: 'high' } }])
    assert.deepEqual(result.ops[0].value, [{ id: 'deepseek-v4.1-flash', reasoningEfforts: { low: 'low' } }])
    assert.equal(result.filled.length, 1)
  } finally {
    stop()
  }
})

test('live reasoning autofill merges only reasoningEfforts and does not fight a later switch-off', async () => {
  const plugin = await loadClient()
  const { applyReasoningAutofill } = plugin.__test
  const filled = new Set()
  const models = [
    { id: 'deepseek-v4.1-flash' },
    { id: 'other-model', name: 'Keep my name' },
  ]
  const result = applyReasoningAutofill(models, [
    {
      id: 'deepseek-v4.1-flash', name: 'Catalog name',
      reasoningEfforts: { off: null, low: 'low', high: 'high', max: 'max' },
    },
    { id: 'other-model', reasoningEfforts: { high: 'high' } },
  ], filled)
  assert.equal(result.changed, true)
  assert.deepEqual(result.models[0], {
    id: 'deepseek-v4.1-flash',
    reasoningEfforts: { off: null, low: 'low', high: 'high', max: 'max' },
  })
  assert.deepEqual(result.models[1], {
    id: 'other-model', name: 'Keep my name', reasoningEfforts: { high: 'high' },
  })
  assert.deepEqual([...filled], ['deepseek-v4.1-flash', 'other-model'])

  const afterSwitchOff = applyReasoningAutofill(result.models, [
    { id: 'deepseek-v4.1-flash', reasoningEfforts: { off: null, low: 'low', high: 'high', max: 'max' } },
    { id: 'other-model', reasoningEfforts: false },
  ], filled)
  assert.equal(afterSwitchOff.changed, false)
})

test('finds the native model editor through the row React fiber', async () => {
  const plugin = await loadClient()
  const { findNativeModelEditor } = plugin.__test
  const models = [{ id: 'deepseek-v4.1-flash' }]
  const onChange = () => {}
  const row = {}
  row.__reactFiber$test = {
    memoizedProps: { model: models[0] },
    return: { memoizedProps: { models, onChange }, return: null },
  }
  const root = { querySelector: selector => selector === '[data-row-key]' ? row : null }
  const found = findNativeModelEditor(root)
  assert.equal(found.models, models)
  assert.equal(found.onChange, onChange)
  assert.equal(found.disabled, false)
})

test('reads the current React tree after the native model list re-renders', async () => {
  const plugin = await loadClient()
  const { findNativeModelEditor } = plugin.__test
  const oldModels = [{ id: 'deepseek-v4.1-flash' }]
  const newModels = [{ id: 'deepseek-v4.1-flash', reasoningEfforts: { off: null, low: 'low', high: 'high', max: 'max' } }]
  const onChange = () => {}
  const rootFiber = { memoizedProps: {}, return: null }
  rootFiber.stateNode = { current: rootFiber }
  const currentList = { memoizedProps: { models: newModels, onChange }, return: rootFiber }
  const currentHost = { memoizedProps: {}, return: currentList }
  currentHost.alternate = undefined
  const oldRoot = { memoizedProps: {}, return: null }
  oldRoot.stateNode = { current: rootFiber }
  const oldList = { memoizedProps: { models: oldModels, onChange }, return: oldRoot, alternate: currentList }
  const oldHost = { memoizedProps: {}, return: oldList, alternate: currentHost }
  const row = {}
  row.__reactFiber$test = oldHost
  const root = { querySelector: selector => selector === '[data-row-key]' ? row : null }
  const found = findNativeModelEditor(root)
  assert.deepEqual(found.models, newModels)
  assert.equal(found.onChange, onChange)
})

test('finds the native retry editor so same-session retry changes are respected', async () => {
  const plugin = await loadClient()
  const { findNativeRetryEditor } = plugin.__test
  const policy = { mode: 'normal', maxRetries: 12 }
  const defaults = { mode: 'normal', branch: () => undefined }
  const onChange = () => {}
  const node = {}
  node.__reactFiber$test = {
    memoizedProps: { model: {} },
    return: { memoizedProps: { policy, defaults, onChange }, return: null },
  }
  const root = { querySelectorAll: selector => selector === '[role="group"]' ? [node] : [] }
  const found = findNativeRetryEditor(root)
  assert.equal(found.policy, policy)
  assert.equal(found.defaults, defaults)
  assert.equal(found.onChange, onChange)
})

test('manager live enrichment calls the custom remote with the saved model list', async () => {
  const plugin = await loadClient()
  const { createManager } = plugin.__test
  const rpcCalls = []
  const remote = {
    settings: { describe: async () => ({ ok: true, value: { writable: true, namespaces: [providerNamespace()] } }) },
    $on() { return () => {} },
  }
  const connection = { rpc: { call: async (...args) => {
    rpcCalls.push(args)
    return { ok: true, value: { models: [{ id: 'deepseek-v4.1-flash', reasoningEfforts: { high: 'high' } }], filled: [] } }
  } } }
  const manager = createManager({ remote, connection })
  const stop = manager.start()
  try {
    await manager.ensure()
    const models = [{ id: 'deepseek-v4.1-flash' }]
    const previous = [{ id: 'deepseek-v4.1-flash', reasoningEfforts: false }]
    const result = await manager.enrichModels('relay', models, previous)
    assert.equal(rpcCalls.length, 1)
    assert.equal(rpcCalls[0][1], 'customProviderTweak/enrichModels')
    assert.deepEqual(rpcCalls[0][2].args, { providerId: 'relay', models, previousModels: previous })
    assert.deepEqual(result.models[0].reasoningEfforts, { high: 'high' })
  } finally {
    stop()
  }
})

test('extension-only edit saves after native Save closes the editor; failed creation does not', async () => {
  const plugin = await loadClient()
  const { createManager, providerDraft } = plugin.__test
  const calls = []
  const remote = {
    settings: {
      describe: async () => ({ ok: true, value: { writable: true, namespaces: [providerNamespace()] } }),
      mutate: async (ns, ops, revision) => { calls.push([ns, ops, revision]); return { ok: true, value: {} } },
    },
    $on() { return () => {} },
  }
  const manager = createManager({ remote, connection: {} })
  const stop = manager.start()
  try {
    await manager.ensure()
    const draft = {
      ...providerDraft(providerNamespace(), 'relay'),
      userAgent: 'extension-only/1.0', headers: [],
    }
    const editorRoot = {}
    manager.armNativeSave({ editorRoot, providerId: 'relay', draft, kind: 'edit', submitButton: {} })
    manager.completeNativeSave(editorRoot)
    await new Promise(resolve => setTimeout(resolve, 0))
    assert.equal(calls.length, 1)
    assert.deepEqual(calls[0][1], [
      { op: 'set', path: ['providers', 'relay', 'headers'], value: { 'User-Agent': 'extension-only/1.0' } },
      { op: 'set', path: ['providers', 'relay', 'reasoning'], value: 'high' },
      { op: 'set', path: ['providers', 'relay', 'compat', 'thinkingFormat'], value: 'deepseek' },
      { op: 'set', path: ['providers', 'relay', 'compat', 'supportsDeveloperRole'], value: false },
    ])

    const createRoot = {}
    manager.armNativeSave({
      editorRoot: createRoot, providerId: 'brand-new', draft: { ...draft, headers: [] }, kind: 'create', submitButton: {},
    })
    manager.completeNativeSave(createRoot)
    await new Promise(resolve => setTimeout(resolve, 0))
    assert.equal(calls.length, 1, 'a create that never wrote the provider must not get extension-only fields')
  } finally {
    stop()
  }
})

test('recognises the native protocol select and renders only an invisible provider anchor', async () => {
  const plugin = await loadClient()
  const { readNativeApi, findNativeProtocolSelect, ProviderExtension } = plugin.__test
  const protocol = {
    value: 'openai-responses',
    options: ['openai-completions', 'openai-responses', 'anthropic-messages', 'google-generative-ai'].map(value => ({ value })),
  }
  const unrelated = { value: 'gpt-4', options: [{ value: 'gpt-4' }] }
  const root = { querySelectorAll: () => [unrelated, protocol] }
  assert.equal(findNativeProtocolSelect(root), protocol)
  assert.equal(readNativeApi(root), 'openai-responses')
  const anchor = ProviderExtension({ provider: { provider: 'relay', declared: true } })
  assert.equal(anchor.type, 'span')
  assert.equal(anchor.props.hidden, true)
  assert.equal(anchor.props['data-dsh-mrs-anchor'], 'relay')
  assert.equal(anchor.props['data-dsh-mrs-declared'], 'true')
})

test('per-provider RPM drafts validate and serialize into the tweak settings namespace', async () => {
  const plugin = await loadClient()
  const { validateRpmDraft, rpmOps, rpmDraft, rpmStatusLine } = plugin.__test
  assert.equal(validateRpmDraft({ rpmMode: 'default' }), undefined)
  assert.equal(validateRpmDraft({ rpmMode: 'auto' }), undefined)
  assert.equal(validateRpmDraft({ rpmMode: 'manual', rpmValue: '30' }), undefined)
  for (const rpmValue of ['', '0', '-1', '1.5', 'abc', '100001', ' 30x']) {
    assert.equal(validateRpmDraft({ rpmMode: 'manual', rpmValue }).key, 'rpmValidation')
  }
  assert.deepEqual(rpmOps('relay', { rpmMode: 'manual', rpmValue: '30' }), [
    { op: 'set', path: ['providerRpm', 'relay'], value: { mode: 'manual', rpm: 30 } },
  ])
  assert.deepEqual(rpmOps('relay', { rpmMode: 'auto', rpmValue: '' }), [
    { op: 'set', path: ['providerRpm', 'relay'], value: { mode: 'auto' } },
  ])
  assert.deepEqual(rpmOps('relay', { rpmMode: 'default', rpmValue: '' }), [
    { op: 'unset', path: ['providerRpm', 'relay'] },
  ])
  const view = { namespaces: [{ ns: 'dsh-custom-provider-tweak', value: { providerRpm: { relay: { mode: 'manual', rpm: 30 } } } }] }
  assert.deepEqual(rpmDraft(view, 'relay'), { rpmMode: 'manual', rpmValue: '30' })
  assert.deepEqual(rpmDraft(view, 'missing'), { rpmMode: 'default', rpmValue: '' })
  const t = key => key
  assert.match(rpmStatusLine({ mode: 'auto', learnedLimit: 2, source: '429', recentRequests: 0 }, t), /rpmStatusLearned/)
  assert.match(rpmStatusLine({ mode: 'auto', learnedLimit: 2, source: '429', cooldownRemainingMs: 9000, count429: 1 }, t), /rpmStatusCooldown/)
  assert.match(rpmStatusLine({ mode: 'auto', count429: 0 }, t), /rpmStatusUnknown/)
})
