export const CODE_LANGUAGES = [
  { id: 'curl', label: 'cURL' },
  { id: 'javascript', label: 'JavaScript' },
  { id: 'python', label: 'Python' },
  { id: 'node', label: 'Node.js' },
  { id: 'php', label: 'PHP' },
  { id: 'java', label: 'Java' },
  { id: 'csharp', label: 'C#' },
  { id: 'go', label: 'Go' },
  { id: 'ruby', label: 'Ruby' },
  { id: 'powershell', label: 'PowerShell' },
]

const METHODS_WITH_BODY = ['POST', 'PUT', 'PATCH', 'DELETE']

function hasBody(request) {
  return METHODS_WITH_BODY.includes(request.method) && request.body?.trim()
}

function headerEntries(headers) {
  return Object.entries(headers || {})
}

function shellSingleQuote(value) {
  return `'${String(value).replace(/'/g, `'\\''`)}'`
}

function pyString(value) {
  return JSON.stringify(String(value))
}

function escapeJavaString(value) {
  return String(value)
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\t/g, '\\t')
}

function generateCurl(request) {
  const lines = [`curl -X ${request.method} ${shellSingleQuote(request.url)} \\`]

  headerEntries(request.headers).forEach(([key, value]) => {
    lines.push(`  -H ${shellSingleQuote(`${key}: ${value}`)} \\`)
  })

  if (hasBody(request)) {
    lines.push(`  -d ${shellSingleQuote(request.body)} \\`)
  }

  lines[lines.length - 1] = lines[lines.length - 1].replace(/ \\$/, '')
  return lines.join('\n')
}

function generateJavaScript(request, runtimeLabel) {
  const headerLines = headerEntries(request.headers)
    .map(([key, value]) => `    ${JSON.stringify(key)}: ${JSON.stringify(value)},`)
    .join('\n')

  const bodyLine = hasBody(request)
    ? `\n  body: ${JSON.stringify(request.body)},`
    : ''

  const comment = runtimeLabel === 'Node.js' ? '// Node.js 18+ (built-in fetch)\n' : ''

  return `${comment}const response = await fetch(${JSON.stringify(request.url)}, {
  method: ${JSON.stringify(request.method)},${headerLines ? `\n  headers: {\n${headerLines}\n  },` : ''}${bodyLine}
});

const data = await response.json();
console.log(data);`
}

function generatePython(request) {
  const headerLines = headerEntries(request.headers)
    .map(([key, value]) => `    ${pyString(key)}: ${pyString(value)},`)
    .join('\n')

  const bodyBlock = hasBody(request)
    ? `\njson_body = ${pyString(request.body)}\n# If sending raw JSON string, use: data=json_body\n`
    : ''

  const requestArgs = [
    pyString(request.method),
    pyString(request.url),
  ]

  if (headerLines) {
    requestArgs.push(`headers={\n${headerLines}\n}`)
  }

  if (hasBody(request)) {
    requestArgs.push('data=json_body')
  }

  return `import requests
${bodyBlock}
response = requests.request(
    ${requestArgs.join(',\n    ')}
)

print(response.status_code)
print(response.text)`
}

function generatePhp(request) {
  const headerLines = headerEntries(request.headers)
    .map(([key, value]) => `    ${pyString(key)}: ${pyString(value)},`)
    .join('\n')

  const bodyBlock = hasBody(request)
    ? `\n$body = ${pyString(request.body)};\n$options[CURLOPT_POSTFIELDS] = $body;\n`
    : ''

  return `<?php
$ch = curl_init();

curl_setopt($ch, CURLOPT_URL, ${pyString(request.url)});
curl_setopt($ch, CURLOPT_CUSTOMREQUEST, ${pyString(request.method)});
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_HTTPHEADER, [
${headerLines}
]);
${bodyBlock}
$response = curl_exec($ch);
$status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

echo $status . PHP_EOL;
echo $response;`
}

function generateJava(request) {
  const headerBlock = headerEntries(request.headers)
    .map(([key, value]) => `    .header("${escapeJavaString(key)}", "${escapeJavaString(value)}")`)
    .join('\n')

  const bodyPublisher = hasBody(request)
    ? `\n    .method("${request.method}", HttpRequest.BodyPublishers.ofString("${escapeJavaString(request.body)}"))`
    : `\n    .method("${request.method}", HttpRequest.BodyPublishers.noBody())`

  return `import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

HttpClient client = HttpClient.newHttpClient();

HttpRequest request = HttpRequest.newBuilder()
    .uri(URI.create("${escapeJavaString(request.url)}"))
${headerBlock}${bodyPublisher}
    .build();

HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
System.out.println(response.statusCode());
System.out.println(response.body());`
}

function generateCSharp(request) {
  const headerLines = headerEntries(request.headers)
    .map(([key, value]) => `request.Headers.Add("${escapeJavaString(key)}", "${escapeJavaString(value)}");`)
    .join('\n')

  const bodyBlock = hasBody(request)
    ? `\nvar content = new StringContent("${escapeJavaString(request.body)}", System.Text.Encoding.UTF8, "application/json");\n`
    : '\nHttpContent? content = null;\n'

  const method = request.method === 'GET' ? 'GetAsync' :
    request.method === 'POST' ? 'PostAsync' :
    request.method === 'PUT' ? 'PutAsync' :
    request.method === 'DELETE' ? 'DeleteAsync' :
    null

  const callLine = method && (method === 'GetAsync' || method === 'DeleteAsync')
    ? `var response = await client.${method}("${escapeJavaString(request.url)}");`
    : method
      ? `var response = await client.${method}("${escapeJavaString(request.url)}", content);`
      : `var httpRequest = new HttpRequestMessage(new HttpMethod("${request.method}"), "${escapeJavaString(request.url)}") { Content = content };\nvar response = await client.SendAsync(httpRequest);`

  return `using var client = new HttpClient();
${headerLines ? `using var request = new HttpRequestMessage(HttpMethod.${request.method}, "${escapeJavaString(request.url)}");\n${headerLines}` : ''}${bodyBlock}
${callLine}
var body = await response.Content.ReadAsStringAsync();
Console.WriteLine((int)response.StatusCode);
Console.WriteLine(body);`
}

function generateGo(request) {
  const headerLines = headerEntries(request.headers)
    .map(([key, value]) => `\treq.Header.Set(${JSON.stringify(key)}, ${JSON.stringify(value)})`)
    .join('\n')

  const bodyBlock = hasBody(request)
    ? `body := strings.NewReader(${JSON.stringify(request.body)})
`
    : ''

  const newRequestArgs = hasBody(request)
    ? `http.NewRequest("${request.method}", ${JSON.stringify(request.url)}, body)`
    : `http.NewRequest("${request.method}", ${JSON.stringify(request.url)}, nil)`

  return `package main

import (
\t"fmt"
\t"io"
\t"net/http"
\t"strings"
)

func main() {
\t${hasBody(request) ? bodyBlock : ''}req, err := ${newRequestArgs}
\tif err != nil {
\t\tpanic(err)
\t}
${headerLines}

\tclient := &http.Client{}
\tres, err := client.Do(req)
\tif err != nil {
\t\tpanic(err)
\t}
\tdefer res.Body.Close()

\tresponseBody, err := io.ReadAll(res.Body)
\tif err != nil {
\t\tpanic(err)
\t}

\tfmt.Println(res.StatusCode)
\tfmt.Println(string(responseBody))
}`
}

function generateRuby(request) {
  const headerLines = headerEntries(request.headers)
    .map(([key, value]) => `request['${String(key).replace(/'/g, "\\'")}'] = '${String(value).replace(/'/g, "\\'")}'`)
    .join('\n')

  const uriSetup = `uri = URI('${String(request.url).replace(/'/g, "\\'")}')
http = Net::HTTP.new(uri.host, uri.port)
http.use_ssl = (uri.scheme == 'https')
request = Net::HTTP::${request.method.charAt(0) + request.method.slice(1).toLowerCase()}.new(uri)
${headerLines}`

  const bodyLine = hasBody(request)
    ? `\nrequest.body = '${String(request.body).replace(/'/g, "\\'")}'`
    : ''

  return `require 'net/http'
require 'uri'

${uriSetup}${bodyLine}

response = http.request(request)
puts response.code
puts response.body`
}

function generatePowerShell(request) {
  const headerObj = headerEntries(request.headers)
    .map(([key, value]) => `    "${key.replace(/"/g, '`"')}" = "${String(value).replace(/"/g, '`"')}"`)
    .join('\n')

  const headersBlock = headerObj
    ? `$headers = @{\n${headerObj}\n}\n\n`
    : ''

  const bodyBlock = hasBody(request)
    ? `$body = @'\n${request.body}\n'@\n\n`
    : ''

  const params = [
    `-Uri "${String(request.url).replace(/"/g, '`"')}"`,
    `-Method ${request.method}`,
  ]

  if (headerObj) params.push('-Headers $headers')
  if (hasBody(request)) params.push('-Body $body')

  return `${headersBlock}${bodyBlock}$response = Invoke-RestMethod ${params.join(' ')}

$response | ConvertTo-Json -Depth 10`
}

export function generateCodeSnippet(languageId, request) {
  switch (languageId) {
    case 'curl':
      return generateCurl(request)
    case 'javascript':
      return generateJavaScript(request, 'JavaScript')
    case 'node':
      return generateJavaScript(request, 'Node.js')
    case 'python':
      return generatePython(request)
    case 'php':
      return generatePhp(request)
    case 'java':
      return generateJava(request)
    case 'csharp':
      return generateCSharp(request)
    case 'go':
      return generateGo(request)
    case 'ruby':
      return generateRuby(request)
    case 'powershell':
      return generatePowerShell(request)
    default:
      return ''
  }
}
