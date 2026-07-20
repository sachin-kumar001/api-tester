import { useState } from 'react'
import CodeGenerator from '../components/CodeGenerator'
import DocGenerator from '../components/DocGenerator'
import KeyValueEditor from '../components/KeyValueEditor'
import {
  buildHttpErrorInfo,
  friendlyNetworkError,
  getIncompleteUrlError,
  isCompleteApiUrl,
  validateRequestBodyJson,
} from '../utils/apiErrors'
import { getResponseCookies } from '../utils/responseCookies'
import './ApiTesterPage.css'

const HTTP_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS']
const METHODS_WITH_BODY = ['POST', 'PUT', 'PATCH', 'DELETE']
const RESPONSE_TABS = ['body', 'headers', 'cookies']
const EMPTY_ROW = { key: '', value: '', enabled: true }

function buildUrl(baseUrl, params) {
  const url = new URL(baseUrl)
  params
    .filter((p) => p.enabled && p.key.trim())
    .forEach((p) => url.searchParams.set(p.key.trim(), p.value))
  return url.toString()
}

function rowsToObject(rows) {
  return rows
    .filter((r) => r.enabled && r.key.trim())
    .reduce((acc, r) => {
      acc[r.key.trim()] = r.value
      return acc
    }, {})
}

function formatJson(text) {
  const validation = validateRequestBodyJson(text)
  if (!validation.valid) return null
  return JSON.stringify(JSON.parse(text.trim()), null, 2)
}

function ApiTesterPage() {
  const [method, setMethod] = useState('GET')
  const [url, setUrl] = useState('')
  const [params, setParams] = useState([{ ...EMPTY_ROW }])
  const [headers, setHeaders] = useState([
    { key: 'Content-Type', value: 'application/json', enabled: true },
    { ...EMPTY_ROW },
  ])
  const [body, setBody] = useState('')
  const [bodyJsonError, setBodyJsonError] = useState(null)
  const [activeTab, setActiveTab] = useState('params')
  const [loading, setLoading] = useState(false)
  const [response, setResponse] = useState(null)
  const [errorInfo, setErrorInfo] = useState(null)
  const [lastSuccessfulRequest, setLastSuccessfulRequest] = useState(null)
  const [responseActiveTab, setResponseActiveTab] = useState('body')

  const handleBodyChange = (value) => {
    setBody(value)
    if (bodyJsonError) setBodyJsonError(null)
  }

  const handleFormatJson = () => {
    if (!body.trim()) return

    const validation = validateRequestBodyJson(body)
    if (!validation.valid) {
      setBodyJsonError(validation.error)
      return
    }

    setBodyJsonError(null)
    setBody(formatJson(body))
  }

  const sendRequest = async () => {
    if (!url.trim()) {
      setErrorInfo({
        title: 'Missing URL',
        summary: 'Please enter an API URL before sending the request.',
      })
      return
    }

    if (!isCompleteApiUrl(url)) {
      setErrorInfo(getIncompleteUrlError())
      return
    }

    if (METHODS_WITH_BODY.includes(method) && body.trim()) {
      const bodyValidation = validateRequestBodyJson(body)
      if (!bodyValidation.valid) {
        setBodyJsonError(bodyValidation.error)
        setActiveTab('body')
        return
      }
    }

    setLoading(true)
    setErrorInfo(null)
    setResponse(null)
    setLastSuccessfulRequest(null)
    setBodyJsonError(null)

    const start = performance.now()

    try {
      const requestUrl = buildUrl(url.trim(), params)
      const requestHeaders = rowsToObject(headers)

      const options = {
        method,
        headers: requestHeaders,
      }

      if (METHODS_WITH_BODY.includes(method) && body.trim()) {
        options.body = body
      }

      const res = await fetch(requestUrl, options)
      const elapsed = Math.round(performance.now() - start)

      const responseHeaders = {}
      res.headers.forEach((value, key) => {
        responseHeaders[key] = value
      })

      const rawText = await res.text()
      let parsedJson = null
      let responseBody = rawText

      try {
        parsedJson = JSON.parse(rawText)
        responseBody = JSON.stringify(parsedJson, null, 2)
      } catch {
        // keep raw text body
      }

      setResponse({
        status: res.status,
        statusText: res.statusText,
        headers: responseHeaders,
        body: responseBody,
        cookies: getResponseCookies(responseHeaders, res.headers),
        time: elapsed,
        size: new Blob([responseBody]).size,
      })
      setResponseActiveTab('body')

      if (res.ok) {
        setLastSuccessfulRequest({
          method,
          url: requestUrl,
          headers: requestHeaders,
          body: METHODS_WITH_BODY.includes(method) && body.trim() ? body : null,
        })
      }

      if (!res.ok) {
        setErrorInfo(buildHttpErrorInfo(res.status, res.statusText, rawText, parsedJson))
      }
    } catch (err) {
      setErrorInfo(friendlyNetworkError(err))
    } finally {
      setLoading(false)
    }
  }

  const statusClass = response
    ? response.status >= 200 && response.status < 300
      ? 'status-success'
      : response.status >= 400
        ? 'status-error'
        : 'status-info'
    : ''

  return (
    <div className="api-tester">
      <header className="page-header">
        <div className="page-brand">
          <span className="page-logo">⚡</span>
          <h1>API Tester</h1>
        </div>
        <p className="page-subtitle">Send HTTP requests and inspect responses</p>
      </header>

      <section className="request-bar">
        <select
          className="method-select"
          value={method}
          onChange={(e) => setMethod(e.target.value)}
          aria-label="HTTP method"
        >
          {HTTP_METHODS.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
        <input
          className="url-input"
          type="url"
          placeholder="https://api.example.com/endpoint"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && sendRequest()}
          required
        />
        <button
          type="button"
          className="send-btn"
          onClick={sendRequest}
          disabled={loading}
        >
          {loading ? 'Sending…' : 'Send'}
        </button>
      </section>

      <div className="request-panel">
        <div className="tabs">
          {['params', 'headers', 'body'].map((tab) => (
            <button
              key={tab}
              type="button"
              className={`tab ${activeTab === tab ? 'active' : ''}`}
              onClick={() => setActiveTab(tab)}
            >
              {tab === 'params' && 'Query Params'}
              {tab === 'headers' && 'Headers'}
              {tab === 'body' && 'Body'}
            </button>
          ))}
        </div>

        <div className="tab-content">
          {activeTab === 'params' && (
            <KeyValueEditor
              rows={params}
              onChange={setParams}
              keyPlaceholder="Parameter"
              valuePlaceholder="Value"
            />
          )}
          {activeTab === 'headers' && (
            <KeyValueEditor
              rows={headers}
              onChange={setHeaders}
              keyPlaceholder="Header"
              valuePlaceholder="Value"
            />
          )}
          {activeTab === 'body' && (
            <div className="body-editor">
              {METHODS_WITH_BODY.includes(method) ? (
                <>
                  <div className="body-toolbar">
                    <span className="body-type">JSON</span>
                    <button
                      type="button"
                      className="format-btn"
                      onClick={handleFormatJson}
                    >
                      Format JSON
                    </button>
                  </div>
                  <textarea
                    className={`body-textarea ${bodyJsonError ? 'body-textarea-invalid' : ''}`}
                    value={body}
                    onChange={(e) => handleBodyChange(e.target.value)}
                    placeholder='{"key": "value"}'
                    spellCheck={false}
                    aria-invalid={bodyJsonError ? true : undefined}
                    aria-describedby={bodyJsonError ? 'body-json-error' : undefined}
                  />
                  {bodyJsonError && (
                    <p id="body-json-error" className="body-json-error" role="alert">
                      <span className="body-json-error-label">Invalid JSON:</span> {bodyJsonError}
                    </p>
                  )}
                </>
              ) : (
                <p className="body-hint">
                  Request body is not typically used with <strong>{method}</strong> requests.
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      <section className="response-panel">
        <div className="response-header">
          <h2>Response</h2>
          {response && (
            <div className="response-meta">
              <span className={`status-badge ${statusClass}`}>
                {response.status} {response.statusText}
              </span>
              <span className="meta-item">{response.time} ms</span>
              <span className="meta-item">{response.size} B</span>
            </div>
          )}
        </div>

        {errorInfo && (
          <div className="error-box" role="alert">
            <p className="error-title">{errorInfo.title}</p>
            <p className="error-summary">{errorInfo.summary}</p>
            {errorInfo.detail && (
              <p className="error-detail">
                <span className="error-detail-label">Server message:</span> {errorInfo.detail}
              </p>
            )}
            {errorInfo.hint && <p className="error-hint">{errorInfo.hint}</p>}
          </div>
        )}

        {!errorInfo && !response && !loading && (
          <div className="empty-state">
            Enter a URL and click Send to see the response here.
          </div>
        )}

        {loading && (
          <div className="empty-state loading-state">Waiting for response…</div>
        )}

        {response && (
          <div className="response-body">
            <div className="response-tabs">
              {RESPONSE_TABS.map((tab) => (
                <button
                  key={tab}
                  type="button"
                  className={`response-tab ${responseActiveTab === tab ? 'active' : ''}`}
                  onClick={() => setResponseActiveTab(tab)}
                >
                  {tab === 'body' && 'Body'}
                  {tab === 'headers' && `Headers (${Object.keys(response.headers).length})`}
                  {tab === 'cookies' && `Cookies (${response.cookies.length})`}
                </button>
              ))}
            </div>

            <div className="response-tab-content">
              {responseActiveTab === 'body' && (
                <pre className="response-pre">{response.body || '(empty)'}</pre>
              )}

              {responseActiveTab === 'headers' && (
                Object.keys(response.headers).length > 0 ? (
                  <table className="response-table">
                    <thead>
                      <tr>
                        <th>Key</th>
                        <th>Value</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(response.headers).map(([key, value]) => (
                        <tr key={key}>
                          <td>{key}</td>
                          <td>{value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p className="response-tab-empty">No response headers.</p>
                )
              )}

              {responseActiveTab === 'cookies' && (
                response.cookies.length > 0 ? (
                  <table className="response-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Value</th>
                        <th>Domain</th>
                        <th>Path</th>
                      </tr>
                    </thead>
                    <tbody>
                      {response.cookies.map((cookie) => (
                        <tr key={`${cookie.name}-${cookie.raw}`}>
                          <td>{cookie.name}</td>
                          <td>{cookie.value}</td>
                          <td>{cookie.domain}</td>
                          <td>{cookie.path}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p className="response-tab-empty">
                    No cookies in this response. Browsers may hide Set-Cookie headers from
                    cross-origin requests.
                  </p>
                )
              )}
            </div>

            <CodeGenerator request={lastSuccessfulRequest} />
            <DocGenerator request={lastSuccessfulRequest} response={response} />
          </div>
        )}
      </section>
    </div>
  )
}

export default ApiTesterPage
