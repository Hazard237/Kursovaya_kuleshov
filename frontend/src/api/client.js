export class ApiError extends Error {
  constructor(message, status = 0, code = 'request_failed', fields = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = fields || {};
  }

  fieldMessage(field) {
    return this.fields?.[field] || '';
  }
}

let csrfToken = null;
let csrfPromise = null;

async function loadCsrf(force = false) {
  if (force) {
    csrfToken = null;
    csrfPromise = null;
  }
  if (csrfToken) return csrfToken;
  if (!csrfPromise) {
    csrfPromise = fetch('/api/csrf', {
      method: 'GET',
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new ApiError('Не удалось подготовить защищённую сессию.', response.status, 'csrf_unavailable');
        }
        const data = await response.json();
        csrfToken = data.csrf_token;
        return csrfToken;
      })
      .finally(() => {
        csrfPromise = null;
      });
  }
  return csrfPromise;
}

function toQuery(params = {}) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value));
    }
  });
  const query = search.toString();
  return query ? `?${query}` : '';
}

async function request(path, { method = 'GET', body } = {}) {
  const mutating = !['GET', 'HEAD', 'OPTIONS'].includes(method);
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (mutating) headers['X-CSRF-Token'] = await loadCsrf();

  const send = async () => {
    let response;
    try {
      response = await fetch(`/api${path}`, {
        method,
        headers,
        credentials: 'same-origin',
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
    } catch (error) {
      if (error?.name === 'AbortError') throw error;
      throw new ApiError(
        'Не удалось связаться с сервером. Проверьте, что приложение запущено, и повторите попытку.',
        0,
        'network_error',
      );
    }
    let payload = null;
    const text = await response.text();
    if (text) {
      try {
        payload = JSON.parse(text);
      } catch {
        payload = null;
      }
    }
    return { response, payload };
  };

  let { response, payload } = await send();
  if (mutating && response.status === 403 && payload?.error?.code === 'csrf_failed') {
    headers['X-CSRF-Token'] = await loadCsrf(true);
    ({ response, payload } = await send());
  }
  if (!response.ok) {
    const error = payload?.error;
    throw new ApiError(
      error?.message || `Не удалось выполнить запрос (код ${response.status}).`,
      response.status,
      error?.code || 'request_failed',
      error?.fields || {},
    );
  }
  return payload;
}

export const api = {
  getMeta: () => request('/meta'),
  getDashboard: () => request('/dashboard'),
  getReports: () => request('/reports'),

  listCategories: () => request('/categories'),
  createCategory: (data) => request('/categories', { method: 'POST', body: data }),
  updateCategory: (id, data) => request(`/categories/${id}`, { method: 'PUT', body: data }),
  deleteCategory: (id) => request(`/categories/${id}`, { method: 'DELETE' }),

  listProducts: (params = {}) => request(`/products${toQuery(params)}`),
  getProduct: (id) => request(`/products/${id}`),
  createProduct: (data) => request('/products', { method: 'POST', body: data }),
  updateProduct: (id, data) => request(`/products/${id}`, { method: 'PUT', body: data }),
  archiveProduct: (id) => request(`/products/${id}/archive`, { method: 'POST' }),
  restoreProduct: (id) => request(`/products/${id}/restore`, { method: 'POST' }),
  deleteProduct: (id) => request(`/products/${id}`, { method: 'DELETE' }),

  listInstances: (params = {}) => request(`/instances${toQuery(params)}`),
  getInstance: (id) => request(`/instances/${id}`),
  createInstance: (data) => request('/instances', { method: 'POST', body: data }),
  updateInstance: (id, data) => request(`/instances/${id}`, { method: 'PUT', body: data }),
  deleteInstance: (id) => request(`/instances/${id}`, { method: 'DELETE' }),
  previewWarranty: (data) => request('/warranty-preview', { method: 'POST', body: data }),

  listAppeals: (params = {}) => request(`/appeals${toQuery(params)}`),
  getAppeal: (id) => request(`/appeals/${id}`),
  createAppeal: (data) => request('/appeals', { method: 'POST', body: data }),
  updateAppeal: (id, data) => request(`/appeals/${id}`, { method: 'PUT', body: data }),
};

export { toQuery };
