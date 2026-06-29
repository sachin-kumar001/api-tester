const HTTP_STATUS_SUMMARIES = {
  400: 'The server could not understand the request. Check your URL, query parameters, headers, or request body.',
  401: 'Authentication is required. The API may need an API key, Bearer token, or login credentials in the headers.',
  403: 'You do not have permission to access this resource. Your credentials may be valid but lack the required access.',
  404: 'The endpoint or resource was not found. Double-check the URL path and that the resource still exists.',
  405: 'This HTTP method is not allowed for this endpoint. Try a different method such as GET or POST.',
  408: 'The server timed out waiting for the request. Try again or simplify the request payload.',
  409: 'The request conflicts with the current state of the resource, such as a duplicate record.',
  422: 'The request was understood but contains invalid data. Review the request body and required fields.',
  429: 'Too many requests were sent in a short time. Wait a moment and try again.',
  500: 'The server encountered an unexpected error. This is usually a problem on the API side, not with your request.',
  502: 'A gateway or proxy server received an invalid response from the upstream API.',
  503: 'The API is temporarily unavailable, often due to maintenance or high load. Try again later.',
  504: 'A gateway or proxy timed out while waiting for the API to respond.',
}

const HTTP_STATUS_LABELS = {
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  405: 'Method Not Allowed',
  408: 'Request Timeout',
  409: 'Conflict',
  422: 'Unprocessable Entity',
  429: 'Too Many Requests',
  500: 'Internal Server Error',
  502: 'Bad Gateway',
  503: 'Service Unavailable',
  504: 'Gateway Timeout',
}

function getHttpStatusLabel(status) {
  return HTTP_STATUS_LABELS[status] || 'Error'
}

export function isCompleteApiUrl(url) {
  return /^https?:\/\//i.test(url.trim())
}

export function getIncompleteUrlError() {
  return {
    title: 'Incomplete URL',
    summary:
      'The URL must start with http:// or https://. Please enter a complete API URL before sending the request.',
    hint: 'Example: https://api.example.com/endpoint',
  }
}

export function validateRequestBodyJson(body) {
  const trimmed = body.trim()
  if (!trimmed) return { valid: true }

  try {
    JSON.parse(trimmed)
    return { valid: true }
  } catch (err) {
    return {
      valid: false,
      error: err.message || 'Invalid JSON',
    }
  }
}

export function getHttpStatusSummary(status) {
  if (HTTP_STATUS_SUMMARIES[status]) {
    return HTTP_STATUS_SUMMARIES[status]
  }
  if (status >= 400 && status < 500) {
    return 'The request could not be completed because of a client-side issue (4xx status).'
  }
  if (status >= 500) {
    return 'The server failed to handle the request (5xx status).'
  }
  return 'The server returned a non-success response.'
}

function collectStrings(value, results = []) {
  if (!value) return results
  if (typeof value === 'string' && value.trim()) {
    results.push(value.trim())
    return results
  }
  if (Array.isArray(value)) {
    value.forEach((item) => collectStrings(item, results))
    return results
  }
  if (typeof value === 'object') {
    ;['message', 'msg', 'description', 'detail', 'error', 'title'].forEach((key) => {
      if (typeof value[key] === 'string') {
        collectStrings(value[key], results)
      }
    })
  }
  return results
}

export function parseErrorFromJson(json) {
  if (!json || typeof json !== 'object') return null

  const messages = []

  ;['message', 'detail', 'title', 'error_description', 'errorMessage', 'reason'].forEach((key) => {
    if (typeof json[key] === 'string') messages.push(json[key])
  })

  if (typeof json.error === 'string') {
    messages.push(json.error)
  } else if (json.error && typeof json.error === 'object') {
    collectStrings(json.error, messages)
  }

  if (Array.isArray(json.errors)) {
    json.errors.forEach((entry) => {
      if (typeof entry === 'string') {
        messages.push(entry)
      } else {
        collectStrings(entry, messages)
      }
    })
  }

  const unique = [...new Set(messages.filter(Boolean))]
  if (!unique.length) return null

  const hint = typeof json.hint === 'string' ? json.hint : undefined

  return {
    detail: unique.join(' '),
    hint,
  }
}

export function parseErrorFromBody(body, parsedJson) {
  if (parsedJson) {
    return parseErrorFromJson(parsedJson)
  }

  const trimmed = body?.trim()
  if (!trimmed || trimmed === '{}' || trimmed === '[]') return null
  if (trimmed.startsWith('<')) return null

  return { detail: trimmed.length > 300 ? `${trimmed.slice(0, 300)}…` : trimmed }
}

export function buildHttpErrorInfo(status, statusText, body, parsedJson) {
  const label = statusText || getHttpStatusLabel(status)
  const parsed = parseErrorFromBody(body, parsedJson)

  return {
    title: `${status} ${label}`,
    summary: getHttpStatusSummary(status),
    detail: parsed?.detail,
    hint: parsed?.hint,
  }
}

export function friendlyNetworkError(err) {
  const msg = err?.message || ''

  if (msg === 'Failed to fetch' || msg.includes('NetworkError') || msg.includes('Load failed')) {
    return {
      title: 'Network or CORS error',
      summary:
        'The browser could not complete this request. The server may be offline, unreachable, or blocking cross-origin requests from this page.',
      hint: 'If the API works in Postman or curl but fails here, the server likely needs CORS headers (Access-Control-Allow-Origin). Try a public test API such as jsonplaceholder.typicode.com.',
    }
  }

  if (msg.includes('Invalid URL')) {
    return {
      title: 'Invalid URL',
      summary:
        'The address you entered is not a valid URL. Use a full URL like https://api.example.com/endpoint.',
    }
  }

  if (msg.includes('JSON') || msg.includes('Unexpected token') || msg.includes('Unexpected end')) {
    return {
      title: 'Invalid response format',
      summary: 'The server returned data that could not be read as JSON.',
      hint: 'The response may be HTML, plain text, or malformed JSON. Check the raw response body below if available.',
    }
  }

  if (msg.includes('aborted') || msg.includes('AbortError')) {
    return {
      title: 'Request cancelled',
      summary: 'The request was aborted before it completed.',
    }
  }

  return {
    title: 'Request failed',
    summary: msg || 'An unexpected error occurred while sending the request.',
  }
}
