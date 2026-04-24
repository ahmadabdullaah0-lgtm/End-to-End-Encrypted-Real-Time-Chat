import { apiRequest } from './api';

export function upsertPublicKey(token, publicKey) {
  return apiRequest('/api/keys/public', {
    method: 'PUT',
    token,
    body: {
      publicKey,
      algorithm: 'RSA-OAEP'
    }
  });
}

