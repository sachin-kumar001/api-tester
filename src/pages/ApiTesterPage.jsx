import { useState, useEffect } from 'react'
import CodeGenerator from '../components/CodeGenerator'
import DocGenerator from '../components/DocGenerator'
import KeyValueEditor from '../components/KeyValueEditor'
import { useWorkspace } from '../context/WorkspaceContext'
import {
  buildHttpErrorInfo,
  friendlyNetworkError,
  getIncompleteUrlError,
  isCompleteApiUrl,
  validateRequestBodyJson,
} from '../utils/apiErrors'
import { getResponseCookies } from '../utils/responseCookies'
import './ApiTesterPage.css'
import './ApiTesterWorkspace.css'

const HTTP_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS']
const METHODS_WITH_BODY = ['POST', 'PUT', 'PATCH', 'DELETE']
const RESPONSE_TABS = ['body', 'headers', 'cookies']
const EMPTY_ROW = { key: '', value: '', enabled: true }

function buildUrl(baseUrl, params) {
  try {
    const url = new URL(baseUrl)
    params
      .filter((p) => p.enabled && p.key.trim())
      .forEach((p) => url.searchParams.set(p.key.trim(), p.value))
    return url.toString()
  } catch {
    return baseUrl
  }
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
  const [isSavedVisual, setIsSavedVisual] = useState(false)

  const {
    workspaces,
    activeWorkspace,
    setActiveWorkspace,
    activeRequest,
    setActiveRequest,
    createWorkspace,
    updateWorkspace,
    deleteWorkspace,
    saveRequest,
    deleteRequest,
    resetActiveRequest,
  } = useWorkspace()

  // Modal States
  const [saveModalOpen, setSaveModalOpen] = useState(false)
  const [saveName, setSaveName] = useState('')
  const [saveDesc, setSaveDesc] = useState('')

  const [createWorkspaceModalOpen, setCreateWorkspaceModalOpen] = useState(false)
  const [newWorkspaceName, setNewWorkspaceName] = useState('')
  const [newWorkspaceDesc, setNewWorkspaceDesc] = useState('')

  const [editWorkspaceModalOpen, setEditWorkspaceModalOpen] = useState(false)
  const [editWorkspaceName, setEditWorkspaceName] = useState('')
  const [editWorkspaceDesc, setEditWorkspaceDesc] = useState('')

  // Sync state with selected activeRequest
  useEffect(() => {
    const timer = setTimeout(() => {
      if (activeRequest) {
        setMethod(activeRequest.method || 'GET')
        setUrl(activeRequest.url || '')
        setParams(
          activeRequest.params && activeRequest.params.length > 0
            ? activeRequest.params
            : [{ ...EMPTY_ROW }]
        )
        setHeaders(
          activeRequest.headers && activeRequest.headers.length > 0
            ? activeRequest.headers
            : [{ ...EMPTY_ROW }]
        )
        setBody(activeRequest.body || '')
      } else {
        setMethod('GET')
        setUrl('')
        setParams([{ ...EMPTY_ROW }])
        setHeaders([
          { key: 'Content-Type', value: 'application/json', enabled: true },
          { ...EMPTY_ROW },
        ])
        setBody('')
      }
      setResponse(null)
      setErrorInfo(null)
      setBodyJsonError(null)
    }, 0)

    return () => clearTimeout(timer)
  }, [activeRequest])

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

  const handleSaveClick = async () => {
    if (activeRequest) {
      const res = await saveRequest({
        name: activeRequest.name,
        method,
        url,
        headers,
        params,
        body,
        description: activeRequest.description,
      })
      if (res.success) {
        setIsSavedVisual(true)
        setTimeout(() => setIsSavedVisual(false), 2000)
      } else {
        alert(`Error saving request: ${res.error || 'Unknown error'}`)
      }
    } else {
      setSaveName('')
      setSaveDesc('')
      setSaveModalOpen(true)
    }
  }

  const handleSaveSubmit = async (e) => {
    e.preventDefault()
    if (!saveName.trim()) return

    const res = await saveRequest({
      name: saveName.trim(),
      method,
      url,
      headers,
      params,
      body,
      description: saveDesc.trim(),
    })

    if (res.success) {
      setSaveModalOpen(false)
    } else {
      alert(`Error saving request: ${res.error || 'Unknown error'}`)
    }
  }

  const handleCreateWorkspaceSubmit = async (e) => {
    e.preventDefault()
    if (!newWorkspaceName.trim()) return

    const res = await createWorkspace(newWorkspaceName.trim(), newWorkspaceDesc.trim())
    if (res.success) {
      setCreateWorkspaceModalOpen(false)
      setNewWorkspaceName('')
      setNewWorkspaceDesc('')
    } else {
      alert(`Error creating workspace: ${res.error || 'Unknown error'}`)
    }
  }

  const handleEditWorkspaceSubmit = async (e) => {
    e.preventDefault()
    if (!editWorkspaceName.trim()) return

    const res = await updateWorkspace(activeWorkspace.id, editWorkspaceName.trim(), editWorkspaceDesc.trim())
    if (res.success) {
      setEditWorkspaceModalOpen(false)
    } else {
      alert(`Error updating workspace: ${res.error || 'Unknown error'}`)
    }
  }

  const handleDeleteWorkspaceClick = async () => {
    if (!activeWorkspace) return
    if (window.confirm(`Are you sure you want to delete the workspace "${activeWorkspace.name}"? This will delete all saved requests inside it.`)) {
      const res = await deleteWorkspace(activeWorkspace.id)
      if (!res.success) {
        alert(`Error deleting workspace: ${res.error || 'Unknown error'}`)
      }
    }
  }

  const handleDeleteRequestClick = async (e, reqId, reqName) => {
    e.stopPropagation()
    if (window.confirm(`Are you sure you want to delete the saved request "${reqName}"?`)) {
      const res = await deleteRequest(reqId)
      if (!res.success) {
        alert(`Error deleting request: ${res.error || 'Unknown error'}`)
      }
    }
  }

  const handleEditWorkspaceClick = () => {
    if (!activeWorkspace) return
    setEditWorkspaceName(activeWorkspace.name)
    setEditWorkspaceDesc(activeWorkspace.description || '')
    setEditWorkspaceModalOpen(true)
  }

  const statusClass = response
    ? response.status >= 200 && response.status < 300
      ? 'status-success'
      : response.status >= 400
        ? 'status-error'
        : 'status-info'
    : ''

  return (
    <div className="workspace-layout">
      {/* Workspace Sidebar Panel */}
      <aside className="workspace-sidebar">
        <div className="workspace-sidebar-header">
          <div className="workspace-selector-container">
            <select
              className="workspace-select"
              value={activeWorkspace ? activeWorkspace.id : ''}
              onChange={(e) => {
                const selected = workspaces.find((w) => String(w.id) === e.target.value)
                if (selected) setActiveWorkspace(selected)
              }}
              aria-label="Select workspace"
            >
              {workspaces.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="icon-btn"
              title="Edit Workspace"
              onClick={handleEditWorkspaceClick}
              disabled={!activeWorkspace}
            >
              ⚙️
            </button>
            <button
              type="button"
              className="icon-btn danger-hover"
              title="Delete Workspace"
              onClick={handleDeleteWorkspaceClick}
              disabled={!activeWorkspace}
            >
              🗑️
            </button>
          </div>
          <div className="sidebar-actions">
            <button
              type="button"
              className="sidebar-btn"
              onClick={() => setCreateWorkspaceModalOpen(true)}
            >
              ➕ New Workspace
            </button>
            <button
              type="button"
              className="sidebar-btn"
              onClick={resetActiveRequest}
            >
              📄 New Request
            </button>
          </div>
        </div>

        <div className="requests-list-container">
          <div className="workspace-section-title">Saved Requests</div>
          {activeWorkspace && activeWorkspace.saved_requests && activeWorkspace.saved_requests.length > 0 ? (
            activeWorkspace.saved_requests.map((req) => (
              <div
                key={req.id}
                className={`request-item ${activeRequest && activeRequest.id === req.id ? 'active' : ''}`}
                onClick={() => setActiveRequest(req)}
              >
                <div className="request-item-info">
                  <span className={`method-badge method-${req.method}`}>
                    {req.method}
                  </span>
                  <span className="request-name" title={req.name}>
                    {req.name}
                  </span>
                </div>
                <button
                  type="button"
                  className="delete-req-btn"
                  title="Delete Request"
                  onClick={(e) => handleDeleteRequestClick(e, req.id, req.name)}
                >
                  ×
                </button>
              </div>
            ))
          ) : (
            <div className="workspace-empty-state">
              <span>No requests saved yet.</span>
              <button
                type="button"
                className="workspace-empty-btn"
                onClick={handleSaveClick}
              >
                Save Current Request
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Main Tester Panel Container */}
      <div className="tester-container">
        {activeRequest && (
          <div className="active-request-name-header">
            <span className="new-request-indicator">Saved: {activeRequest.name}</span>
          </div>
        )}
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
            <button
              type="button"
              className="send-btn save-btn"
              onClick={handleSaveClick}
              title="Save request to workspace"
            >
              {isSavedVisual ? 'Saved ✓' : 'Save'}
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
                  {!activeRequest && (
                    <button
                      type="button"
                      className="save-response-btn"
                      onClick={handleSaveClick}
                      style={{
                        padding: '4px 10px',
                        fontSize: '12px',
                        background: 'var(--accent-bg)',
                        color: 'var(--accent)',
                        border: '1px solid var(--accent-border)',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontWeight: '600',
                        marginLeft: '8px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        transition: 'all 0.2s'
                      }}
                      onMouseOver={(e) => {
                        e.currentTarget.style.background = 'var(--accent)';
                        e.currentTarget.style.color = '#fff';
                      }}
                      onMouseOut={(e) => {
                        e.currentTarget.style.background = 'var(--accent-bg)';
                        e.currentTarget.style.color = 'var(--accent)';
                      }}
                    >
                      💾 Save Request
                    </button>
                  )}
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
      </div>

      {/* Save Request Modal */}
      {saveModalOpen && (
        <div className="modal-overlay">
          <div className="modal-card">
            <header className="modal-header">
              <h3>Save Request</h3>
              <button
                type="button"
                className="close-btn"
                onClick={() => setSaveModalOpen(false)}
              >
                &times;
              </button>
            </header>
            <form onSubmit={handleSaveSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label htmlFor="save-req-name">Request Name *</label>
                  <input
                    id="save-req-name"
                    type="text"
                    required
                    value={saveName}
                    onChange={(e) => setSaveName(e.target.value)}
                    placeholder="e.g. Fetch user details"
                    autoFocus
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="save-req-desc">Description</label>
                  <textarea
                    id="save-req-desc"
                    value={saveDesc}
                    onChange={(e) => setSaveDesc(e.target.value)}
                    placeholder="Describe what this request does"
                    rows="3"
                  />
                </div>
              </div>
              <footer className="modal-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setSaveModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={!saveName.trim()}>
                  Save Request
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}

      {/* Create Workspace Modal */}
      {createWorkspaceModalOpen && (
        <div className="modal-overlay">
          <div className="modal-card">
            <header className="modal-header">
              <h3>Create New Workspace</h3>
              <button
                type="button"
                className="close-btn"
                onClick={() => setCreateWorkspaceModalOpen(false)}
              >
                &times;
              </button>
            </header>
            <form onSubmit={handleCreateWorkspaceSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label htmlFor="new-ws-name">Workspace Name *</label>
                  <input
                    id="new-ws-name"
                    type="text"
                    required
                    value={newWorkspaceName}
                    onChange={(e) => setNewWorkspaceName(e.target.value)}
                    placeholder="e.g. Payments APIs"
                    autoFocus
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="new-ws-desc">Description</label>
                  <textarea
                    id="new-ws-desc"
                    value={newWorkspaceDesc}
                    onChange={(e) => setNewWorkspaceDesc(e.target.value)}
                    placeholder="Describe this workspace's purpose"
                    rows="3"
                  />
                </div>
              </div>
              <footer className="modal-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setCreateWorkspaceModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={!newWorkspaceName.trim()}>
                  Create
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}

      {/* Edit Workspace Modal */}
      {editWorkspaceModalOpen && (
        <div className="modal-overlay">
          <div className="modal-card">
            <header className="modal-header">
              <h3>Edit Workspace</h3>
              <button
                type="button"
                className="close-btn"
                onClick={() => setEditWorkspaceModalOpen(false)}
              >
                &times;
              </button>
            </header>
            <form onSubmit={handleEditWorkspaceSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label htmlFor="edit-ws-name">Workspace Name *</label>
                  <input
                    id="edit-ws-name"
                    type="text"
                    required
                    value={editWorkspaceName}
                    onChange={(e) => setEditWorkspaceName(e.target.value)}
                    placeholder="Workspace Name"
                    autoFocus
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="edit-ws-desc">Description</label>
                  <textarea
                    id="edit-ws-desc"
                    value={editWorkspaceDesc}
                    onChange={(e) => setEditWorkspaceDesc(e.target.value)}
                    placeholder="Workspace Description"
                    rows="3"
                  />
                </div>
              </div>
              <footer className="modal-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setEditWorkspaceModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={!editWorkspaceName.trim()}>
                  Save Changes
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default ApiTesterPage
