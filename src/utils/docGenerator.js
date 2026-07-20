export function generateMarkdownDoc(request, response) {
  if (!request) return '';

  let pathname = '/';
  let queryParams = [];
  try {
    const urlObj = new URL(request.url);
    pathname = urlObj.pathname;
    urlObj.searchParams.forEach((value, key) => {
      queryParams.push({ key, value });
    });
  } catch (e) {
    try {
      const urlObj = new URL(request.url, 'http://localhost');
      pathname = urlObj.pathname;
      urlObj.searchParams.forEach((value, key) => {
        queryParams.push({ key, value });
      });
    } catch (err) {
      pathname = request.url || '/';
    }
  }

  let md = `# API Endpoint: \`${pathname}\`\n\n`;
  md += `This document provides the API specification and details for the \`${pathname}\` endpoint.\n\n`;
  
  md += `## Request Details\n\n`;
  md += `* **HTTP Method:** \`${request.method}\`\n`;
  md += `* **Request URL:** \`${request.url}\`\n\n`;

  // Query Parameters
  if (queryParams.length > 0) {
    md += `### Query Parameters\n\n`;
    md += `| Parameter | Example Value | Description |\n`;
    md += `|---|---|---|\n`;
    queryParams.forEach(({ key, value }) => {
      md += `| \`${key}\` | \`${value}\` | - |\n`;
    });
    md += `\n`;
  }

  // Request Headers
  const headerEntries = Object.entries(request.headers || {});
  if (headerEntries.length > 0) {
    md += `### Request Headers\n\n`;
    md += `| Header | Value | Description |\n`;
    md += `|---|---|---|\n`;
    headerEntries.forEach(([key, value]) => {
      md += `| \`${key}\` | \`${value}\` | - |\n`;
    });
    md += `\n`;
  }

  // Request Body
  if (request.body && request.body.trim()) {
    md += `### Request Body (application/json)\n\n`;
    try {
      const formatted = JSON.stringify(JSON.parse(request.body), null, 2);
      md += `\`\`\`json\n${formatted}\n\`\`\`\n\n`;
    } catch (e) {
      md += `\`\`\`text\n${request.body}\n\`\`\`\n\n`;
    }
  }

  // Response Details
  if (response) {
    md += `## Response Details\n\n`;
    md += `* **Status Code:** \`${response.status} ${response.statusText}\`\n`;
    md += `* **Response Time:** \`${response.time} ms\`\n`;
    md += `* **Response Size:** \`${response.size} Bytes\`\n\n`;

    // Response Headers
    const respHeaders = Object.entries(response.headers || {});
    if (respHeaders.length > 0) {
      md += `### Response Headers\n\n`;
      md += `| Header | Value |\n`;
      md += `|---|---|\n`;
      respHeaders.forEach(([key, value]) => {
        md += `| \`${key}\` | \`${value}\` |\n`;
      });
      md += `\n`;
    }

    // Response Body
    if (response.body && response.body.trim()) {
      md += `### Response Body (application/json)\n\n`;
      try {
        const formatted = JSON.stringify(JSON.parse(response.body), null, 2);
        md += `\`\`\`json\n${formatted}\n\`\`\`\n\n`;
      } catch (e) {
        md += `\`\`\`json\n${response.body}\n\`\`\`\n\n`;
      }
    } else {
      md += `### Response Body\n\n*(Empty Response)*\n\n`;
    }
  }

  return md;
}

export function parseUrlQueryParams(urlStr) {
  const queryParams = [];
  try {
    const urlObj = new URL(urlStr);
    urlObj.searchParams.forEach((value, key) => {
      queryParams.push({ key, value });
    });
  } catch (e) {
    try {
      const urlObj = new URL(urlStr, 'http://localhost');
      urlObj.searchParams.forEach((value, key) => {
        queryParams.push({ key, value });
      });
    } catch (err) {
      // Ignored
    }
  }
  return queryParams;
}
