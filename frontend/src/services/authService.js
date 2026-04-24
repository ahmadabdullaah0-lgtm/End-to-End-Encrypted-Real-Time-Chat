import {
  clearSessionPrivateKey,
  createAndPersistDeviceKeyPair,
  getSessionPrivateKey,
  getStoredPrivateKeyRecord,
  unlockStoredPrivateKey
} from '../crypto/cryptoService';
import { apiRequest } from './api';
import { upsertPublicKey } from './keyService';

const TOKEN_STORAGE_KEY = 'secure-chat/token';
const USER_STORAGE_KEY = 'secure-chat/user';

function persistAuthSession(token, user, privateKey) {
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  sessionStorage.setItem('secure-chat/session-private-key', privateKey);
}

export function updateStoredUser(user) {
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
}

export function clearPersistedAuth() {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(USER_STORAGE_KEY);
  clearSessionPrivateKey();
}

export function loadPersistedSession() {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  const userPayload = localStorage.getItem(USER_STORAGE_KEY);
  const privateKey = getSessionPrivateKey();

  if (!token || !userPayload || !privateKey) {
    clearPersistedAuth();
    return null;
  }

  try {
    return {
      token,
      user: JSON.parse(userPayload),
      privateKey
    };
  } catch (error) {
    clearPersistedAuth();
    return null;
  }
}

export async function registerUser({ username, displayName, password }) {
  const authResponse = await apiRequest('/api/auth/register', {
    method: 'POST',
    body: { username, displayName, password }
  });

  const keyPair = await createAndPersistDeviceKeyPair(authResponse.user.username, password);
  const updatedProfile = await upsertPublicKey(authResponse.token, keyPair.publicKey);
  const user = {
    ...authResponse.user,
    publicKey: updatedProfile.publicKey
  };

  persistAuthSession(authResponse.token, user, keyPair.privateKey);
  return {
    ...authResponse,
    user,
    privateKey: keyPair.privateKey
  };
}

export async function loginUser({ username, password }) {
  const authResponse = await apiRequest('/api/auth/login', {
    method: 'POST',
    body: { username, password }
  });

  let privateKey;
  let publicKey = authResponse.user.publicKey;
  const storedKeyRecord = getStoredPrivateKeyRecord(authResponse.user.username);

  if (storedKeyRecord) {
    const unlockedKeys = await unlockStoredPrivateKey(authResponse.user.username, password);
    privateKey = unlockedKeys.privateKey;
    publicKey = publicKey || unlockedKeys.publicKey;

    if (!authResponse.user.publicKey && unlockedKeys.publicKey) {
      await upsertPublicKey(authResponse.token, unlockedKeys.publicKey);
      publicKey = unlockedKeys.publicKey;
    }
  } else if (!authResponse.user.publicKey) {
    const keyPair = await createAndPersistDeviceKeyPair(authResponse.user.username, password);
    await upsertPublicKey(authResponse.token, keyPair.publicKey);
    privateKey = keyPair.privateKey;
    publicKey = keyPair.publicKey;
  } else {
    throw new Error(
      'This device does not have the private key for this account. Use the original device that created it.'
    );
  }

  const user = {
    ...authResponse.user,
    publicKey
  };

  persistAuthSession(authResponse.token, user, privateKey);

  return {
    ...authResponse,
    user,
    privateKey
  };
}

export function refreshAuthenticatedUser(token) {
  return apiRequest('/api/users/me', { token });
}

