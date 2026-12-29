// Gọi backend. Đặt địa chỉ bằng VITE_API_URL. Bản dựng không có địa chỉ thì app chỉ lưu trên máy.
import { ApiError } from './syncCore.js';

const env = import.meta.env;
export const API = (env.VITE_API_URL ?? (env.DEV ? 'http://localhost:8080' : '')).replace(/\/+$/, '');

async function call(method, path, token, body) {
  const r = await fetch(API + path, {
    method,
    headers: { ...(body && { 'Content-Type': 'application/json' }), ...(token && { Authorization: 'Bearer ' + token }) },
    body: body && JSON.stringify(body),
    cache: 'no-store',
    signal: AbortSignal.timeout(90000), // máy chủ miễn phí có thể mất khoảng 1 phút để thức dậy
  });
  const data = await r.json().catch(() => null);
  if (!r.ok) throw new ApiError(r.status, data);
  if (!data) throw new ApiError(502, { message: 'Máy chủ trả lời không đúng.' });
  return data;
}

export const login = v => call('POST', '/api/auth/login', null, v);
export const register = v => call('POST', '/api/auth/register', null, v);
export const docsApi = token => ({
  changes: since => call('GET', '/api/docs?since=' + since, token),
  put: (key, data, baseVersion) => call('PUT', '/api/docs/' + key, token, { data, baseVersion }),
  del: (key, baseVersion) => call('DELETE', `/api/docs/${key}?baseVersion=${baseVersion}`, token),
});
