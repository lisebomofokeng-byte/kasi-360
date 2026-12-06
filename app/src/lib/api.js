import Constants from 'expo-constants';
import { Platform } from 'react-native';

// Where the Node.js API lives:
// 1. EXPO_PUBLIC_API_URL, if set (use this for a deployed API).
// 2. On the web build served by the API itself, the same origin.
// 3. In development on a phone, the computer running `expo start`, port 4000.
function resolveBase() {
  const env = process.env.EXPO_PUBLIC_API_URL;
  if (env) return env.replace(/\/$/, '');
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const { origin, port } = window.location;
    if (port === '8081') return origin.replace(':8081', ':4000') + '/api';
    return origin + '/api';
  }
  const host = (Constants.expoConfig?.hostUri || '').split(':')[0];
  if (host) return `http://${host}:4000/api`;
  return Platform.OS === 'android' ? 'http://10.0.2.2:4000/api' : 'http://localhost:4000/api';
}

export const API_BASE = resolveBase();

export class ApiError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

async function request(method, path, body, adminKey) {
  let res;
  try {
    res = await fetch(API_BASE + path, {
      method,
      headers: {
        'content-type': 'application/json',
        ...(adminKey ? { 'x-admin-key': adminKey } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("Can't reach Kasi360. Check your data connection and try again.", 0);
  }
  let data = null;
  try { data = await res.json(); } catch { /* empty body */ }
  if (!res.ok) throw new ApiError(data?.error || 'Something went wrong. Try again.', res.status);
  return data;
}

export const api = {
  meta: () => request('GET', '/meta'),
  me: () => request('GET', '/me'),
  updateMe: (b) => request('PUT', '/me', b),
  toggleFavourite: (shopId) => request('POST', `/me/favourites/${shopId}`),
  shops: (cat) => request('GET', `/shops${cat && cat !== 'all' ? `?cat=${encodeURIComponent(cat)}` : ''}`),
  shop: (id) => request('GET', `/shops/${id}`),
  search: (q) => request('GET', `/search?q=${encodeURIComponent(q)}`),
  orders: () => request('GET', '/orders'),
  checkout: (b) => request('POST', '/checkout', b),
  cancelOrder: (id) => request('POST', `/orders/${id}/cancel`),
  received: (id) => request('POST', `/orders/${id}/received`),
  rate: (id, stars) => request('POST', `/orders/${id}/rate`, { stars }),
  report: (id) => request('POST', `/orders/${id}/report`),
  payments: () => request('GET', '/payments'),
  chat: () => request('GET', '/chat'),
  sendChat: (text) => request('POST', '/chat', { text }),
  protect: () => request('GET', '/protect'),
  subscribe: () => request('POST', '/protect/subscribe'),
  unsubscribe: () => request('POST', '/protect/unsubscribe'),
  setShare: (share) => request('PUT', '/protect/share', { share }),
  addContact: (b) => request('POST', '/protect/contacts', b),
  removeContact: (i) => request('DELETE', `/protect/contacts/${i}`),
  sendAlert: (b) => request('POST', '/alerts', b),
  cancelAlert: (id) => request('POST', `/alerts/${id}/cancel`),
  closeAlert: (id) => request('POST', `/alerts/${id}/close`),
  admin: {
    summary: (k) => request('GET', '/admin/summary', undefined, k),
    shops: (k) => request('GET', '/admin/shops', undefined, k),
    shopAction: (k, id, action) => request('POST', `/admin/shops/${id}/${action}`, undefined, k),
    orders: (k) => request('GET', '/admin/orders', undefined, k),
    refund: (k, id) => request('POST', `/admin/orders/${id}/refund`, undefined, k),
    alerts: (k) => request('GET', '/admin/alerts', undefined, k),
    ack: (k, id) => request('POST', `/admin/alerts/${id}/ack`, undefined, k),
    settings: (k) => request('GET', '/admin/settings', undefined, k),
    saveSettings: (k, b) => request('PUT', '/admin/settings', b, k),
    audit: (k) => request('GET', '/admin/audit', undefined, k),
  },
};
