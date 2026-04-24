import { decryptTextMessage, encryptTextMessage, generateRsaKeyPair } from '../frontend/src/crypto/cryptoService.js';

const alice = await generateRsaKeyPair();
const bob = await generateRsaKeyPair();

const plaintext = 'The server should never see this plaintext message.';
const encryptedPayload = await encryptTextMessage(plaintext, bob.publicKey, alice.publicKey);

const messageEnvelope = {
  id: 1,
  sender: {
    id: 101,
    username: 'alice',
    displayName: 'Alice'
  },
  recipient: {
    id: 202,
    username: 'bob',
    displayName: 'Bob'
  },
  ...encryptedPayload
};

const aliceView = await decryptTextMessage(messageEnvelope, alice.privateKey, 101);
const bobView = await decryptTextMessage(messageEnvelope, bob.privateKey, 202);

if (aliceView !== plaintext || bobView !== plaintext) {
  throw new Error('Hybrid encryption verification failed');
}

if (
  encryptedPayload.cipherText.includes(plaintext) ||
  encryptedPayload.encryptedAesKeyForRecipient.includes(plaintext) ||
  encryptedPayload.encryptedAesKeyForSender.includes(plaintext)
) {
  throw new Error('Plaintext leaked into an encrypted payload field');
}

console.log(
  JSON.stringify(
    {
      status: 'ok',
      senderDecrypted: aliceView,
      recipientDecrypted: bobView,
      ciphertextLength: encryptedPayload.cipherText.length
    },
    null,
    2
  )
);

