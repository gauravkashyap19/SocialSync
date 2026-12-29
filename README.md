# SocialSync

SocialSync includes a React + Vite client and an Express + MongoDB + Socket.IO API. Configure the URLs and provider credentials through environment variables; no credentials belong in source control.

## Local development

1. Use Node.js 20.19 or newer.
2. Copy `SocialSyncBackend/.env.example` to `SocialSyncBackend/.env`, set the MongoDB URI and both JWT secrets, and add email/media credentials when available.
3. In `SocialSyncBackend`, run `npm ci` and `npm run dev`.
4. Copy `SocialSync/.env.example` to `SocialSync/.env.local`; use `http://localhost:4000` for both API and Socket.IO URLs.
5. In `SocialSync`, run `npm ci` and `npm run dev`.

When no email provider is configured in development, verification/reset links are printed in the backend log. Production requires the Resend API key and a verified sender. MongoDB is required for app routes. Health is available at `/api/health`.

## GitHub Pages + Render

1. Deploy the repository blueprint in `render.yaml` as a free Render Web Service. Set `CLIENT_ORIGIN` to the exact GitHub Pages origin, for example `https://your-name.github.io`. Set `CLIENT_URL` to the site URL including `/<repository>` for a project site, or `/` for a user/organization site. Set `MONGODB_URI` to the Atlas connection string. Render generates the access and refresh secrets.
2. Add Cloudinary cloud name, key, and secret in Render when uploads are enabled. Add `RESEND_API_KEY` and `EMAIL_FROM` for email verification and password reset.
3. In GitHub repository **Settings → Pages**, select **GitHub Actions**. Add Actions variables `VITE_API_URL` and `VITE_SOCKET_URL`, both set to the Render service origin (no trailing slash). The workflow sets the repository base path and publishes `SocialSync/dist`.
4. Keep `CLIENT_ORIGIN` and `CLIENT_URL` aligned with the final Pages URL. Redeploy the API after changing Render environment variables.

`VITE_BASE_PATH` is `/` for a user/organization site and `/<repository>/` for a project site. HashRouter is used, so Pages does not need SPA rewrite support. HTTP-only refresh cookies use `SameSite=None; Secure` in production, and the access token stays in browser memory. The client refreshes it through the API. Some browsers restrict cross-site cookies between the default GitHub Pages and Render domains; for reliable long-lived sessions in those browsers, use custom Pages and API hostnames under the same registrable domain. Use HTTPS origins for the deployed client and API.

## API surface

- `POST /api/auth/register|login|refresh|logout|verify-email|forgot-password|reset-password`
- `GET/PATCH /api/users/me`, user search, contacts, requests, blocks, and reports under `/api/users`
- Conversations, groups, channels, messages, receipts, reactions, pins, search, and media under `/api/conversations`
- `/api/notifications`, `/api/settings`, `/api/uploads/signature`, `/api/communities`, and `/api/calls`
- Socket.IO uses authenticated `conversation:join`, message receipt/read, typing, presence, and experimental WebRTC signaling events.

REST responses use `{ data }` on success and `{ error: { code, message } }` for failures. Message pagination uses the `before` timestamp cursor and a bounded `limit`.

## Service limits

Messages are persisted before Socket.IO broadcasts. Reconnecting clients reload persisted conversation history. The Socket.IO deployment is single-instance; horizontal scaling needs a shared adapter. Calls are experimental and need a working TURN service for reliable NAT traversal. Optional frontend build settings are `VITE_STUN_URL`, `VITE_TURN_URL`, `VITE_TURN_USERNAME`, and `VITE_TURN_CREDENTIAL`. TURN credentials are shipped to browsers, so use short-lived provider credentials rather than a permanent shared secret. Attachments upload directly to Cloudinary using a short-lived signed parameter set and are limited to 20 MB each. Render's filesystem is not used for permanent uploads.

For local development, the backend prints email links when Resend is not configured. Never use that fallback in production; configure `RESEND_API_KEY` and a verified `EMAIL_FROM` sender.
