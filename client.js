window.__ModuleLoader__.load({
  id: 'dsh-custom-provider-tweak',
  factory: (require) => {
    const module = { exports: {} }
    const exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })

    const React = require('react')
    const { createElement: h, useEffect, useRef, useState } = React
    const { createRoot } = require('react-dom/client')

    const SETTINGS_NAMESPACE = 'dsh-custom-provider-tweak'
    const PI_AI_NAMESPACE = 'llm-pi-ai'
    const LOCALE_NAMESPACE = 'settings.modelRequest'
    const DISCOVERY_PATH = '/dsh-custom-provider-tweak/discover-models'
    const REMOTE_NAMESPACE = 'customProviderTweak'
    const PROVIDER_KEY = 'llm-pi-ai'
    const FOOTER_ID = 'dsh-custom-provider-tweak.global-headers'
    const NEW_DRAFT_KEY = '@new'
    const SUBMIT_LABELS = new Set([
      '保存', '应用', 'Apply', 'Save', '创建提供商', '创建提供方', 'Create provider', 'Create Provider',
    ])

    const LEVELS = ['off', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max']
    const MAX_RETRIES = Number.MAX_SAFE_INTEGER
    const MAX_TIMER_DELAY_MS = 2147483647
    const DEFAULT_STREAM_IDLE_TIMEOUT_MS = 300000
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
      providerSection: '请求头、重试与兼容设置',
      providerSectionDesc: '请求头、默认思考等级、重试与超时以及 OpenAI 协议兼容项，将随供应商配置一起保存。模型的输入模态和思考等级请在原生模型控件中编辑。',
      globalHeaders: '全局模型请求头',
      globalHeadersDesc: '应用于所有模型 API 请求；自定义提供方的同名局部请求头优先。不填写时使用 Harness 默认值。',
      defaultEffort: '默认思考等级',
      unspecified: '不指定（沿用模型或接口默认）',
      thinkingFormat: '思考参数格式',
      autoDetect: '自动检测',
      systemRole: '使用 system 角色发送系统提示词',
      systemRoleDesc: '通过 DSH 原生兼容配置，支持不接受 developer 角色的第三方接口。',
      rpm: 'RPM 限制',
      rpmDefault: '默认（不限制）',
      rpmManual: '手动限制',
      rpmAuto: '自动探测',
      rpmPlaceholder: '每分钟请求数',
      rpmDesc: '限制该提供方每分钟发起的模型请求数。留空或选择默认不限制；自动探测会按响应头与 429 反馈自适应。',
      rpmValidation: '手动 RPM 必须是 1 到 100000 的整数。',
      maxRetries: '最大重试次数',
      streamIdleTimeout: '流空闲超时（毫秒）',
      requestTimeout: '请求超时（毫秒）',
      sdkDefault: 'SDK 默认',
      retryDesc: '留空使用 DSH 默认值：重试 5 次、流空闲超时 300000 毫秒（5 分钟）。重试模式、错误码与退避仍可在原生“自定义”区域调整。',
      retryAlwaysNote: '当前原生重试策略为“所有错误”，重试次数不限制。',
      retryValidation: '重试次数必须是 0 到 9007199254740991 之间的整数。',
      timeoutValidation: '超时时间必须是 1 到 2147483647 之间的整数毫秒数。',
      rpmStatusManual: '手动限制：{limit} RPM，最近一分钟已发起 {recent} 次。',
      rpmStatusUnknown: '自动探测中：尚未观察到限流响应。',
      rpmStatusLearned: '已自动探测：约 {limit} RPM（来源：{source}）。',
      rpmStatusHeader: '响应头声明限制：{limit} RPM。',
      rpmStatusCooldown: '限流冷却中，约 {seconds} 秒后恢复。',
      rpmStatus429: '最近遇到过 429 限流。',
      rpmSourceHeaders: '响应头',
      rpmSource429: '429 自适应',
      modelsAutoFilled: '已自动补全 {count} 个已知模型的缺失参数：{details}',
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
      providerSection: 'Request headers, retry & compatibility',
      providerSectionDesc: 'Request headers, default reasoning level, retry and timeout limits, and OpenAI protocol compatibility are saved together with the provider. Edit model modalities and reasoning levels with the native model controls.',
      globalHeaders: 'Global model request headers',
      globalHeadersDesc: 'Applied to every model API request; matching custom-provider headers take precedence. Leave empty to use Harness defaults.',
      defaultEffort: 'Default reasoning level',
      unspecified: 'Unspecified (use the model or endpoint default)',
      thinkingFormat: 'Reasoning wire format',
      autoDetect: 'Auto-detect',
      systemRole: 'Send system prompts with the system role',
      systemRoleDesc: 'Uses the native DSH compatibility setting for endpoints that reject the developer role.',
      rpm: 'RPM limit',
      rpmDefault: 'Default (unlimited)',
      rpmManual: 'Manual limit',
      rpmAuto: 'Auto-detect',
      rpmPlaceholder: 'requests per minute',
      rpmDesc: 'Caps model requests started per minute for this provider. Leave default for unlimited; auto-detect adapts from response headers and 429 feedback.',
      rpmValidation: 'Manual RPM must be an integer from 1 to 100000.',
      maxRetries: 'Max retries',
      streamIdleTimeout: 'Stream idle timeout (ms)',
      requestTimeout: 'Request timeout (ms)',
      sdkDefault: 'SDK default',
      retryDesc: 'Leave blank to use the DSH defaults: 5 retries and a 300000 ms (5 minute) stream idle timeout. Retry mode, error codes, and backoff remain available under the native Customized section.',
      retryAlwaysNote: 'The native retry policy currently retries all errors, so retries are unlimited.',
      retryValidation: 'Retries must be an integer from 0 to 9007199254740991.',
      timeoutValidation: 'Timeouts must be an integer from 1 to 2147483647 milliseconds.',
      rpmStatusManual: 'Manual limit: {limit} RPM; {recent} request(s) in the last minute.',
      rpmStatusUnknown: 'Auto-detect is watching: no rate-limit response observed yet.',
      rpmStatusLearned: 'Auto-detected: about {limit} RPM (source: {source}).',
      rpmStatusHeader: 'Response headers advertise a limit of {limit} RPM.',
      rpmStatusCooldown: 'Rate-limit cooldown: about {seconds}s remaining.',
      rpmStatus429: 'A 429 rate-limit response was observed recently.',
      rpmSourceHeaders: 'response headers',
      rpmSource429: '429 feedback',
      modelsAutoFilled: 'Filled missing parameters for {count} known model(s): {details}',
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
      const userRetry = objectOf(user.retryPolicy)
      const effectiveRetry = objectOf(effective.retryPolicy)
      const retryMode = typeof userRetry.mode === 'string'
        ? userRetry.mode
        : typeof effectiveRetry.mode === 'string' ? effectiveRetry.mode : 'normal'
      const retryMaxRetries = retryMode === 'always'
        ? undefined
        : typeof userRetry.maxRetries === 'number'
          ? userRetry.maxRetries
          : typeof effectiveRetry.maxRetries === 'number' ? effectiveRetry.maxRetries : undefined
      const userRetryKeys = Object.keys(userRetry)
      const timeoutValue = key => typeof user[key] === 'number'
        ? user[key]
        : typeof effective[key] === 'number' ? effective[key] : undefined
      const requestTimeoutMs = timeoutValue('timeoutMs')
      const streamIdleTimeoutMs = timeoutValue('streamIdleTimeoutMs')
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
        retryMode,
        retryMaxRetries: retryMaxRetries === undefined ? '' : String(retryMaxRetries),
        retryTouched: false,
        retryUserPolicy: userRetryKeys.length > 0,
        retryCustomized: userRetryKeys.some(key => key !== 'mode' && key !== 'maxRetries'),
        requestTimeoutMs: requestTimeoutMs === undefined ? '' : String(requestTimeoutMs),
        requestTimeoutTouched: false,
        streamIdleTimeoutMs: streamIdleTimeoutMs === undefined ? '' : String(streamIdleTimeoutMs),
        streamIdleTimeoutTouched: false,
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
      if (provider.retryTouched === true && provider.retryMode !== 'always') {
        const retryText = String(provider.retryMaxRetries ?? '').trim()
        if (retryText.length === 0) {
          if (provider.retryUserPolicy === true) {
            ops.push(provider.retryCustomized === true
              ? { op: 'unset', path: [...root, 'retryPolicy', 'maxRetries'] }
              : { op: 'unset', path: [...root, 'retryPolicy'] })
          }
        } else {
          const maxRetries = Number(retryText)
          ops.push(provider.retryUserPolicy === true
            ? { op: 'set', path: [...root, 'retryPolicy', 'maxRetries'], value: maxRetries }
            : { op: 'set', path: [...root, 'retryPolicy'], value: { mode: 'normal', maxRetries } })
        }
      }
      for (const [field, native, touched] of [
        ['requestTimeoutMs', 'timeoutMs', 'requestTimeoutTouched'],
        ['streamIdleTimeoutMs', 'streamIdleTimeoutMs', 'streamIdleTimeoutTouched'],
      ]) {
        if (provider[touched] !== true) continue
        const text = String(provider[field] ?? '').trim()
        ops.push(text.length === 0
          ? { op: 'unset', path: [...root, native] }
          : { op: 'set', path: [...root, native], value: Number(text) })
      }
      return ops
    }

    function globalOps(draft) {
      const headers = buildGlobalHeaders(draft)
      return [Object.keys(headers).length === 0
        ? { op: 'unset', path: ['globalHeaders'] }
        : { op: 'set', path: ['globalHeaders'], value: headers }]
    }

    function rpmDraftFromEntry(entry) {
      const raw = objectOf(entry)
      if (raw.mode === 'manual' && typeof raw.rpm === 'number' && Number.isFinite(raw.rpm)) {
        return { rpmMode: 'manual', rpmValue: String(raw.rpm) }
      }
      if (raw.mode === 'auto') return { rpmMode: 'auto', rpmValue: '' }
      return { rpmMode: 'default', rpmValue: '' }
    }

    function rpmDraft(view, providerId) {
      const namespace = findNamespace(view, SETTINGS_NAMESPACE)
      const entry = providerId ? objectOf(objectOf(namespace?.value).providerRpm)[providerId] : undefined
      return rpmDraftFromEntry(entry)
    }

    function validateRpmDraft(draft) {
      if (draft?.rpmMode === 'manual') {
        const text = String(draft.rpmValue ?? '').trim()
        const value = Number(text)
        if (!/^\d+$/.test(text) || !Number.isInteger(value) || value < 1 || value > 100000) {
          return { key: 'rpmValidation' }
        }
      }
      return undefined
    }

    function validIntegerText(value, min, max) {
      const text = String(value ?? '').trim()
      if (!/^\d+$/.test(text)) return false
      const number = Number(text)
      return Number.isSafeInteger(number) && number >= min && number <= max
    }

    function validateRetryDraft(draft) {
      if (draft?.retryTouched === true && draft?.retryMode !== 'always') {
        const text = String(draft?.retryMaxRetries ?? '').trim()
        if (text !== '' && !validIntegerText(text, 0, MAX_RETRIES)) return { key: 'retryValidation' }
      }
      for (const [field, touched] of [
        ['requestTimeoutMs', 'requestTimeoutTouched'],
        ['streamIdleTimeoutMs', 'streamIdleTimeoutTouched'],
      ]) {
        if (draft?.[touched] !== true) continue
        const text = String(draft?.[field] ?? '').trim()
        if (text !== '' && !validIntegerText(text, 1, MAX_TIMER_DELAY_MS)) return { key: 'timeoutValidation' }
      }
      return undefined
    }

    function rpmOps(providerId, draft) {
      if (draft?.rpmMode === 'manual') {
        return [{ op: 'set', path: ['providerRpm', providerId], value: { mode: 'manual', rpm: Number(draft.rpmValue) } }]
      }
      if (draft?.rpmMode === 'auto') {
        return [{ op: 'set', path: ['providerRpm', providerId], value: { mode: 'auto' } }]
      }
      return [{ op: 'unset', path: ['providerRpm', providerId] }]
    }

    function rpmStatusLine(status, t) {
      if (status === null || status === undefined) return undefined
      const lines = []
      if (status.mode === 'manual') {
        lines.push(t('rpmStatusManual').replace('{limit}', String(status.limit ?? '')).replace('{recent}', String(status.recentRequests ?? 0)))
      } else if (status.headerLimit !== undefined) {
        lines.push(t('rpmStatusHeader').replace('{limit}', String(status.headerLimit)))
      } else if (status.learnedLimit !== undefined) {
        const source = status.source === '429' ? t('rpmSource429') : t('rpmSourceHeaders')
        lines.push(t('rpmStatusLearned').replace('{limit}', String(status.learnedLimit)).replace('{source}', source))
      } else {
        lines.push(t('rpmStatusUnknown'))
      }
      if (status.cooldownRemainingMs > 0) {
        lines.push(t('rpmStatusCooldown').replace('{seconds}', String(Math.ceil(status.cooldownRemainingMs / 1000))))
      } else if (status.count429 > 0) {
        lines.push(t('rpmStatus429'))
      }
      return lines.join(' ')
    }

    function classTokens(element) {
      if (element === null || element === undefined) return []
      if (element.classList !== undefined && element.classList !== null) return [...element.classList]
      return String(element.className ?? '').split(/\s+/).filter(Boolean)
    }

    function hasClassSuffix(element, suffix) {
      const ending = `_${suffix}`
      return classTokens(element).some(token => token.endsWith(ending))
    }

    function directChildWithClass(root, suffix) {
      for (const child of root?.children ?? []) {
        if (hasClassSuffix(child, suffix)) return child
      }
      return undefined
    }

    function findEditorRoot(node) {
      let current = node
      while (current !== null && current !== undefined) {
        if (current.nodeType === 1 && hasClassSuffix(current, 'editor')) return current
        current = current.parentElement
      }
      return undefined
    }

    const PROTOCOL_VALUES = ['openai-completions', 'openai-responses', 'anthropic-messages', 'google-generative-ai']

    function findNativeProtocolSelect(root) {
      if (root === null || root === undefined || typeof root.querySelectorAll !== 'function') return undefined
      return [...root.querySelectorAll('select')].find((select) => {
        const values = [...(select.options ?? [])].map(option => option.value)
        return PROTOCOL_VALUES.every(value => values.includes(value))
      })
    }

    function readNativeApi(root) {
      const select = findNativeProtocolSelect(root)
      return typeof select?.value === 'string' && select.value.length > 0 ? select.value : undefined
    }

    function emptyProviderDraft(api = '') {
      return {
        id: '', name: '', api,
        defaultEffort: '', thinkingFormat: '', systemRole: false,
        retryMode: 'normal', retryMaxRetries: '', retryTouched: false,
        retryUserPolicy: false, retryCustomized: false,
        requestTimeoutMs: '', requestTimeoutTouched: false,
        streamIdleTimeoutMs: '', streamIdleTimeoutTouched: false,
        userAgent: '', headers: [], rpmMode: 'default', rpmValue: '',
      }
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
            type: 'button', className: 'dsh-mrs-add-button', disabled,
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

    function ProviderExtensionEditor({ mode = 'edit', providerId, editorRoot, manager, t }) {
      const view = useManagerView(manager)
      const creating = mode === 'create' || typeof providerId !== 'string' || providerId.length === 0
      const key = creating ? NEW_DRAFT_KEY : providerId
      const namespace = findNamespace(view, PI_AI_NAMESPACE)
      const savedRpm = creating ? { rpmMode: 'default', rpmValue: '' } : rpmDraft(view, providerId)
      const savedDraft = creating
        ? emptyProviderDraft(readNativeApi(editorRoot) ?? 'openai-completions')
        : namespace === undefined ? undefined : { ...providerDraft(namespace, providerId), ...savedRpm }
      const [draft, setDraft] = useState(() => creating
        ? emptyProviderDraft(readNativeApi(editorRoot) ?? 'openai-completions')
        : savedDraft ?? emptyProviderDraft())
      const [api, setApi] = useState(() => readNativeApi(editorRoot)
        ?? (creating ? 'openai-completions' : savedDraft?.api ?? ''))
      const [open, setOpen] = useState(true)
      const [dirty, setDirty] = useState(false)
      const [rpmStatus, setRpmStatus] = useState(undefined)
      const latest = useRef(draft)
      latest.current = draft
      const savedSignature = creating || savedDraft === undefined ? '' : JSON.stringify(savedDraft)

      useEffect(() => {
        if (!creating && !dirty && savedDraft !== undefined) setDraft(savedDraft)
      }, [savedSignature, dirty, creating])

      useEffect(() => manager.registerDraft(key, () => buildHeaders(latest.current)), [manager, key])
      useEffect(() => manager.registerEditor(key, () => latest.current), [manager, key])

      useEffect(() => {
        if (creating || draft.rpmMode === 'default' || typeof manager.getRpmStatus !== 'function') return undefined
        let active = true
        const poll = async () => {
          try {
            const status = await manager.getRpmStatus(providerId)
            if (active) setRpmStatus(status)
          } catch { /* status is diagnostic only */ }
        }
        void poll()
        const timer = setInterval(poll, 4000)
        return () => {
          active = false
          clearInterval(timer)
        }
      }, [manager, providerId, creating, draft.rpmMode])

      useEffect(() => {
        const root = editorRoot
        if (root === null || root === undefined) return undefined
        const read = () => {
          const next = readNativeApi(root)
          if (next !== undefined) setApi(next)
        }
        read()
        root.addEventListener('change', read, true)
        root.addEventListener('input', read, true)
        return () => {
          root.removeEventListener('change', read, true)
          root.removeEventListener('input', read, true)
        }
      }, [editorRoot])

      const update = next => {
        latest.current = next
        setDraft(next)
        setDirty(true)
      }
      const validation = validateHeaderDraft(draft)
      const detail = validationDetail(validation, t)
      const rpmValidation = validateRpmDraft(draft)
      const rpmDetail = rpmValidation === undefined ? '' : t(rpmValidation.key)
      const retryValidation = validateRetryDraft(draft)
      const retryDetail = retryValidation === undefined ? '' : t(retryValidation.key)
      const rpmStatusText = rpmStatus === undefined || creating || draft.rpmMode === 'default'
        ? undefined
        : rpmStatusLine(rpmStatus, t)
      const disabled = view?.writable !== true

      if (!creating && savedDraft === undefined) return null

      return h('section', { className: 'dsh-mrs-provider-section', 'aria-label': t('providerSection') },
        h('div', { className: 'dsh-mrs-fold-head' },
          h('button', {
            type: 'button', className: 'dsh-mrs-fold-toggle', 'aria-expanded': open,
            onClick: () => setOpen(current => !current),
          },
          t('providerSection'),
          h('span', { className: 'dsh-mrs-chevron', 'aria-hidden': 'true' }))),
        h('div', { className: 'dsh-mrs-fold-body', hidden: !open },
          h('p', { className: 'dsh-mrs-muted' }, t('providerSectionDesc')),
          h('div', { className: 'dsh-mrs-rpm-block' },
            h('div', { className: 'dsh-mrs-route-fields' },
              h('label', { className: 'dsh-mrs-field' },
                h('span', null, t('rpm')),
                h('select', {
                  value: draft.rpmMode, disabled,
                  onChange: event => update({
                    ...latest.current,
                    rpmMode: event.target.value,
                    ...(event.target.value === 'manual' ? {} : { rpmValue: '' }),
                  }),
                },
                h('option', { value: 'default' }, t('rpmDefault')),
                h('option', { value: 'manual' }, t('rpmManual')),
                h('option', { value: 'auto' }, t('rpmAuto')))),
              draft.rpmMode === 'manual'
                ? h('label', { className: 'dsh-mrs-field' },
                    h('span', null, t('rpmPlaceholder')),
                    h('input', {
                      type: 'number', min: 1, max: 100000, step: 1,
                      value: draft.rpmValue, placeholder: t('rpmPlaceholder'), disabled,
                      onChange: event => update({ ...latest.current, rpmValue: event.target.value }),
                    }))
                : null),
            h('p', { className: 'dsh-mrs-muted' }, t('rpmDesc')),
            rpmStatusText === undefined ? null : h('p', { className: 'dsh-mrs-muted', role: 'status' }, rpmStatusText),
            rpmDetail ? h('p', { className: 'dsh-mrs-error', role: 'alert' }, rpmDetail) : null),
          h('div', { className: 'dsh-mrs-retry-block' },
            h('div', { className: 'dsh-mrs-route-fields' },
              h('label', { className: 'dsh-mrs-field' },
                h('span', null, t('maxRetries')),
                h('input', {
                  type: 'number', min: 0, max: MAX_RETRIES, step: 1,
                  value: draft.retryMaxRetries, placeholder: '5',
                  disabled: disabled || draft.retryMode === 'always',
                  onChange: event => update({
                    ...latest.current,
                    retryMaxRetries: event.target.value,
                    retryTouched: true,
                  }),
                })),
              h('label', { className: 'dsh-mrs-field' },
                h('span', null, t('streamIdleTimeout')),
                h('input', {
                  type: 'number', min: 1, max: MAX_TIMER_DELAY_MS, step: 1,
                  value: draft.streamIdleTimeoutMs, placeholder: String(DEFAULT_STREAM_IDLE_TIMEOUT_MS),
                  disabled,
                  onChange: event => update({
                    ...latest.current,
                    streamIdleTimeoutMs: event.target.value,
                    streamIdleTimeoutTouched: true,
                  }),
                })),
              h('label', { className: 'dsh-mrs-field' },
                h('span', null, t('requestTimeout')),
                h('input', {
                  type: 'number', min: 1, max: MAX_TIMER_DELAY_MS, step: 1,
                  value: draft.requestTimeoutMs, placeholder: t('sdkDefault'),
                  disabled,
                  onChange: event => update({
                    ...latest.current,
                    requestTimeoutMs: event.target.value,
                    requestTimeoutTouched: true,
                  }),
                }))),
            draft.retryMode === 'always' ? h('p', { className: 'dsh-mrs-muted' }, t('retryAlwaysNote')) : null,
            h('p', { className: 'dsh-mrs-muted' }, t('retryDesc')),
            retryDetail ? h('p', { className: 'dsh-mrs-error', role: 'alert' }, retryDetail) : null),
          h('div', { className: 'dsh-mrs-route-fields' },
            h('label', { className: 'dsh-mrs-field' },
              h('span', null, t('defaultEffort')),
              h('select', {
                value: draft.defaultEffort, disabled,
                onChange: event => update({ ...latest.current, defaultEffort: event.target.value }),
              },
              h('option', { value: '' }, t('unspecified')),
              LEVELS.map(level => h('option', { value: level, key: level }, level)))),
            api === 'openai-completions'
              ? h('label', { className: 'dsh-mrs-field' },
                  h('span', null, t('thinkingFormat')),
                  h('select', {
                    value: draft.thinkingFormat, disabled,
                    onChange: event => update({ ...latest.current, thinkingFormat: event.target.value }),
                  },
                  h('option', { value: '' }, t('autoDetect')),
                  THINKING_FORMATS.map(format => h('option', { value: format, key: format }, format))))
              : null),
          DEVELOPER_ROLE_APIS.has(api)
            ? h('label', { className: 'dsh-mrs-compat-check' },
                h('input', {
                  type: 'checkbox', checked: draft.systemRole === true, disabled,
                  onChange: event => update({ ...latest.current, systemRole: event.target.checked }),
                }),
                h('span', null,
                  h('strong', null, t('systemRole')),
                  h('small', null, t('systemRoleDesc'))))
            : null,
          h(HeaderFields, { value: draft, t, disabled, onChange: update }),
          detail ? h('p', { className: 'dsh-mrs-error', role: 'alert' }, detail) : null),
      )
    }

    function ProviderExtension({ provider }) {
      return h('span', {
        hidden: true,
        'aria-hidden': 'true',
        className: 'dsh-mrs-anchor',
        'data-dsh-mrs-anchor': provider?.provider ?? '',
        'data-dsh-mrs-declared': provider?.declared === true ? 'true' : 'false',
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
            type: 'button', className: 'dsh-mrs-primary-button',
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
        let getHeaders
        if (settingsNs === PI_AI_NAMESPACE) {
          if (typeof request?.provider === 'string' && request.provider.length > 0) {
            getHeaders = drafts.get(request.provider)
          } else if (request?.provider === undefined || request.provider === '') {
            getHeaders = drafts.get(NEW_DRAFT_KEY)
          }
        }
        if (getHeaders === undefined) return original.apply(receiver, args)
        const payload = {
          ...request,
          provider: typeof request?.provider === 'string' ? request.provider : '',
          headers: getHeaders(),
        }
        try {
          if (typeof connection?.rpc?.call === 'function') {
            const response = await connection.rpc.call(
              '/api', `${REMOTE_NAMESPACE}/discoverModels`, { args: { request: payload } }, signal,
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

    function providerIdForOps(ops) {
      if (!Array.isArray(ops)) return undefined
      for (const op of ops) {
        if (Array.isArray(op?.path) && op.path[0] === 'providers'
          && typeof op.path[1] === 'string' && op.path[1].length > 0) return op.path[1]
      }
      return undefined
    }

    /**
     * Observe native settings writes. When the provider editor's own Save is
     * committing a profile and this plugin has an active draft for that
     * provider, persist the extension fields before the native promise settles.
     * This keeps the native Save/Create button as the single commit action.
     */
    function installSettingsWriteBridge({ remote, manager, writeState }) {
      const target = remote?.settings
      if (target === undefined || typeof target.mutate !== 'function') return () => {}
      const descriptor = Object.getOwnPropertyDescriptor(target, 'mutate')
      const originalMethod = target.mutate

      const mutate = async (original, receiver, args) => {
        if (writeState.internal > 0) return original.apply(receiver, args)
        const [ns, ops] = args
        let pending
        if (ns === PI_AI_NAMESPACE) {
          pending = manager.pendingForProvider(providerIdForOps(ops))
          if (pending !== undefined) pending.inFlight = true
        }
        let callArgs = args
        let autoFilled = []
        if (pending !== undefined && typeof manager.enrichProviderOps === 'function') {
          try {
            const enriched = await manager.enrichProviderOps(ops)
            callArgs = [ns, enriched.ops, ...args.slice(2)]
            autoFilled = enriched.filled
          } catch { /* model metadata is optional */ }
        }
        let response
        try {
          response = await original.apply(receiver, callArgs)
        } catch (error) {
          if (pending !== undefined) {
            pending.inFlight = false
            manager.clearPending(pending)
          }
          throw error
        }
        if (pending !== undefined) {
          if (response?.ok) {
            await manager.flushNativeSave(pending, pending.providerId)
            if (autoFilled.length > 0) manager.notify({ kind: 'modelsAutoFilled', filled: autoFilled })
          }
          else {
            pending.inFlight = false
            manager.clearPending(pending)
          }
        }
        return response
      }

      const getMutate = function () {
        const original = descriptor?.get ? descriptor.get.call(this) : originalMethod
        const receiver = this
        return (...args) => mutate(original, receiver, args)
      }

      try {
        Object.defineProperty(target, 'mutate', {
          configurable: true,
          enumerable: descriptor?.enumerable ?? true,
          get: getMutate,
        })
      } catch {
        return () => {}
      }
      const dispose = () => {
        if (Object.getOwnPropertyDescriptor(target, 'mutate')?.get !== getMutate) return
        if (descriptor === undefined) delete target.mutate
        else Object.defineProperty(target, 'mutate', descriptor)
      }
      dispose.installed = true
      return dispose
    }

    function resolveEditorContext(editorRoot) {
      if (editorRoot.querySelector('input[placeholder="acme-gateway"]') !== null) {
        return { mode: 'create', providerId: undefined, key: NEW_DRAFT_KEY }
      }
      const row = editorRoot.closest?.('li')
      const anchor = row?.querySelector?.('[data-dsh-mrs-anchor]')
      if (anchor === null || anchor === undefined) return undefined
      if (anchor.getAttribute('data-dsh-mrs-declared') !== 'true') return undefined
      const providerId = anchor.getAttribute('data-dsh-mrs-anchor')
      if (typeof providerId !== 'string' || providerId.length === 0) return undefined
      return { mode: 'edit', providerId, key: providerId }
    }

    /** Read the React fiber attached to a DOM node, when the running React exposes one. */
    function reactFiberOf(node) {
      if (node === null || node === undefined) return undefined
      for (const key of Object.keys(node)) {
        if (key.startsWith('__reactFiber$') || key.startsWith('__reactInternalInstance$')) return node[key]
      }
      return undefined
    }

    /**
     * A DOM node keeps the fiber from its first mount; after an update the
     * current fiber lives on that fiber's alternate. Pick the tree the root
     * currently points at so the bridge reads the latest model draft.
     */
    function currentReactFiber(node) {
      const fiber = reactFiberOf(node)
      if (fiber === undefined || fiber === null) return undefined
      let top = fiber
      while (top.return !== null && top.return !== undefined) top = top.return
      const root = top.stateNode
      if (root !== null && typeof root === 'object' && root.current === top) return fiber
      return fiber.alternate ?? fiber
    }

    /**
     * Find the native model list editor bridged into the currently open provider
     * form. DSH 0.4 has no slot inside the model list, so the plugin reaches the
     * list through its React props and patches only the draft it owns.
     */
    function findNativeModelEditor(editorRoot) {
      if (editorRoot === null || editorRoot === undefined || typeof editorRoot.querySelector !== 'function') return undefined
      const row = editorRoot.querySelector('[data-row-key]')
      if (row === null) return undefined
      let fiber = currentReactFiber(row)
      while (fiber !== undefined && fiber !== null) {
        const props = fiber.memoizedProps
        if (props !== null && typeof props === 'object'
          && Array.isArray(props.models) && typeof props.onChange === 'function') {
          return { models: props.models, onChange: props.onChange, disabled: props.disabled === true }
        }
        fiber = fiber.return
      }
      return undefined
    }

    /** Read the native retry-policy draft so a same-session native edit is not overwritten. */
    function findNativeRetryEditor(editorRoot) {
      if (editorRoot === null || editorRoot === undefined || typeof editorRoot.querySelectorAll !== 'function') return undefined
      for (const node of editorRoot.querySelectorAll('[role="group"]')) {
        let fiber = currentReactFiber(node)
        while (fiber !== undefined && fiber !== null) {
          const props = fiber.memoizedProps
          if (props !== null && typeof props === 'object'
            && typeof props.onChange === 'function'
            && props.defaults !== null && typeof props.defaults === 'object'
            && typeof props.defaults.branch === 'function'
            && Object.hasOwn(props, 'policy')) {
            return { policy: props.policy, defaults: props.defaults, onChange: props.onChange }
          }
          fiber = fiber.return
        }
      }
      return undefined
    }

    /**
     * Merge only the catalog's reasoning levels into the native draft. Other
     * auto-filled fields stay a Save-time concern so live editing never rewrites
     * the fields the user is working in. Ids already filled in this editor are
     * left alone, so a deliberate switch-off is not fought by the bridge.
     */
    function applyReasoningAutofill(models, resultModels, filledIds) {
      if (!Array.isArray(models) || !Array.isArray(resultModels)) return { models, changed: false }
      const byId = new Map()
      for (const model of resultModels) {
        if (model !== null && typeof model === 'object' && typeof model.id === 'string'
          && Object.hasOwn(model, 'reasoningEfforts')) byId.set(model.id, model.reasoningEfforts)
      }
      let changed = false
      const next = models.map((model) => {
        if (model === null || typeof model !== 'object' || typeof model.id !== 'string') return model
        if (filledIds.has(model.id)) return model
        const efforts = byId.get(model.id)
        if (efforts === undefined) return model
        if (JSON.stringify(model.reasoningEfforts) === JSON.stringify(efforts)) return model
        filledIds.add(model.id)
        changed = true
        return { ...model, reasoningEfforts: efforts }
      })
      return { models: changed ? next : models, changed }
    }

    /**
     * DSH 0.4's provider editor still has no slot inside its body. Keep the official
     * provider-card slot only as an invisible anchor, and mount the extension
     * into the native editor DOM while that editor is actually open. Closed
     * provider rows stay visually identical to a profile without this plugin.
     */
    function createEditorBridge({ manager, t }) {
      const mounted = new Map()
      const autofillState = new Map()
      let disposed = false
      let scheduled = false
      let observer
      let stopNotices = () => {}
      let toast
      let toastTimer

      const showToast = (text, failed = true) => {
        if (toast === undefined) {
          toast = document.createElement('div')
          toast.className = 'dsh-mrs-toast'
          toast.setAttribute('role', 'alert')
          document.body.appendChild(toast)
        }
        toast.classList.toggle('dsh-mrs-toast-error', failed)
        toast.textContent = text
        clearTimeout(toastTimer)
        toastTimer = setTimeout(() => { toast?.remove(); toast = undefined }, 5000)
      }

      const scheduleAutofill = (editorRoot) => {
        if (disposed || !editorRoot.isConnected) return
        if (editorRoot.querySelector('[data-row-key]') === null) return
        let state = autofillState.get(editorRoot)
        if (state === undefined) {
          state = { timer: undefined, inFlight: false, pending: false, signature: undefined, filled: new Set() }
          autofillState.set(editorRoot, state)
        }
        if (state.timer !== undefined || state.inFlight) {
          state.pending = true
          return
        }
        state.timer = setTimeout(() => {
          state.timer = undefined
          void runAutofill(editorRoot, state)
        }, 120)
      }

      const runAutofill = async (editorRoot, state) => {
        if (state.inFlight) {
          state.pending = true
          return
        }
        if (disposed || !editorRoot.isConnected) return
        state.pending = false
        const native = findNativeModelEditor(editorRoot)
        if (native === undefined || native.disabled) return
        const baseModels = native.models
        const baseSignature = JSON.stringify(baseModels)
        if (baseSignature === state.signature) return
        const context = resolveEditorContext(editorRoot)
        if (context === undefined || typeof manager.enrichModels !== 'function') return
        state.inFlight = true
        try {
          const providerId = context.mode === 'create' ? NEW_DRAFT_KEY : context.providerId
          let previousModels
          if (context.mode === 'edit') {
            await manager.ensure().catch(() => {})
            const namespace = findNamespace(manager.current(), PI_AI_NAMESPACE)
            const provider = objectOf(objectOf(namespace?.value).providers)[context.providerId]
            if (Array.isArray(provider?.models)) previousModels = provider.models
          }
          const result = await manager.enrichModels(providerId, baseModels, previousModels)
          if (result === undefined || !Array.isArray(result.models)) return
          const current = findNativeModelEditor(editorRoot)
          if (current === undefined || current.disabled || JSON.stringify(current.models) !== baseSignature) {
            state.pending = true
            return
          }
          const applied = applyReasoningAutofill(baseModels, result.models, state.filled)
          if (!applied.changed) {
            state.signature = baseSignature
            return
          }
          state.signature = JSON.stringify(applied.models)
          current.onChange(applied.models)
        } catch {
          // Model metadata is optional; the native editor keeps working without it.
        } finally {
          state.inFlight = false
          if (state.pending) {
            state.pending = false
            scheduleAutofill(editorRoot)
          }
        }
      }

      const scan = () => {
        scheduled = false
        if (disposed) return
        for (const [editorRoot, record] of mounted) {
          if (editorRoot.isConnected && record.host.isConnected) continue
          const state = autofillState.get(editorRoot)
          if (state?.timer !== undefined) clearTimeout(state.timer)
          autofillState.delete(editorRoot)
          manager.completeNativeSave(editorRoot)
          record.root.unmount()
          record.host.remove()
          mounted.delete(editorRoot)
        }
        for (const candidate of document.querySelectorAll('[class*="_editor"]')) {
          if (!hasClassSuffix(candidate, 'editor') || !candidate.isConnected) continue
          if (mounted.has(candidate)) continue
          const footer = directChildWithClass(candidate, 'editorFooter')
          if (footer === undefined) continue
          const context = resolveEditorContext(candidate)
          if (context === undefined) continue
          const host = document.createElement('div')
          host.className = 'dsh-mrs-editor-host'
          host.dataset.dshMrsEditorHost = ''
          host.dataset.dshMrsProvider = context.providerId ?? ''
          candidate.insertBefore(host, footer)
          const root = createRoot(host)
          mounted.set(candidate, { host, root, providerId: context.providerId, mode: context.mode })
          root.render(h(ProviderExtensionEditor, {
            mode: context.mode,
            providerId: context.providerId,
            editorRoot: candidate,
            manager,
            t,
          }))
        }
        for (const editorRoot of mounted.keys()) scheduleAutofill(editorRoot)
      }

      const schedule = () => {
        if (scheduled || disposed) return
        scheduled = true
        queueMicrotask(scan)
      }

      const onClick = (event) => {
        const button = event.target?.closest?.('button')
        for (const pending of manager.pendingEntries()) {
          if (pending.handled || pending.inFlight) continue
          if (button === null || button === undefined || button !== pending.submitButton) manager.clearPending(pending)
        }
        if (button === null || button === undefined) return
        if (!SUBMIT_LABELS.has(String(button.textContent ?? '').trim())) return
        if (button.closest('[data-dsh-mrs-editor-host]') !== null) return
        const editorRoot = findEditorRoot(button)
        if (editorRoot === undefined || !editorRoot.isConnected) return
        const context = resolveEditorContext(editorRoot)
        if (context === undefined) return
        let providerId = context.providerId
        if (context.mode === 'create') {
          const route = String(editorRoot.querySelector('input[placeholder="acme-gateway"]')?.value ?? '').trim()
          if (route.length === 0) return
          providerId = route
        }
        const draft = manager.getEditorDraft(context.key)
        if (draft === undefined) return
        const nativeApi = readNativeApi(editorRoot)
        const snapshot = { ...draft, ...(nativeApi === undefined ? {} : { api: nativeApi }) }
        const nativeRetry = findNativeRetryEditor(editorRoot)
        if (nativeRetry !== undefined) {
          const policy = objectOf(nativeRetry.policy)
          const keys = Object.keys(policy)
          snapshot.retryMode = typeof policy.mode === 'string'
            ? policy.mode
            : typeof nativeRetry.defaults.mode === 'string' ? nativeRetry.defaults.mode : snapshot.retryMode
          snapshot.retryUserPolicy = keys.length > 0
          snapshot.retryCustomized = keys.some(key => key !== 'mode' && key !== 'maxRetries')
        }
        if (validateHeaderDraft(snapshot) !== undefined
          || validateRpmDraft(snapshot) !== undefined
          || validateRetryDraft(snapshot) !== undefined) {
          event.preventDefault()
          event.stopImmediatePropagation()
          event.stopPropagation()
          const error = editorRoot.querySelector('[data-dsh-mrs-editor-host] .dsh-mrs-error')
          if (typeof error?.scrollIntoView === 'function') error.scrollIntoView({ block: 'nearest' })
          return
        }
        manager.armNativeSave({
          editorRoot,
          providerId,
          draft: snapshot,
          kind: context.mode,
          submitButton: button,
        })
      }

      function start() {
        if (disposed) return () => {}
        observer = new MutationObserver(schedule)
        observer.observe(document.body, { childList: true, subtree: true })
        document.addEventListener('click', onClick, true)
        stopNotices = manager.subscribeNotices((notice) => {
          if (notice.kind === 'saveFailed') showToast(`${t('saveFailed')}: ${notice.message}`, true)
          if (notice.kind === 'modelsAutoFilled') {
            const details = notice.filled.map(item => `${item.id} (${item.fields.join(', ')})`).join('; ')
            showToast(t('modelsAutoFilled').replace('{count}', String(notice.filled.length)).replace('{details}', details), false)
          }
        })
        scan()
        return () => {
          if (disposed) return
          disposed = true
          observer?.disconnect()
          document.removeEventListener('click', onClick, true)
          stopNotices()
          stopNotices = () => {}
          for (const [editorRoot, record] of mounted) {
            manager.completeNativeSave(editorRoot)
            record.root.unmount()
            record.host.remove()
          }
          mounted.clear()
          for (const state of autofillState.values()) {
            if (state.timer !== undefined) clearTimeout(state.timer)
          }
          autofillState.clear()
          clearTimeout(toastTimer)
          toast?.remove()
          toast = undefined
        }
      }

      return { start }
    }

    /**
     * Settings cache + writes + the provider draft registry shared by the two
     * slot components and the discovery wrapper. All state is scoped to one
     * plugin apply and released by start()'s disposer.
     */
    function createManager({ remote, connection, writeState = { internal: 0 } }) {
      const listeners = new Set()
      const noticeListeners = new Set()
      const drafts = new Map()
      const editors = new Map()
      const pendingNative = new Map()
      let view
      let loading
      let started = false
      let stopEvents = () => {}
      let stopDiscovery = () => {}
      let stopWrites = () => {}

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

      const subscribeNotices = listener => {
        noticeListeners.add(listener)
        return () => noticeListeners.delete(listener)
      }

      const notify = notice => {
        for (const listener of [...noticeListeners]) {
          try { listener(notice) } catch { /* a failed notice must not break a save */ }
        }
      }

      const registerDraft = (id, getHeaders) => {
        drafts.set(id, getHeaders)
        return () => {
          if (drafts.get(id) === getHeaders) drafts.delete(id)
        }
      }

      const registerEditor = (id, getDraft) => {
        editors.set(id, getDraft)
        return () => {
          if (editors.get(id) === getDraft) editors.delete(id)
        }
      }

      const getEditorDraft = id => editors.get(id)?.()
      const pendingEntries = () => [...pendingNative.values()]
      const pendingForProvider = providerId => typeof providerId === 'string'
        ? [...pendingNative.values()].find(pending => !pending.handled && pending.providerId === providerId)
        : undefined

      const removePending = (pending) => {
        for (const [editorRoot, value] of pendingNative) {
          if (value === pending) pendingNative.delete(editorRoot)
        }
      }

      const clearPending = (pending) => {
        if (pending === undefined) return
        if (pending.timer !== undefined) clearTimeout(pending.timer)
        pending.timer = undefined
        removePending(pending)
      }

      const flushNativeSave = async (pending, providerId) => {
        if (pending === undefined || pending.handled) return
        pending.handled = true
        if (pending.timer !== undefined) clearTimeout(pending.timer)
        pending.timer = undefined
        try {
          await update(PI_AI_NAMESPACE, () => extensionOps({ ...pending.draft, id: providerId }))
          await update(SETTINGS_NAMESPACE, () => rpmOps(providerId, pending.draft))
        } catch (error) {
          notify({ kind: 'saveFailed', message: messageOf(error) })
        } finally {
          removePending(pending)
        }
      }

      const armNativeSave = ({ editorRoot, providerId, draft, kind, submitButton }) => {
        const previous = pendingNative.get(editorRoot)
        if (previous?.timer !== undefined) clearTimeout(previous.timer)
        const pending = {
          editorRoot, providerId, draft, kind, submitButton,
          handled: false, inFlight: false, timer: undefined,
        }
        pending.timer = setTimeout(() => {
          pending.timer = undefined
          if (!pending.handled && !pending.inFlight) clearPending(pending)
        }, 1000)
        pendingNative.set(editorRoot, pending)
        return pending
      }

      const completeNativeSave = (editorRoot) => {
        const pending = pendingNative.get(editorRoot)
        if (pending === undefined) return
        if (pending.timer !== undefined) clearTimeout(pending.timer)
        pending.timer = undefined
        if (pending.inFlight) return
        pendingNative.delete(editorRoot)
        if (pending.handled || pending.kind !== 'edit') return
        // The native editor called no settings write (for example only our
        // extension changed). Its Save closed the editor, so commit now.
        void flushNativeSave(pending, pending.providerId)
      }

      const update = async (ns, buildOps) => {
        let lastError
        for (let attempt = 0; attempt < 3; attempt += 1) {
          const current = await refresh()
          const namespace = findNamespace(current, ns)
          if (namespace === undefined) throw new Error(`settings namespace "${ns}" is unavailable`)
          if (typeof remote?.settings?.mutate !== 'function') throw new Error('settings mutate unavailable')
          let responsePromise
          writeState.internal += 1
          try {
            responsePromise = remote.settings.mutate(ns, buildOps(namespace), namespace.revision)
          } finally {
            writeState.internal -= 1
          }
          const response = await responsePromise
          if (response?.ok) {
            await refresh()
            return response.value
          }
          lastError = response?.error ?? { message: 'save failed' }
          if ((lastError.code !== 'settings-conflict' && lastError.code !== 'settings/conflict') || attempt === 2) break
        }
        throw new Error(lastError?.message || 'save failed')
      }

      const callRemote = async (method, args) => {
        if (typeof connection?.rpc?.call !== 'function') return undefined
        const response = await connection.rpc.call('/api', `${REMOTE_NAMESPACE}/${method}`, { args })
        return response?.ok ? response.value : undefined
      }

      const getRpmStatus = async providerId => (await callRemote('getRpmStatus', { providerId })) ?? undefined

      const enrichModels = async (providerId, models, previousModels) =>
        callRemote('enrichModels', {
          providerId, models,
          ...(previousModels === undefined ? {} : { previousModels }),
        })

      const enrichProviderOps = async (ops) => {
        if (!Array.isArray(ops) || typeof connection?.rpc?.call !== 'function') return { ops, filled: [] }
        let providerId = ''
        let models
        let shape
        for (const op of ops) {
          if (op?.op !== 'set' || !Array.isArray(op.path)) continue
          if (op.path.length === 2 && op.path[0] === 'providers' && typeof op.path[1] === 'string'
            && Array.isArray(op.value?.models)) {
            providerId = op.path[1]
            models = op.value.models
            shape = 'provider'
            break
          }
          if (op.path.length === 3 && op.path[0] === 'providers' && op.path[2] === 'models'
            && typeof op.path[1] === 'string' && Array.isArray(op.value)) {
            providerId = op.path[1]
            models = op.value
            shape = 'models'
            break
          }
        }
        if (!providerId || !Array.isArray(models)) return { ops, filled: [] }
        const savedProvider = objectOf(objectOf(findNamespace(view, PI_AI_NAMESPACE)?.value).providers)[providerId]
        const previousModels = Array.isArray(savedProvider?.models) ? savedProvider.models : undefined
        const result = await callRemote('enrichModels', {
          providerId, models, ...(previousModels === undefined ? {} : { previousModels }),
        })
        if (!result || !Array.isArray(result.models)) return { ops, filled: [] }
        const nextOps = ops.map((op) => {
          if (shape === 'provider' && op.op === 'set' && op.path?.length === 2
            && op.path[0] === 'providers' && op.path[1] === providerId) {
            return { ...op, value: { ...op.value, models: result.models } }
          }
          if (shape === 'models' && op.op === 'set' && op.path?.length === 3
            && op.path[0] === 'providers' && op.path[1] === providerId && op.path[2] === 'models') {
            return { ...op, value: result.models }
          }
          return op
        })
        return { ops: nextOps, filled: Array.isArray(result.filled) ? result.filled : [] }
      }

      const api = {
        start, ensure, refresh, subscribe, subscribeNotices, update,
        registerDraft, registerEditor, getEditorDraft,
        getRpmStatus, enrichModels, enrichProviderOps, notify,
        pendingEntries, pendingForProvider, armNativeSave, completeNativeSave, flushNativeSave, clearPending,
        current: () => view,
        drafts, editors,
      }

      function start() {
        if (started) return () => {}
        started = true
        stopEvents = typeof remote?.$on === 'function'
          ? remote.$on('settings/document-updated', (ns) => {
              if (ns === PI_AI_NAMESPACE || ns === SETTINGS_NAMESPACE) void refresh().catch(() => {})
            })
          : () => {}
        stopDiscovery = installDiscoveryBridge({ remote, connection, drafts })
        stopWrites = installSettingsWriteBridge({ remote, manager: api, writeState })
        void ensure().catch(() => {})
        return () => {
          if (!started) return
          started = false
          stopEvents()
          stopEvents = () => {}
          stopDiscovery()
          stopDiscovery = () => {}
          stopWrites()
          stopWrites = () => {}
          for (const pending of pendingNative.values()) {
            if (pending.timer !== undefined) clearTimeout(pending.timer)
          }
          pendingNative.clear()
          listeners.clear()
          noticeListeners.clear()
          drafts.clear()
          editors.clear()
          view = undefined
          loading = undefined
        }
      }

      return api
    }

    function installStyles() {
      const style = document.createElement('style')
      style.dataset.plugin = 'dsh-custom-provider-tweak'
      style.textContent = `
        .dsh-mrs-anchor{display:none!important}
        .dsh-mrs-editor-host{container-name:dsh-mrs;container-type:inline-size;display:flex;flex-direction:column;gap:12px;padding-top:12px;border-top:0.5px solid var(--dsw-alias-border-l2)}
        .dsh-mrs-provider-section{display:flex;flex-direction:column;gap:12px;color:var(--dsw-alias-label-primary)}
        .dsh-mrs-fold-head{display:flex;align-items:center;gap:4px 8px;min-height:28px}
        .dsh-mrs-fold-toggle{display:inline-flex;align-items:center;gap:2px;margin-left:-4px;padding:2px 2px 2px 4px;border:none;border-radius:var(--dsw-radius-sm);background:transparent;font:inherit;font-size:13px;line-height:20px;font-weight:500;color:var(--dsw-alias-label-primary);cursor:pointer}
        .dsh-mrs-fold-toggle:hover{background:var(--dsw-alias-interactive-bg-hover)}
        .dsh-mrs-fold-toggle:focus-visible{outline:none;box-shadow:0 0 0 2px var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary))}
        .dsh-mrs-chevron{flex:none;width:5px;height:5px;margin-left:4px;border-right:1.5px solid currentColor;border-bottom:1.5px solid currentColor;transform:rotate(-45deg) translate(-1px,-1px);transition:transform 120ms ease}
        .dsh-mrs-fold-toggle[aria-expanded='true'] .dsh-mrs-chevron{transform:rotate(45deg) translate(-1px,-1px)}
        .dsh-mrs-fold-body{display:flex;flex-direction:column;gap:12px}
        .dsh-mrs-fold-body[hidden]{display:none}
        .dsh-mrs-global-card{box-sizing:border-box;display:flex;flex-direction:column;gap:16px;margin:0;padding:12px 14px;border:0.5px solid var(--dsw-alias-settings-card-stroke);border-radius:var(--dsw-radius-xl);background:var(--dsw-alias-settings-card-fill);color:var(--dsw-alias-label-primary);container-name:dsh-mrs;container-type:inline-size}
        .dsh-mrs-global-card h3{margin:0;font-size:14px;line-height:22px;font-weight:500;color:var(--dsw-alias-label-primary)}
        .dsh-mrs-subhead{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:12px;line-height:18px;font-weight:500;color:var(--dsw-alias-label-secondary)}
        .dsh-mrs-field{display:flex;flex-direction:column;gap:6px;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px;font-weight:500}
        .dsh-mrs-field input,.dsh-mrs-field select,.dsh-mrs-header-row input{box-sizing:border-box;width:100%;height:32px;padding:0 10px;border:0.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-md);background-color:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font-family:inherit;font-size:14px;line-height:22px;font-weight:400;letter-spacing:0}
        .dsh-mrs-field select{appearance:none;padding-right:32px;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12' fill='none'%3E%3Cpath d='M3 4.5L6 7.5L9 4.5' stroke='%2381858C' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 12px center;background-size:12px 12px;cursor:pointer}
        .dsh-mrs-field input:focus,.dsh-mrs-field select:focus,.dsh-mrs-header-row input:focus{outline:none;border-color:var(--dsw-alias-state-business-primary)}
        .dsh-mrs-field input::placeholder,.dsh-mrs-header-row input::placeholder{color:var(--dsw-alias-label-tertiary);opacity:1}
        .dsh-mrs-field input:disabled,.dsh-mrs-field select:disabled,.dsh-mrs-header-row input:disabled{opacity:0.6;cursor:default}
        .dsh-mrs-user-agent-controls{display:grid;grid-template-columns:minmax(0,1fr) minmax(110px,180px);gap:8px}
        .dsh-mrs-user-agent-controls select{width:100%;max-width:none}
        .dsh-mrs-header-list{display:flex;flex-direction:column;gap:6px}
        .dsh-mrs-header-row{display:grid;grid-template-columns:minmax(120px,.7fr) minmax(160px,1.3fr) 28px;gap:6px;align-items:center}
        .dsh-mrs-rpm-block{display:flex;flex-direction:column;gap:8px}
        .dsh-mrs-retry-block{display:flex;flex-direction:column;gap:8px}
        .dsh-mrs-route-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px}
        .dsh-mrs-compat-check{display:flex;align-items:flex-start;gap:8px;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px;font-weight:400}
        .dsh-mrs-compat-check input{flex:none;width:16px;height:16px;margin:1px 0 0;accent-color:var(--dsw-alias-button-primary-fill)}
        .dsh-mrs-compat-check span{display:flex;flex-direction:column;gap:2px}
        .dsh-mrs-compat-check strong{font-size:12px;line-height:18px;font-weight:500;color:var(--dsw-alias-label-primary)}
        .dsh-mrs-compat-check small{font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}
        .dsh-mrs-actions{display:flex;justify-content:flex-end;align-items:center;gap:10px;padding-top:2px}
        .dsh-mrs-add-button{box-sizing:border-box;display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 10px;border:0.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-md);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;line-height:18px;cursor:pointer}
        .dsh-mrs-add-button:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}
        .dsh-mrs-add-button:disabled{opacity:0.4;cursor:default}
        .dsh-mrs-primary-button{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;height:36px;padding:0 14px;border:none;border-radius:var(--dsw-radius-md);background:var(--dsw-alias-button-primary-fill);color:var(--dsw-alias-label-primary-foreground);font:inherit;font-size:14px;line-height:22px;cursor:pointer}
        .dsh-mrs-primary-button:hover:not(:disabled){background:var(--dsw-alias-button-primary-hover)}
        .dsh-mrs-primary-button:disabled{opacity:0.4;cursor:default}
        .dsh-mrs-icon-button{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;padding:0;border:none;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-tertiary);font:inherit;font-size:18px;line-height:1;cursor:pointer}
        .dsh-mrs-icon-button:hover:not(:disabled){color:var(--dsw-alias-state-error-primary);background:var(--dsw-alias-interactive-bg-hover-danger)}
        .dsh-mrs-icon-button:disabled{opacity:0.4;cursor:default}
        .dsh-mrs-error,.dsh-mrs-muted{margin:0;font-size:12px;line-height:18px}
        .dsh-mrs-error{color:var(--dsw-alias-state-error-primary)}
        .dsh-mrs-muted{color:var(--dsw-alias-label-tertiary)}
        .dsh-mrs-status{font-size:12px;line-height:18px;color:var(--dsw-alias-state-success-primary)}
        .dsh-mrs-toast{position:fixed;z-index:10000;right:20px;bottom:20px;max-width:min(420px,calc(100vw - 40px));padding:10px 14px;border:0.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-toast-bg);color:var(--dsw-alias-toast-label);box-shadow:0 8px 24px rgba(0,0,0,.18);font-size:13px;line-height:20px}
        .dsh-mrs-toast-error{border-color:var(--dsw-alias-state-error-primary)}
        @container dsh-mrs (max-width:480px){.dsh-mrs-header-row{grid-template-columns:1fr 28px}.dsh-mrs-header-row input:nth-child(2){grid-column:1/2}.dsh-mrs-header-row button{grid-column:2;grid-row:1/3}}
        @media (prefers-reduced-motion:reduce){.dsh-mrs-chevron{transition:none}}
      `
      document.head.appendChild(style)
      return () => style.remove()
    }

    const inject = ['slots', 'locale', 'connection', 'remote', 'remote:llm', 'remote:settings']

    function apply(ctx) {
      const locale = ctx.get?.('locale') ?? ctx.locale
      const remote = ctx.get?.('remote') ?? ctx.remote
      const connection = ctx.get?.('connection') ?? ctx.connection
      const t = locale.bind(LOCALE_NAMESPACE)
      ctx.effect(() => locale.register(LOCALE_NAMESPACE, { zh, en }), 'dsh-custom-provider-tweak: locale')
      ctx.effect(() => installStyles(), 'dsh-custom-provider-tweak: styles')
      const writeState = { internal: 0 }
      const manager = createManager({ remote, connection, writeState })
      const editorBridge = createEditorBridge({ manager, t })
      ctx.slots.inject('settings.models.provider-card', () => ctx.slots.register({
        name: 'settings.models.provider-card', key: PROVIDER_KEY,
      }, props => h(ProviderExtension, props)))
      ctx.slots.inject('settings.models.footer', () => ctx.slots.register({
        name: 'settings.models.footer', id: FOOTER_ID, order: 100,
      }, () => h(GlobalHeadersPanel, { manager, t })))
      ctx.effect(() => manager.start(), 'dsh-custom-provider-tweak: models integration')
      ctx.effect(() => editorBridge.start(), 'dsh-custom-provider-tweak: editor integration')
    }

    exports.apply = apply
    exports.inject = inject
    exports.__test = {
      FOOTER_ID,
      PROVIDER_KEY,
      SETTINGS_NAMESPACE,
      PI_AI_NAMESPACE,
      REMOTE_NAMESPACE,
      THINKING_FORMATS,
      NEW_DRAFT_KEY,
      createManager,
      createEditorBridge,
      installDiscoveryBridge,
      installSettingsWriteBridge,
      installStyles,
      providerIdForOps,
      resolveEditorContext,
      findNativeModelEditor,
      findNativeRetryEditor,
      applyReasoningAutofill,
      hasClassSuffix,
      findEditorRoot,
      findNativeProtocolSelect,
      readNativeApi,
      providerDraft,
      extensionOps,
      globalOps,
      headerState,
      globalHeaderDraft,
      buildHeaders,
      buildGlobalHeaders,
      validateHeaderDraft,
      rpmDraft,
      validateRpmDraft,
      validateRetryDraft,
      rpmOps,
      rpmStatusLine,
      HeaderFields,
      ProviderExtension,
      ProviderExtensionEditor,
      GlobalHeadersPanel,
      userAgentPresets: USER_AGENT_PRESETS,
    }
    return module.exports
  },
})
