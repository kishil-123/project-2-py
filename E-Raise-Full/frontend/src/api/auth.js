import { requestJSON, requestForm } from './client';

// Signup is multipart because a registration certificate file is required.
export function signup(formData) {
  return requestForm('/signup', { method: 'POST', formData });
}

export function login(body) {
  return requestJSON('/login', { method: 'POST', body });
}

export function logout() {
  return requestJSON('/logout', { method: 'POST' });
}

export function me() {
  return requestJSON('/me');
}
