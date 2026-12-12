export function getApiBaseUrl() {
  return import.meta.env.VITE_API_BASE_URL || "";
}

export function extractErrorMessage(data, fallback = "Request failed") {
  if (!data) return fallback;
  if (typeof data === "string") return data;
  if (data.message) return data.message;
  if (data.error) return data.error;
  if (data.detail) return data.detail;

  // Handle DRF serializer validation object: { field: ["error"] }
  if (typeof data === "object") {
    const firstKey = Object.keys(data)[0];
    if (firstKey) {
      const val = data[firstKey];
      if (Array.isArray(val) && val.length > 0) {
        return `${firstKey}: ${val[0]}`;
      }
      if (typeof val === "string") {
        return `${firstKey}: ${val}`;
      }
    }
  }
  return fallback;
}

export async function parseJsonSafe(res) {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
}

export async function apiRequest(endpoint, { method = "GET", token, body, headers = {}, credentials } = {}) {
  const baseUrl = getApiBaseUrl();
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

  const finalHeaders = {
    ...(!isFormData && body !== undefined ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...headers,
  };

  const fetchOptions = {
    method,
    headers: finalHeaders,
    ...(credentials ? { credentials } : {}),
    ...(body !== undefined ? { body: isFormData ? body : JSON.stringify(body) } : {}),
  };

  const res = await fetch(`${baseUrl}${endpoint}`, fetchOptions);
  const data = await parseJsonSafe(res);

  return { res, data, ok: res.ok, status: res.status };
}
