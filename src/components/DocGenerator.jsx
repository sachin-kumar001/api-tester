import { useState } from 'react'
import { generateMarkdownDoc, parseUrlQueryParams } from '../utils/docGenerator'
import './DocGenerator.css'

function DocGenerator({ request, response }) {
  const [activeTab, setActiveTab] = useState('preview')
  const [copied, setCopied] = useState(false)

  if (!request) return null

  const markdownContent = generateMarkdownDoc(request, response)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(markdownContent)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      setCopied(false)
    }
  }

  const handleDownload = () => {
    let pathname = 'endpoint'
    try {
      const urlObj = new URL(request.url)
      pathname = urlObj.pathname.replace(/^\/|\/$/g, '').replace(/\//g, '_') || 'root'
    } catch (e) {
      try {
        const urlObj = new URL(request.url, 'http://localhost')
        pathname = urlObj.pathname.replace(/^\/|\/$/g, '').replace(/\//g, '_') || 'root'
      } catch (err) {
        pathname = 'endpoint'
      }
    }

    const filename = `${request.method}_${pathname}.md`
    const blob = new Blob([markdownContent], { type: 'text/markdown;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.setAttribute('download', filename)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  // Parse details for visual preview
  let pathname = '/'
  try {
    const urlObj = new URL(request.url)
    pathname = urlObj.pathname
  } catch (e) {
    try {
      const urlObj = new URL(request.url, 'http://localhost')
      pathname = urlObj.pathname
    } catch (err) {
      pathname = request.url || '/'
    }
  }

  const queryParams = parseUrlQueryParams(request.url)
  const requestHeaders = Object.entries(request.headers || {})
  const responseHeaders = response ? Object.entries(response.headers || {}) : []

  const methodLower = request.method.toLowerCase()
  const isStandardMethod = ['get', 'post', 'put', 'patch', 'delete'].includes(methodLower)
  const badgeClass = `doc-preview-badge doc-badge-${isStandardMethod ? methodLower : 'other'}`

  return (
    <section className="doc-generator">
      <div className="doc-generator-header">
        <div>
          <h3>API Documentation</h3>
          <p className="doc-generator-subtitle">
            Generate and export Markdown documentation for this endpoint.
          </p>
        </div>
        <div className="doc-actions">
          <button type="button" className="doc-btn" onClick={handleCopy} aria-label="Copy Markdown documentation">
            {copied ? '📋 Copied!' : '📋 Copy Markdown'}
          </button>
          <button type="button" className="doc-btn doc-btn-primary" onClick={handleDownload} aria-label="Download Markdown file">
            💾 Download .md
          </button>
        </div>
      </div>

      <div className="doc-tabs">
        <button
          type="button"
          className={`doc-tab ${activeTab === 'preview' ? 'active' : ''}`}
          onClick={() => setActiveTab('preview')}
        >
          Preview
        </button>
        <button
          type="button"
          className={`doc-tab ${activeTab === 'markdown' ? 'active' : ''}`}
          onClick={() => setActiveTab('markdown')}
        >
          Raw Markdown
        </button>
      </div>

      <div className="doc-content">
        {activeTab === 'preview' ? (
          <div className="doc-preview-panel">
            <h2>
              <span className={badgeClass}>{request.method}</span>
              <code>{pathname}</code>
            </h2>
            <p>This document provides the API specification and details for the <code>{pathname}</code> endpoint.</p>

            <h3>Request Details</h3>
            <ul className="doc-preview-meta-list">
              <li><strong>HTTP Method:</strong> <code>{request.method}</code></li>
              <li><strong>Request URL:</strong> <span className="doc-preview-url">{request.url}</span></li>
            </ul>

            {queryParams.length > 0 && (
              <>
                <h3>Query Parameters</h3>
                <div className="doc-preview-table-wrapper">
                  <table className="doc-preview-table">
                    <thead>
                      <tr>
                        <th>Parameter</th>
                        <th>Example Value</th>
                        <th>Description</th>
                      </tr>
                    </thead>
                    <tbody>
                      {queryParams.map(({ key, value }) => (
                        <tr key={key}>
                          <td><code>{key}</code></td>
                          <td><code>{value}</code></td>
                          <td>-</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {requestHeaders.length > 0 && (
              <>
                <h3>Request Headers</h3>
                <div className="doc-preview-table-wrapper">
                  <table className="doc-preview-table">
                    <thead>
                      <tr>
                        <th>Header</th>
                        <th>Value</th>
                        <th>Description</th>
                      </tr>
                    </thead>
                    <tbody>
                      {requestHeaders.map(([key, value]) => (
                        <tr key={key}>
                          <td><code>{key}</code></td>
                          <td><code>{value}</code></td>
                          <td>-</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {request.body && request.body.trim() && (
              <>
                <h3>Request Body (application/json)</h3>
                <div className="doc-preview-code-block">
                  <pre>
                    <code>
                      {(() => {
                        try {
                          return JSON.stringify(JSON.parse(request.body), null, 2)
                        } catch (e) {
                          return request.body
                        }
                      })()}
                    </code>
                  </pre>
                </div>
              </>
            )}

            {response && (
              <>
                <h2>Response Details</h2>
                <ul className="doc-preview-meta-list">
                  <li><strong>Status Code:</strong> <code>{response.status} {response.statusText}</code></li>
                  <li><strong>Response Time:</strong> <code>{response.time} ms</code></li>
                  <li><strong>Response Size:</strong> <code>{response.size} Bytes</code></li>
                </ul>

                {responseHeaders.length > 0 && (
                  <>
                    <h3>Response Headers</h3>
                    <div className="doc-preview-table-wrapper">
                      <table className="doc-preview-table">
                        <thead>
                          <tr>
                            <th>Header</th>
                            <th>Value</th>
                          </tr>
                        </thead>
                        <tbody>
                          {responseHeaders.map(([key, value]) => (
                            <tr key={key}>
                              <td><code>{key}</code></td>
                              <td><code>{value}</code></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}

                {response.body && response.body.trim() && (
                  <>
                    <h3>Response Body (application/json)</h3>
                    <div className="doc-preview-code-block">
                      <pre>
                        <code>
                          {(() => {
                            try {
                              return JSON.stringify(JSON.parse(response.body), null, 2)
                            } catch (e) {
                              return response.body
                            }
                          })()}
                        </code>
                      </pre>
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        ) : (
          <pre className="doc-raw-markdown-block">
            <code>{markdownContent}</code>
          </pre>
        )}
      </div>
    </section>
  )
}

export default DocGenerator
