const API_BASE = '/api/v1';
let refreshPromise;

export class ApiError extends Error {
  constructor(message, status, code) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

async function renewSession() {
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    })
      .then((response) => response.ok)
      .finally(() => {
        refreshPromise = undefined;
      });
  }
  return refreshPromise;
}

async function request(path, options = {}, canRefresh = true) {
  const headers = new Headers(options.headers || {});
  const requestOptions = {
    ...options,
    credentials: 'include',
    headers,
  };
  if (options.body && typeof options.body !== 'string') {
    headers.set('Content-Type', 'application/json');
    requestOptions.body = JSON.stringify(options.body);
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, requestOptions);
  } catch (error) {
    if (error instanceof TypeError) {
      throw new ApiError('BingeMate API is unavailable. Start the backend and check its MongoDB connection.', 0, 'API_UNAVAILABLE');
    }
    throw error;
  }

  const isDirectAuthAction = ['/auth/login', '/auth/signup', '/auth/logout', '/auth/refresh'].includes(path);
  if (response.status === 401 && canRefresh && !isDirectAuthAction) {
    if (await renewSession()) return request(path, options, false);
  }

  if (response.status === 204) return null;
  const responseText = await response.text();
  let payload = {};
  if (responseText) {
    try {
      payload = JSON.parse(responseText);
    } catch {
      const message = response.status >= 500
        ? 'BingeMate API is unavailable. Start the backend and check its MongoDB connection.'
        : 'BingeMate API returned an invalid response.';
      throw new ApiError(message, response.status, 'INVALID_API_RESPONSE');
    }
  }
  if (!response.ok) {
    const fallbackMessage = response.status >= 500
      ? 'BingeMate API is unavailable. Start the backend and check its MongoDB connection.'
      : `Request failed with status ${response.status}.`;
    throw new ApiError(
      payload.error?.message || fallbackMessage,
      response.status,
      payload.error?.code || 'REQUEST_FAILED',
    );
  }
  return payload.data;
}

export const api = {
  get(path) {
    return request(path);
  },
  post(path, body) {
    return request(path, { method: 'POST', body });
  },
  put(path, body) {
    return request(path, { method: 'PUT', body });
  },
  patch(path, body) {
    return request(path, { method: 'PATCH', body });
  },
  delete(path) {
    return request(path, { method: 'DELETE' });
  },
};
