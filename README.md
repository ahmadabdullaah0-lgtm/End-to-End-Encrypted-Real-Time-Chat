# Secure End-to-End Encrypted Real-Time Chat

Production-style one-to-one chat built with React, Spring Boot, WebSockets, JWT, PostgreSQL, and browser-side hybrid cryptography.

## Stack

- Frontend: React, Vite, STOMP over WebSocket, Browser Crypto API
- Backend: Java 17, Spring Boot, Spring Security, Spring WebSocket, JPA
- Database: PostgreSQL
- Crypto: RSA-OAEP for wrapping AES keys and AES-256-GCM for message encryption

## Architecture

1. Users register and authenticate with JWT.
2. The browser generates an RSA key pair locally.
3. Only the public key is uploaded to the server.
4. Each message is encrypted with a fresh AES-256 key in the browser.
5. That AES key is wrapped twice:
   once for the receiver and once for the sender so both can decrypt conversation history locally.
6. The server stores only ciphertext, IVs, wrapped AES keys, and metadata.
7. Real-time delivery uses STOMP over WebSockets, and offline messages remain encrypted in PostgreSQL.

## API Overview

### REST

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/users/me`
- `GET /api/users`
- `PUT /api/keys/public`
- `GET /api/messages/conversations/{otherUserId}`

### WebSocket

- Handshake endpoint: `/ws`
- STOMP application destination: `/app/chat.send`
- Pending sync destination: `/app/chat.sync`
- User queue: `/user/queue/messages`

## Local Setup

### Backend

1. Copy `/Users/abdullahahmad/Documents/Codex/2026-04-24/role-you-are-a-senior-full/backend/.env.example` values into your shell environment or an `.env` loader.
2. Start PostgreSQL and create a database named `secure_chat`.
3. Apply `/Users/abdullahahmad/Documents/Codex/2026-04-24/role-you-are-a-senior-full/database/schema.sql` or let Spring Boot initialize it from `backend/src/main/resources/schema.sql`.
4. From `/Users/abdullahahmad/Documents/Codex/2026-04-24/role-you-are-a-senior-full/backend`, run `mvn spring-boot:run`.

### Frontend

1. Copy `/Users/abdullahahmad/Documents/Codex/2026-04-24/role-you-are-a-senior-full/frontend/.env.example` to `.env`.
2. From `/Users/abdullahahmad/Documents/Codex/2026-04-24/role-you-are-a-senior-full/frontend`, run `npm install`.
3. Run `npm run dev`.

### Docker

You can also run the full stack with:

```bash
docker compose up --build
```

The frontend will be available at `http://localhost:5173` and the backend at `http://localhost:8080`.

## Verification

- Browser-side hybrid encryption can be validated with:

```bash
node scripts/verify-crypto.mjs
```

- Full end-to-end verification requires installing frontend dependencies and running the Spring Boot backend against PostgreSQL.
