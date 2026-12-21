window.__ModuleLoader__.load({
  id: 'dsh-custom-provider-settings',
  factory: (require) => {
    const module = { exports: {} }
    const exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })

    const React = require('react')
    const { createElement: h, useEffect, useRef, useState } = React

    const SETTINGS_NAMESPACE = 'dsh-custom-provider-settings'
    const PI_AI_NAMESPACE = 'llm-pi-ai'
    const LOCALE_NAMESPACE = 'settings.modelRequest'
    const DISCOVERY_PATH = '/dsh-custom-provider-settings/discover-models'
    const PROVIDER_KEY = 'llm-pi-ai'
    const FOOTER_ID = 'dsh-custom-provider-settings.global-headers'

    const LEVELS = ['off', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max']
    const THINKING_FORMATS = [
      'openai', 'deepseek', 'openrouter', 'together', 'baseten', 'zai', 'qwen',
      'chat-template', 'qwen-chat-template', 'string-thinking', 'ant-ling',
    ]
    const DEVELOPER_ROLE_APIS = new Set([
      'openai-completions',
      'openai-responses',
      'azure-openai-responses',
      'openai-codex-responses',
    ])
    const USER_AGENT_PRESETS = [
      'claude-cli/2.1.161 (external, cli)',
      'claude-cli/2.1.161',
      'claude-code/1.0.0',
      'claude-code/0.1.0',
      'Kilo-Code/1.0',
    ]
    const HTTP_TOKEN = /^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/

    const zh = {
      userAgent: 'User-Agent',
      userAgentPreset: '预设',
      harnessDefault: '使用 Harness 默认值',
      otherHeaders: '其他请求头',
      headerName: '名称',
      headerValue: '值',
      addHeader: '添加请求头',
      removeHeader: '删除请求头',
      providerSection: '请求头与兼容设置',
      providerSectionDesc: '请求头、默认思考等级与 OpenAI 协议兼容项；修改后请单独保存。模型的输入模态和思考等级请在原生模型控件中编辑。',
      globalHeaders: '全局模型请求头',
      globalHeadersDesc: '应用于所有模型 API 请求；自定义提供方的同名局部请求头优先。不填写时使用 Harness 默认值。',
      defaultEffort: '默认思考等级',
      unspecified: '不指定（沿用模型或接口默认）',
      thinkingFormat: '思考参数格式',
      autoDetect: '自动检测',
      systemRole: '使用 system 角色发送系统提示词',
      systemRoleDesc: '通过 DSH 原生兼容配置，支持不接受 developer 角色的第三方接口。',
      save: '保存',
      saving: '保存中...',
      saved: '已保存',
      saveFailed: '保存失败',
      validationHeaderName: '请求头名称不合法。',
      validationHeaderValue: '请求头值不能包含换行。',
      validationHeaderDuplicate: '请求头名称不能重复。',
      validationUserAgentDuplicate: '其他请求头中不能再次填写 User-Agent。',
    }

    const en = {
      userAgent: 'User-Agent',
      userAgentPreset: 'Presets',
      harnessDefault: 'Use Harness default',
      otherHeaders: 'Other headers',
      headerName: 'Name',
      headerValue: 'Value',
      addHeader: 'Add header',
      removeHeader: 'Remove header',
      providerSection: 'Request headers & compatibility',
      providerSectionDesc: 'Request headers, default reasoning level, and OpenAI protocol compatibility. Save these separately. Edit model modalities and reasoning levels with the native model controls.',
      globalHeaders: 'Global model request headers',
      globalHeadersDesc: 'Applied to every model API request; matching custom-provider headers take precedence. Leave empty to use Harness defaults.',
      defaultEffort: 'Default reasoning level',
      unspecified: 'Unspecified (use the model or endpoint default)',
      thinkingFormat: 'Reasoning wire format',
      autoDetect: 'Auto-detect',
      systemRole: 'Send system prompts with the system role',
      systemRoleDesc: 'Uses the native DSH compatibility setting for endpoints that reject the developer role.',
      save: 'Save',
      saving: 'Saving...',
      saved: 'Saved',
      saveFailed: 'Save failed',
      validationHeaderName: 'Header name is invalid.',
      validationHeaderValue: 'Header values cannot contain line breaks.',
      validationHeaderDuplicate: 'Header names must be unique.',
      validationUserAgentDuplicate: 'Do not add User-Agent again under other headers.',
    }

    function objectOf(value) {
      return value !== null && typeof value === 'object' && !Array.isArray(value) ? value : {}
    }

    function messageOf(error) {
      return error instanceof Error ? error.message : String(error)
    }

    function findNamespace(view, ns) {
      const namespaces = Array.isArray(view?.namespaces) ? view.namespaces : []
      return namespaces.find(entry => entry?.ns === ns)
    }

    function newHeaderId() {
      if (typeof globalThis.crypto?.randomUUID === 'function') return globalThis.crypto.randomUUID()
      return `header-${Date.now()}-${Math.random().toString(36).slice(2)}`
    }

    function headerState(raw) {
      const headers = objectOf(raw)
      let userAgent = ''
      const otherHeaders = new Map()
      for (const [name, value] of Object.entries(headers)) {
        if (typeof value !== 'string') continue
        const normalized = name.toLowerCase()
        if (normalized === 'user-agent') {
          userAgent = value
          continue
        }
        const previous = otherHeaders.get(normalized)
        otherHeaders.set(normalized, {
          id: previous?.id ?? `stored-header-${otherHeaders.size}`,
          name,
          value,
        })
      }
      return { userAgent, otherHeaders: [...otherHeaders.values()] }
    }

    function globalHeaderDraft(raw) {
      const { userAgent, otherHeaders } = headerState(objectOf(raw).globalHeaders)
      return { userAgent, headers: otherHeaders }
    }

    function validateHeaderDraft(value) {
      if (typeof value?.userAgent !== 'string' || /\r|\n/.test(value.userAgent)) {
        return { key: 'validationHeaderValue' }
      }
      if (!Array.isArray(value.headers)) return { key: 'validationHeaderName' }
      const seen = new Set()
      for (const header of value.headers) {
        const name = String(header?.name ?? '').trim()
        if (!HTTP_TOKEN.test(name)) return { key: 'validationHeaderName', header: name }
        if (typeof header.value !== 'string' || /\r|\n/.test(header.value)) {
          return { key: 'validationHeaderValue', header: name }
        }
        const normalized = name.toLowerCase()
        if (normalized === 'user-agent') return { key: 'validationUserAgentDuplicate', header: name }
        if (seen.has(normalized)) return { key: 'validationHeaderDuplicate', header: name }
        seen.add(normalized)
      }
      return undefined
    }

    function validationDetail(validation, t) {
      if (validation === undefined) return ''
      return `${validation.header ?? ''}${validation.header ? ': ' : ''}${t(validation.key)}`
    }

    function buildHeaders(provider) {
      const entries = []
      if (typeof provider.userAgent === 'string' && provider.userAgent.length > 0) {
        entries.push(['User-Agent', provider.userAgent])
      }
      for (const header of Array.isArray(provider.headers) ? provider.headers : []) {
        entries.push([String(header.name ?? '').trim(), header.value])
      }
      return Object.fromEntries(entries)
    }

    function buildGlobalHeaders(draft) {
      return buildHeaders({ userAgent: draft.userAgent, headers: draft.headers })
    }

    /**
     * Build the editable extension fields of one saved pi-ai provider from the
     * 0.3 settings document. Native model fields stay native: this plugin never
     * copies or rewrites the model list.
     */
    function providerDraft(namespace, id, info) {
      const effective = objectOf(objectOf(objectOf(namespace?.value).providers)[id])
      const user = objectOf(objectOf(objectOf(namespace?.user).providers)[id])
      const userCompat = objectOf(user.compat)
      const effectiveCompat = objectOf(effective.compat)
      const supportsDeveloperRole = typeof userCompat.supportsDeveloperRole === 'boolean'
        ? userCompat.supportsDeveloperRole
        : effectiveCompat.supportsDeveloperRole
      const { userAgent, otherHeaders } = headerState(user.headers)
      return {
        id,
        name: typeof info?.displayName === 'string' && info.displayName.length > 0
          ? info.displayName
          : typeof effective.displayName === 'string' && effective.displayName.length > 0
            ? effective.displayName : id,
        api: typeof effective.api === 'string' ? effective.api : '',
        defaultEffort: typeof user.reasoning === 'string'
          ? user.reasoning
          : typeof effective.reasoning === 'string' ? effective.reasoning : '',
        thinkingFormat: typeof userCompat.thinkingFormat === 'string'
          ? userCompat.thinkingFormat
          : typeof effectiveCompat.thinkingFormat === 'string' ? effectiveCompat.thinkingFormat : '',
        systemRole: supportsDeveloperRole === false,
        userAgent,
        headers: otherHeaders,
      }
    }

    /**
     * Minimal path operations for the fields this plugin owns. Everything else
     * in the provider profile, including models and their capabilities, stays
     * untouched.
     */
    function extensionOps(provider) {
      const root = ['providers', provider.id]
      const headers = buildHeaders(provider)
      const ops = [Object.keys(headers).length === 0
        ? { op: 'unset', path: [...root, 'headers'] }
        : { op: 'set', path: [...root, 'headers'], value: headers }]
      ops.push(provider.defaultEffort
        ? { op: 'set', path: [...root, 'reasoning'], value: provider.defaultEffort }
        : { op: 'unset', path: [...root, 'reasoning'] })
      if (provider.api === 'openai-completions') {
        ops.push(provider.thinkingFormat
          ? { op: 'set', path: [...root, 'compat', 'thinkingFormat'], value: provider.thinkingFormat }
          : { op: 'unset', path: [...root, 'compat', 'thinkingFormat'] })
      }
      if (DEVELOPER_ROLE_APIS.has(provider.api)) {
        ops.push(provider.systemRole === true
          ? { op: 'set', path: [...root, 'compat', 'supportsDeveloperRole'], value: false }
          : { op: 'unset', path: [...root, 'compat', 'supportsDeveloperRole'] })
      }
      return ops
    }

    function globalOps(draft) {
      const headers = buildGlobalHeaders(draft)
      return [Object.keys(headers).length === 0
        ? { op: 'unset', path: ['globalHeaders'] }
        : { op: 'set', path: ['globalHeaders'], value: headers }]
    }

    function UserAgentField({ value, t, disabled, onValueChange }) {
      const [preset, setPreset] = useState('')
      const choosePreset = event => {
        const next = event.target.value
        setPreset('')
        if (next !== '') onValueChange(next)
      }
      return h('label', { className: 'dsh-mrs-field' },
        h('span', null, t('userAgent')),
        h('div', { className: 'dsh-mrs-user-agent-controls' },
          h('input', {
            type: 'text', value, placeholder: t('harnessDefault'),
            disabled, onChange: event => onValueChange(event.target.value),
          }),
          h('select', {
            value: preset, disabled,
            'aria-label': t('userAgentPreset'),
            onChange: choosePreset,
          },
          h('option', { value: '' }, t('userAgentPreset')),
          USER_AGENT_PRESETS.map(item => h('option', { value: item, key: item }, item))),
        ),
      )
    }

    /** Controlled editor for the User-Agent + arbitrary header pair. */
    function HeaderFields({ value, t, disabled, onChange }) {
      const updateHeaders = headers => onChange({ ...value, headers })
      return h(React.Fragment, null,
        h(UserAgentField, {
          value: value.userAgent,
          t,
          disabled,
          onValueChange: userAgent => onChange({ ...value, userAgent }),
        }),
        h('div', { className: 'dsh-mrs-subhead' },
          h('span', null, t('otherHeaders')),
          h('button', {
            type: 'button', className: 'dsh-mrs-button', disabled,
            onClick: () => updateHeaders([
              ...value.headers,
              { id: newHeaderId(), name: '', value: '' },
            ]),
          }, `+ ${t('addHeader')}`)),
        value.headers.length === 0 ? null : h('div', { className: 'dsh-mrs-header-list' },
          value.headers.map(header => h('div', { className: 'dsh-mrs-header-row', key: header.id },
            h('input', {
              type: 'text', value: header.name, placeholder: t('headerName'),
              'aria-label': t('headerName'), disabled,
              onChange: event => updateHeaders(value.headers.map(item => item.id === header.id
                ? { ...item, name: event.target.value } : item)),
            }),
            h('input', {
              type: 'text', value: header.value, placeholder: t('headerValue'),
              'aria-label': t('headerValue'), disabled,
              onChange: event => updateHeaders(value.headers.map(item => item.id === header.id
                ? { ...item, value: event.target.value } : item)),
            }),
            h('button', {
              type: 'button', className: 'dsh-mrs-icon-button',
              'aria-label': t('removeHeader'), title: t('removeHeader'), disabled,
              onClick: () => updateHeaders(value.headers.filter(item => item.id !== header.id)),
            }, '\u00d7')))),
      )
    }

    function useManagerView(manager) {
      const [view, setView] = useState(() => manager.current())
      useEffect(() => {
        let active = true
        const unsubscribe = manager.subscribe(next => { if (active) setView(next) })
        const initial = manager.current()
        if (initial !== undefined) setView(initial)
        else {
          void manager.ensure().then(next => { if (active) setView(next) }).catch(() => {})
        }
        return () => {
          active = false
          unsubscribe()
        }
      }, [manager])
      return view
    }

    function ProviderExtensionEditor({ providerInfo, savedDraft, writable, manager, t }) {
      const [draft, setDraft] = useState(savedDraft)
      const [dirty, setDirty] = useState(false)
      const [busy, setBusy] = useState(false)
      const [failure, setFailure] = useState('')
      const [notice, setNotice] = useState('')
      const savedSignature = JSON.stringify(savedDraft)
      const latest = useRef(draft)
      latest.current = draft
      const providerId = providerInfo.provider

      useEffect(() => {
        if (!dirty) setDraft(savedDraft)
      }, [savedSignature, dirty])

      useEffect(() => manager.registerDraft(providerId, () => buildHeaders(latest.current)), [manager, providerId])

      const update = next => {
        setDraft(next)
        setDirty(true)
        setFailure('')
        setNotice('')
      }
      const validation = validateHeaderDraft(draft)
      const detail = validationDetail(validation, t)
      const disabled = !writable || busy

      const save = async () => {
        if (validation !== undefined) return
        setBusy(true)
        setFailure('')
        setNotice('')
        try {
          // Read the current draft at write time: it may have changed while the
          // settings document was being read.
          await manager.update(PI_AI_NAMESPACE, () => extensionOps(latest.current))
          setDirty(false)
          setNotice(t('saved'))
        } catch (error) {
          setFailure(`${t('saveFailed')}: ${messageOf(error)}`)
        } finally {
          setBusy(false)
        }
      }

      return h('details', { className: 'dsh-mrs-provider-card' },
        h('summary', { className: 'dsh-mrs-provider-summary' }, t('providerSection')),
        h('section', { className: 'dsh-mrs-band dsh-mrs-provider-body' },
          h('p', { className: 'dsh-mrs-muted' }, t('providerSectionDesc')),
          h('div', { className: 'dsh-mrs-route-fields' },
            h('label', { className: 'dsh-mrs-field' },
              h('span', null, t('defaultEffort')),
              h('select', {
                value: draft.defaultEffort, disabled,
                onChange: event => update({ ...draft, defaultEffort: event.target.value }),
              },
              h('option', { value: '' }, t('unspecified')),
              LEVELS.map(level => h('option', { value: level, key: level }, level)))),
            draft.api === 'openai-completions'
              ? h('label', { className: 'dsh-mrs-field' },
                  h('span', null, t('thinkingFormat')),
                  h('select', {
                    value: draft.thinkingFormat, disabled,
                    onChange: event => update({ ...draft, thinkingFormat: event.target.value }),
                  },
                  h('option', { value: '' }, t('autoDetect')),
                  THINKING_FORMATS.map(format => h('option', { value: format, key: format }, format))))
              : null),
          DEVELOPER_ROLE_APIS.has(draft.api)
            ? h('label', { className: 'dsh-mrs-compat-check' },
                h('input', {
                  type: 'checkbox', checked: draft.systemRole === true, disabled,
                  onChange: event => update({ ...draft, systemRole: event.target.checked }),
                }),
                h('span', null,
                  h('strong', null, t('systemRole')),
                  h('small', null, t('systemRoleDesc'))))
            : null,
          h(HeaderFields, { value: draft, t, disabled, onChange: update }),
          detail ? h('p', { className: 'dsh-mrs-error', role: 'alert' }, detail) : null,
          failure ? h('p', { className: 'dsh-mrs-error', role: 'alert' }, failure) : null,
          h('div', { className: 'dsh-mrs-actions' },
            notice ? h('span', { className: 'dsh-mrs-status', role: 'status' }, notice) : null,
            h('button', {
              type: 'button', className: 'dsh-mrs-button dsh-mrs-button-primary',
              disabled: disabled || validation !== undefined || !dirty,
              onClick: () => { void save() },
            }, busy ? t('saving') : t('save')))),
      )
    }

    function ProviderExtension({ provider, manager, t }) {
      const view = useManagerView(manager)
      if (provider?.declared !== true || view === undefined) return null
      const namespace = findNamespace(view, PI_AI_NAMESPACE)
      if (namespace === undefined) return null
      const savedDraft = providerDraft(namespace, provider.provider, provider)
      return h(ProviderExtensionEditor, {
        key: provider.provider,
        providerInfo: provider,
        savedDraft,
        writable: view.writable === true,
        manager,
        t,
      })
    }

    function GlobalHeadersEditor({ namespace, writable, manager, t }) {
      const initial = globalHeaderDraft(namespace.value)
      const [draft, setDraft] = useState(initial)
      const [dirty, setDirty] = useState(false)
      const [busy, setBusy] = useState(false)
      const [failure, setFailure] = useState('')
      const [notice, setNotice] = useState('')
      const signature = JSON.stringify(initial)
      const latest = useRef(draft)
      latest.current = draft

      useEffect(() => {
        if (!dirty) setDraft(initial)
      }, [signature, dirty])

      const update = next => {
        setDraft(next)
        setDirty(true)
        setFailure('')
        setNotice('')
      }
      const validation = validateHeaderDraft(draft)
      const detail = validationDetail(validation, t)
      const disabled = !writable || busy

      const save = async () => {
        if (validation !== undefined) return
        setBusy(true)
        setFailure('')
        setNotice('')
        try {
          await manager.update(SETTINGS_NAMESPACE, () => globalOps(latest.current))
          setDirty(false)
          setNotice(t('saved'))
        } catch (error) {
          setFailure(`${t('saveFailed')}: ${messageOf(error)}`)
        } finally {
          setBusy(false)
        }
      }

      return h('section', { className: 'dsh-mrs-global-card' },
        h('h3', null, t('globalHeaders')),
        h('p', { className: 'dsh-mrs-muted' }, t('globalHeadersDesc')),
        h(HeaderFields, { value: draft, t, disabled, onChange: update }),
        detail ? h('p', { className: 'dsh-mrs-error', role: 'alert' }, detail) : null,
        failure ? h('p', { className: 'dsh-mrs-error', role: 'alert' }, failure) : null,
        h('div', { className: 'dsh-mrs-actions' },
          notice ? h('span', { className: 'dsh-mrs-status', role: 'status' }, notice) : null,
          h('button', {
            type: 'button', className: 'dsh-mrs-button dsh-mrs-button-primary',
            disabled: disabled || validation !== undefined || !dirty,
            onClick: () => { void save() },
          }, busy ? t('saving') : t('save'))),
      )
    }

    function GlobalHeadersPanel({ manager, t }) {
      const view = useManagerView(manager)
      if (view === undefined) return null
      const namespace = findNamespace(view, SETTINGS_NAMESPACE)
      if (namespace === undefined) return null
      return h(GlobalHeadersEditor, {
        namespace,
        writable: view.writable === true,
        manager,
        t,
      })
    }

    /**
     * Wrap the current Remote discovery method so an unsaved local header draft
     * travels with the next "fetch models" click. The Host performs the request
     * and combines saved global headers with this final provider-local set.
     * Disposal restores the exact property descriptor it replaced.
     */
    function installDiscoveryBridge({ remote, connection, drafts }) {
      const target = remote?.llm
      if (target === undefined || typeof target.discoverModels !== 'function') return () => {}
      const descriptor = Object.getOwnPropertyDescriptor(target, 'discoverModels')
      const originalMethod = target.discoverModels

      const discover = async (original, receiver, args) => {
        const [settingsNs, request, signal] = args
        const getHeaders = settingsNs === PI_AI_NAMESPACE && typeof request?.provider === 'string'
          ? drafts.get(request.provider) : undefined
        if (getHeaders === undefined) return original.apply(receiver, args)
        const payload = { ...request, headers: getHeaders() }
        try {
          if (typeof connection?.rpc?.call === 'function') {
            const response = await connection.rpc.call(
              '/api', 'customProviderSettings/discoverModels', { args: { request: payload } }, signal,
            )
            if (!response?.ok) throw new Error(response?.error?.message || 'model discovery failed')
            return { ok: true, value: Array.isArray(response.value) ? response.value : [] }
          }
          const response = await fetch(DISCOVERY_PATH, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(payload),
            ...signal === undefined ? {} : { signal },
          })
          let body = {}
          try { body = await response.json() } catch { /* a non-JSON failure stays a discovery failure */ }
          if (!response.ok) throw new Error(typeof body?.error === 'string' ? body.error : 'model discovery failed')
          return { ok: true, value: Array.isArray(body.models) ? body.models : [] }
        } catch (error) {
          return { ok: false, error: { code: 'model-discovery-failed', message: messageOf(error) } }
        }
      }

      const getDiscoverModels = function () {
        const original = descriptor?.get ? descriptor.get.call(this) : originalMethod
        const receiver = this
        return (...args) => discover(original, receiver, args)
      }

      try {
        Object.defineProperty(target, 'discoverModels', {
          configurable: true,
          enumerable: descriptor?.enumerable ?? true,
          get: getDiscoverModels,
        })
      } catch {
        // A remote carrier that freezes its namespace keeps its native method.
        return () => {}
      }
      return () => {
        if (Object.getOwnPropertyDescriptor(target, 'discoverModels')?.get !== getDiscoverModels) return
        if (descriptor === undefined) delete target.discoverModels
        else Object.defineProperty(target, 'discoverModels', descriptor)
      }
    }

    /**
     * Settings cache + writes + the provider draft registry shared by the two
     * slot components and the discovery wrapper. All state is scoped to one
     * plugin apply and released by start()'s disposer.
     */
    function createManager({ remote, connection }) {
      const listeners = new Set()
      const drafts = new Map()
      let view
      let loading
      let started = false
      let stopEvents = () => {}
      let stopDiscovery = () => {}

      const publish = next => {
        view = next
        for (const listener of [...listeners]) {
          try { listener(view) } catch { /* one failed view update must not block the rest */ }
        }
      }

      const refresh = async () => {
        if (typeof remote?.settings?.describe !== 'function') throw new Error('settings describe unavailable')
        const response = await remote.settings.describe()
        if (!response?.ok) throw new Error(response?.error?.message || 'describe failed')
        if (response.value === undefined || response.value === null) throw new Error('describe failed')
        publish(response.value)
        return response.value
      }

      const ensure = () => {
        if (view !== undefined) return Promise.resolve(view)
        if (loading !== undefined) return loading
        loading = refresh().finally(() => { loading = undefined })
        return loading
      }

      const subscribe = listener => {
        listeners.add(listener)
        return () => listeners.delete(listener)
      }

      const registerDraft = (id, getHeaders) => {
        drafts.set(id, getHeaders)
        return () => {
          if (drafts.get(id) === getHeaders) drafts.delete(id)
        }
      }

      const update = async (ns, buildOps) => {
        let lastError
        for (let attempt = 0; attempt < 3; attempt += 1) {
          const current = await refresh()
          const namespace = findNamespace(current, ns)
          if (namespace === undefined) throw new Error(`settings namespace "${ns}" is unavailable`)
          if (typeof remote?.settings?.mutate !== 'function') throw new Error('settings mutate unavailable')
          const response = await remote.settings.mutate(ns, buildOps(namespace), namespace.revision)
          if (response?.ok) {
            await refresh()
            return response.value
          }
          lastError = response?.error ?? { message: 'save failed' }
          if ((lastError.code !== 'settings-conflict' && lastError.code !== 'settings/conflict') || attempt === 2) break
        }
        throw new Error(lastError?.message || 'save failed')
      }

      const start = () => {
        if (started) return () => {}
        started = true
        stopEvents = typeof remote?.$on === 'function'
          ? remote.$on('settings/document-updated', (ns) => {
              if (ns === PI_AI_NAMESPACE || ns === SETTINGS_NAMESPACE) void refresh().catch(() => {})
            })
          : () => {}
        stopDiscovery = installDiscoveryBridge({ remote, connection, drafts })
        void ensure().catch(() => {})
        return () => {
          if (!started) return
          started = false
          stopEvents()
          stopEvents = () => {}
          stopDiscovery()
          stopDiscovery = () => {}
          listeners.clear()
          drafts.clear()
          view = undefined
          loading = undefined
        }
      }

      return {
        start, ensure, refresh, subscribe, update, registerDraft,
        current: () => view,
        drafts,
      }
    }

    function installStyles() {
      const style = document.createElement('style')
      style.dataset.plugin = 'dsh-custom-provider-settings'
      style.textContent = `
        .dsh-mrs-provider-card{margin:10px 0 0;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary)}
        .dsh-mrs-provider-summary{cursor:pointer;padding:10px 12px;font-size:13px;line-height:20px;font-weight:500;user-select:none}
        .dsh-mrs-provider-body{display:flex;flex-direction:column;gap:10px;padding:0 12px 12px}
        .dsh-mrs-band{display:flex;flex-direction:column;gap:10px}
        .dsh-mrs-global-card{box-sizing:border-box;display:flex;flex-direction:column;gap:10px;margin:12px 0 0;padding:16px;border:1px solid var(--dsw-alias-border-l2);border-radius:10px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary)}
        .dsh-mrs-global-card h3{margin:0;font-size:14px;line-height:22px;font-weight:600}
        .dsh-mrs-provider-body,.dsh-mrs-global-card{container-name:dsh-mrs;container-type:inline-size}
        .dsh-mrs-subhead{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}
        .dsh-mrs-field,.dsh-mrs-wire{display:flex;flex-direction:column;gap:5px;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}
        .dsh-mrs-field input,.dsh-mrs-field select,.dsh-mrs-wire input,.dsh-mrs-header-row input{box-sizing:border-box;width:100%;height:32px;padding:0 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:6px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;letter-spacing:0}
        .dsh-mrs-field input:focus,.dsh-mrs-field select:focus,.dsh-mrs-wire input:focus,.dsh-mrs-header-row input:focus{outline:none;border-color:var(--dsw-alias-brand-primary)}
        .dsh-mrs-user-agent-controls{display:grid;grid-template-columns:minmax(0,1fr) minmax(105px,auto);gap:6px}
        .dsh-mrs-user-agent-controls select{max-width:180px}
        .dsh-mrs-header-list{display:flex;flex-direction:column;gap:6px}
        .dsh-mrs-header-row{display:grid;grid-template-columns:minmax(130px,.7fr) minmax(180px,1.3fr) 32px;gap:6px;align-items:center}
        .dsh-mrs-route-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px}
        .dsh-mrs-compat-check{display:flex;align-items:flex-start;gap:8px;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}
        .dsh-mrs-compat-check input{margin:2px 0 0;accent-color:var(--dsw-alias-brand-primary)}
        .dsh-mrs-compat-check span{display:flex;flex-direction:column;gap:2px}
        .dsh-mrs-compat-check strong{font-size:12px;line-height:18px;font-weight:500;color:var(--dsw-alias-label-primary)}
        .dsh-mrs-compat-check small{font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}
        .dsh-mrs-actions{display:flex;justify-content:flex-end;align-items:center;gap:10px;padding-top:2px}
        .dsh-mrs-button{box-sizing:border-box;height:32px;padding:0 12px;border:1px solid var(--dsw-alias-border-l2);border-radius:6px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:20px;cursor:pointer}
        .dsh-mrs-button:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}
        .dsh-mrs-button:disabled{opacity:.5;cursor:default}
        .dsh-mrs-button-primary{border-color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-brand-primary);color:#fff}
        .dsh-mrs-button-primary:hover:not(:disabled){background:var(--dsw-alias-brand-primary)}
        .dsh-mrs-icon-button{box-sizing:border-box;width:32px;height:32px;padding:0;border:1px solid var(--dsw-alias-border-l2);border-radius:6px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:18px;line-height:1;cursor:pointer}
        .dsh-mrs-icon-button:hover:not(:disabled){color:var(--dsw-alias-state-error-primary);background:var(--dsw-alias-interactive-bg-hover)}
        .dsh-mrs-icon-button:disabled{opacity:.5;cursor:default}
        .dsh-mrs-error,.dsh-mrs-muted{margin:0;font-size:12px;line-height:18px}
        .dsh-mrs-error{color:var(--dsw-alias-state-error-primary)}
        .dsh-mrs-muted{color:var(--dsw-alias-label-tertiary)}
        .dsh-mrs-status{font-size:12px;line-height:18px;color:var(--dsw-alias-state-success-primary)}
        @container dsh-mrs (max-width:480px){.dsh-mrs-header-row{grid-template-columns:1fr 32px}.dsh-mrs-header-row input:nth-child(2){grid-column:1/2}.dsh-mrs-header-row button{grid-column:2;grid-row:1/3}}
      `
      document.head.appendChild(style)
      return () => style.remove()
    }

    const inject = ['slots', 'locale', 'connection', 'remote', 'remote.llm', 'remote.settings']

    function apply(ctx) {
      const locale = ctx.get?.('locale') ?? ctx.locale
      const remote = ctx.get?.('remote') ?? ctx.remote
      const connection = ctx.get?.('connection') ?? ctx.connection
      const t = locale.bind(LOCALE_NAMESPACE)
      ctx.effect(() => locale.register(LOCALE_NAMESPACE, { zh, en }), 'dsh-custom-provider-settings: locale')
      ctx.effect(() => installStyles(), 'dsh-custom-provider-settings: styles')
      const manager = createManager({ remote, connection })
      ctx.slots.inject('settings.models.provider-card', () => ctx.slots.register({
        name: 'settings.models.provider-card', key: PROVIDER_KEY,
      }, props => h(ProviderExtension, { ...props, manager, t })))
      ctx.slots.inject('settings.models.footer', () => ctx.slots.register({
        name: 'settings.models.footer', id: FOOTER_ID, order: 100,
      }, () => h(GlobalHeadersPanel, { manager, t })))
      ctx.effect(() => manager.start(), 'dsh-custom-provider-settings: models integration')
    }

    exports.apply = apply
    exports.inject = inject
    exports.__test = {
      FOOTER_ID,
      PROVIDER_KEY,
      SETTINGS_NAMESPACE,
      PI_AI_NAMESPACE,
      THINKING_FORMATS,
      createManager,
      installDiscoveryBridge,
      installStyles,
      providerDraft,
      extensionOps,
      globalOps,
      headerState,
      globalHeaderDraft,
      buildHeaders,
      buildGlobalHeaders,
      validateHeaderDraft,
      HeaderFields,
      ProviderExtension,
      GlobalHeadersPanel,
      userAgentPresets: USER_AGENT_PRESETS,
    }
    return module.exports
  },
})
