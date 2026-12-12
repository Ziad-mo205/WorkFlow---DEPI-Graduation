import { getApiUrl } from "./auth";
import { getAuthToken } from "./api";

export class HttpError extends Error {
  constructor(message, status = 0, errors = []) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.errors = errors; // [{ field, message }]
  }
}

let unauthorizedHandler = null;
export const onUnauthorized = (handler) => {
  unauthorizedHandler = handler;
};

async function request(path, { method = "GET", body } = {}) {
  const url = `${getApiUrl()}${path}`;
  const token = getAuthToken();

  let response;
  try {
    response = await fetch(url, {
      method,
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new HttpError("Could not connect to the server. Please try again.");
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 401 && token) unauthorizedHandler?.();
    throw new HttpError(
      payload?.message || `Request failed (${response.status})`,
      response.status,
      payload?.errors ?? [],
    );
  }
  return payload;
}

export const http = {
  get: (path) => request(path),
  post: (path, body) => request(path, { method: "POST", body }),
  patch: (path, body) => request(path, { method: "PATCH", body }),
  delete: (path) => request(path, { method: "DELETE" }),
};
