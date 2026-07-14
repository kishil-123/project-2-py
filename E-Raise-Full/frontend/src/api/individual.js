import { requestJSON } from './client';

export function signup(body) {
  return requestJSON('/individual/signup', { method: 'POST', body });
}

export function login(body) {
  return requestJSON('/individual/login', { method: 'POST', body });
}

export function logout() {
  return requestJSON('/individual/logout', { method: 'POST' });
}

export function me() {
  return requestJSON('/individual/me');
}
