import { useState } from 'react'
import { CODE_LANGUAGES, generateCodeSnippet } from '../utils/codeGenerator'
import './CodeGenerator.css'

function CodeGenerator({ request }) {
  const [language, setLanguage] = useState('curl')
  const [copied, setCopied] = useState(false)

  if (!request) return null

  const code = generateCodeSnippet(language, request)

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <section className="code-generator">
      <div className="code-generator-header">
        <div>
          <h3>Generate code</h3>
          <p className="code-generator-subtitle">
            Copy the successful request as code. Headers may include secrets.
          </p>
        </div>
        <button type="button" className="copy-code-btn" onClick={copyCode}>
          {copied ? 'Copied!' : 'Copy code'}
        </button>
      </div>

      <div className="code-lang-tabs" role="tablist" aria-label="Code language">
        {CODE_LANGUAGES.map((lang) => (
          <button
            key={lang.id}
            type="button"
            role="tab"
            aria-selected={language === lang.id}
            className={`code-lang-tab ${language === lang.id ? 'active' : ''}`}
            onClick={() => setLanguage(lang.id)}
          >
            {lang.label}
          </button>
        ))}
      </div>

      <pre className="code-snippet">
        <code>{code}</code>
      </pre>
    </section>
  )
}

export default CodeGenerator
