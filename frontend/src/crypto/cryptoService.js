const PRIVATE_KEY_STORAGE_PREFIX = 'secure-chat/private-key/';
const SESSION_PRIVATE_KEY_KEY = 'secure-chat/session-private-key';
const PBKDF2_ITERATIONS = 310000;
const PRIVATE_KEY_RECORD_VERSION = 1;

function ensureCrypto() {
  if (!globalThis.crypto?.subtle) {
    throw new Error('Web Crypto API is not available in this environment');
  }
  return globalThis.crypto;
}

function toBase64(bytes) {
  if (typeof btoa === 'function') {
    let binary = '';
    bytes.forEach((value) => {
      binary += String.fromCharCode(value);
    });
    return btoa(binary);
  }

  return Buffer.from(bytes).toString('base64');
}

function fromBase64(base64Value) {
  if (typeof atob === 'function') {
    const binary = atob(base64Value);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }
    return bytes;
  }

  return new Uint8Array(Buffer.from(base64Value, 'base64'));
}

function getPrivateKeyStorageKey(username) {
  return `${PRIVATE_KEY_STORAGE_PREFIX}${username.toLowerCase()}`;
}

async function deriveDeviceKey(password, saltBytes) {
  const cryptoApi = ensureCrypto();
  const passwordKey = await cryptoApi.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  return cryptoApi.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256'
    },
    passwordKey,
    {
      name: 'AES-GCM',
      length: 256
    },
    false,
    ['encrypt', 'decrypt']
  );
}

async function exportPublicKey(publicKey) {
  const keyBytes = await ensureCrypto().subtle.exportKey('spki', publicKey);
  return toBase64(new Uint8Array(keyBytes));
}

async function exportPrivateKey(privateKey) {
  const keyBytes = await ensureCrypto().subtle.exportKey('pkcs8', privateKey);
  return toBase64(new Uint8Array(keyBytes));
}

export async function generateRsaKeyPair() {
  const cryptoApi = ensureCrypto();
  const keyPair = await cryptoApi.subtle.generateKey(
    {
      name: 'RSA-OAEP',
      modulusLength: 3072,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256'
    },
    true,
    ['encrypt', 'decrypt']
  );

  const publicKey = await exportPublicKey(keyPair.publicKey);
  const privateKey = await exportPrivateKey(keyPair.privateKey);

  return { publicKey, privateKey };
}

export async function encryptPrivateKeyRecord(privateKey, password, publicKey) {
  const cryptoApi = ensureCrypto();
  const salt = cryptoApi.getRandomValues(new Uint8Array(16));
  const iv = cryptoApi.getRandomValues(new Uint8Array(12));
  const wrappingKey = await deriveDeviceKey(password, salt);
  const encryptedPrivateKey = await cryptoApi.subtle.encrypt(
    { name: 'AES-GCM', iv },
    wrappingKey,
    new TextEncoder().encode(privateKey)
  );

  return {
    version: PRIVATE_KEY_RECORD_VERSION,
    algorithm: 'RSA-OAEP',
    publicKey,
    salt: toBase64(salt),
    iv: toBase64(iv),
    encryptedPrivateKey: toBase64(new Uint8Array(encryptedPrivateKey))
  };
}

export async function decryptPrivateKeyRecord(record, password) {
  try {
    const wrappingKey = await deriveDeviceKey(password, fromBase64(record.salt));
    const decrypted = await ensureCrypto().subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: fromBase64(record.iv)
      },
      wrappingKey,
      fromBase64(record.encryptedPrivateKey)
    );
    return new TextDecoder().decode(decrypted);
  } catch (error) {
    throw new Error('Unable to unlock the local private key with the provided password');
  }
}

export async function createAndPersistDeviceKeyPair(username, password) {
  const { publicKey, privateKey } = await generateRsaKeyPair();
  const encryptedRecord = await encryptPrivateKeyRecord(privateKey, password, publicKey);
  localStorage.setItem(getPrivateKeyStorageKey(username), JSON.stringify(encryptedRecord));
  sessionStorage.setItem(SESSION_PRIVATE_KEY_KEY, privateKey);
  return { publicKey, privateKey };
}

export function getStoredPrivateKeyRecord(username) {
  const storedValue = localStorage.getItem(getPrivateKeyStorageKey(username));
  if (!storedValue) {
    return null;
  }

  try {
    return JSON.parse(storedValue);
  } catch (error) {
    localStorage.removeItem(getPrivateKeyStorageKey(username));
    return null;
  }
}

export async function unlockStoredPrivateKey(username, password) {
  const record = getStoredPrivateKeyRecord(username);
  if (!record) {
    throw new Error('No private key was found on this device for this account');
  }

  const privateKey = await decryptPrivateKeyRecord(record, password);
  sessionStorage.setItem(SESSION_PRIVATE_KEY_KEY, privateKey);
  return { privateKey, publicKey: record.publicKey };
}

export function getSessionPrivateKey() {
  return sessionStorage.getItem(SESSION_PRIVATE_KEY_KEY);
}

export function clearSessionPrivateKey() {
  sessionStorage.removeItem(SESSION_PRIVATE_KEY_KEY);
}

export async function importPublicKey(publicKeyBase64) {
  return ensureCrypto().subtle.importKey(
    'spki',
    fromBase64(publicKeyBase64),
    {
      name: 'RSA-OAEP',
      hash: 'SHA-256'
    },
    true,
    ['encrypt']
  );
}

export async function importPrivateKey(privateKeyBase64) {
  return ensureCrypto().subtle.importKey(
    'pkcs8',
    fromBase64(privateKeyBase64),
    {
      name: 'RSA-OAEP',
      hash: 'SHA-256'
    },
    true,
    ['decrypt']
  );
}

export async function encryptTextMessage(plainText, recipientPublicKeyBase64, senderPublicKeyBase64) {
  const cryptoApi = ensureCrypto();
  const aesKey = await cryptoApi.subtle.generateKey(
    {
      name: 'AES-GCM',
      length: 256
    },
    true,
    ['encrypt', 'decrypt']
  );

  const iv = cryptoApi.getRandomValues(new Uint8Array(12));
  const ciphertext = await cryptoApi.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv
    },
    aesKey,
    new TextEncoder().encode(plainText)
  );

  const exportedAesKey = await cryptoApi.subtle.exportKey('raw', aesKey);
  const recipientPublicKey = await importPublicKey(recipientPublicKeyBase64);
  const senderPublicKey = await importPublicKey(senderPublicKeyBase64);

  const [encryptedForRecipient, encryptedForSender] = await Promise.all([
    cryptoApi.subtle.encrypt({ name: 'RSA-OAEP' }, recipientPublicKey, exportedAesKey),
    cryptoApi.subtle.encrypt({ name: 'RSA-OAEP' }, senderPublicKey, exportedAesKey)
  ]);

  return {
    cipherText: toBase64(new Uint8Array(ciphertext)),
    iv: toBase64(iv),
    encryptedAesKeyForRecipient: toBase64(new Uint8Array(encryptedForRecipient)),
    encryptedAesKeyForSender: toBase64(new Uint8Array(encryptedForSender))
  };
}

export async function decryptTextMessage(message, privateKeyBase64, currentUserId) {
  const isSender = Number(message.sender.id) === Number(currentUserId);
  const wrappedAesKey = isSender
    ? message.encryptedAesKeyForSender
    : message.encryptedAesKeyForRecipient;

  const cryptoApi = ensureCrypto();
  const privateKey = await importPrivateKey(privateKeyBase64);
  const aesKeyRaw = await cryptoApi.subtle.decrypt(
    { name: 'RSA-OAEP' },
    privateKey,
    fromBase64(wrappedAesKey)
  );

  const aesKey = await cryptoApi.subtle.importKey(
    'raw',
    aesKeyRaw,
    {
      name: 'AES-GCM',
      length: 256
    },
    false,
    ['decrypt']
  );

  const plaintext = await cryptoApi.subtle.decrypt(
    {
      name: 'AES-GCM',
      iv: fromBase64(message.iv)
    },
    aesKey,
    fromBase64(message.cipherText)
  );

  return new TextDecoder().decode(plaintext);
}

