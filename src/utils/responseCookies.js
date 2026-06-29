export function parseSetCookieString(setCookieValue) {
  const parts = setCookieValue.split(';').map((part) => part.trim())
  const [nameValue, ...attributeParts] = parts
  const equalsIndex = nameValue.indexOf('=')
  const name = equalsIndex > -1 ? nameValue.slice(0, equalsIndex) : nameValue
  const value = equalsIndex > -1 ? nameValue.slice(equalsIndex + 1) : ''

  const attributes = {}
  attributeParts.forEach((part) => {
    const attrEquals = part.indexOf('=')
    if (attrEquals > -1) {
      const key = part.slice(0, attrEquals).trim().toLowerCase()
      attributes[key] = part.slice(attrEquals + 1).trim()
    } else {
      attributes[part.toLowerCase()] = true
    }
  })

  return {
    name,
    value,
    domain: attributes.domain || '—',
    path: attributes.path || '—',
    raw: setCookieValue,
  }
}

export function getResponseCookies(responseHeaders, rawHeaders) {
  if (rawHeaders && typeof rawHeaders.getSetCookie === 'function') {
    const setCookies = rawHeaders.getSetCookie()
    if (setCookies.length) {
      return setCookies.map(parseSetCookieString)
    }
  }

  const setCookieHeader =
    responseHeaders['set-cookie'] ||
    responseHeaders['Set-Cookie'] ||
    responseHeaders['SET-COOKIE']

  if (!setCookieHeader) return []

  const values = Array.isArray(setCookieHeader) ? setCookieHeader : [setCookieHeader]
  return values.map(parseSetCookieString)
}
