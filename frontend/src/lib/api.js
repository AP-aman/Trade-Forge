const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

export class ApiError extends Error {
  constructor(message, status, code = 'API_ERROR') {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, headers = {}, signal } = options;

  const finalHeaders = {
    ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...headers,
  };

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    credentials: 'include',
    headers: finalHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal,
  });

  let json = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }

  if (!res.ok || !json?.success) {
    const message =
      json?.error?.message || `Request failed with status ${res.status}`;
    const code = json?.error?.code || 'REQUEST_FAILED';
    throw new ApiError(message, res.status, code);
  }

  return json.data;
}

export function createIdempotencyKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `tf-${crypto.randomUUID()}`;
  }
  return `tf-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export const authApi = {
  register: (payload) =>
    apiRequest('/auth/register', { method: 'POST', body: payload }),
  login: (payload) =>
    apiRequest('/auth/login', { method: 'POST', body: payload }),
  logout: () => apiRequest('/auth/logout', { method: 'POST' }),
  me: () => apiRequest('/auth/me'),
};

export const marketApi = {
  getPrices: () => apiRequest('/prices'),
  getCandles: (symbol, interval = '1d', limit = 100) =>
    apiRequest(`/candles/${encodeURIComponent(symbol)}?interval=${interval}&limit=${limit}`),
};

export const tradeApi = {
  placeTrade: (payload, idempotencyKey = createIdempotencyKey()) =>
    apiRequest('/trade', {
      method: 'POST',
      headers: { 'Idempotency-Key': idempotencyKey },
      body: payload,
    }),
  getOrders: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.status) qs.set('status', params.status);
    if (params.symbol) qs.set('symbol', params.symbol);
    if (params.limit) qs.set('limit', String(params.limit));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest(`/orders${suffix}`);
  },
  cancelOrder: (orderId) =>
    apiRequest(`/orders/${encodeURIComponent(orderId)}`, { method: 'DELETE' }),
};

export const portfolioApi = {
  getSummary: () => apiRequest('/portfolio'),
  getTransactions: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    if (params.symbol) qs.set('symbol', params.symbol);
    if (params.side) qs.set('side', params.side);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest(`/transactions${suffix}`);
  },
  getNotifications: () => apiRequest('/notifications'),
  getLeaderboard: (limit = 20) => apiRequest(`/leaderboard?limit=${limit}`),
};

export const strategyApi = {
  list: () => apiRequest('/strategies'),
  create: (payload) =>
    apiRequest('/strategies', { method: 'POST', body: payload }),
  update: (id, payload) =>
    apiRequest(`/strategies/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: payload,
    }),
  toggle: (id, isActive) =>
    apiRequest(`/strategies/${encodeURIComponent(id)}/toggle`, {
      method: 'PATCH',
      body: typeof isActive === 'boolean' ? { isActive } : {},
    }),
  remove: (id) =>
    apiRequest(`/strategies/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  runBacktest: (id, payload = {}) =>
    apiRequest(`/strategies/${encodeURIComponent(id)}/backtest`, {
      method: 'POST',
      body: payload,
    }),
  getStrategyBacktests: (id, limit = 10) =>
    apiRequest(`/strategies/${encodeURIComponent(id)}/backtests?limit=${limit}`),
  listBacktests: (limit = 20) => apiRequest(`/backtests?limit=${limit}`),
};

export const feedbackApi = {
  submit: (payload) =>
    apiRequest('/feedback', {
      method: 'POST',
      body: payload,
    }),
};

export const adminApi = {
  getStats: () => apiRequest('/admin/stats'),
  getUsers: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    if (params.search) qs.set('search', params.search);
    if (params.role) qs.set('role', params.role);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest(`/admin/users${suffix}`);
  },
  resetWallet: (userId) =>
    apiRequest(`/admin/users/${encodeURIComponent(userId)}/reset-wallet`, {
      method: 'POST',
    }),
  getFeedback: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    if (params.status) qs.set('status', params.status);
    if (params.category) qs.set('category', params.category);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest(`/admin/feedback${suffix}`);
  },
  updateFeedbackStatus: (id, status) =>
    apiRequest(`/admin/feedback/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: { status },
    }),
};
