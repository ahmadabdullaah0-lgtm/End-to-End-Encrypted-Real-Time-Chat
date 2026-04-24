import { apiRequest } from './api';

export function fetchUsers(token) {
  return apiRequest('/api/users', { token });
}

