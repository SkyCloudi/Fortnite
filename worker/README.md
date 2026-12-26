# LockerVault Epic Login — setup

This adds **Epic account authentication only**. It does not provide Fortnite locker/cosmetics inventory access. Do not advertise automatic locker sync until Epic grants and documents an endpoint/permission for that data.

## 1. Create an Epic OAuth application

In the Epic Games Developer Portal, create/configure an OAuth client for a web/server application and obtain its Client ID and Client Secret. Configure this exact redirect URL after deploying the Worker:

`https://YOUR-WORKER.YOUR-SUBDOMAIN.workers.dev/auth/callback`

Epic must approve/configure the client for the requested web authorization flow. The code requests the `basic_profile` scope.

## 2. Create the Cloudflare Worker and KV namespace

From the `worker` directory:

```bash
npx wrangler kv namespace create SESSIONS
```

Copy the returned namespace ID into `wrangler.toml`, replacing `REPLACE_WITH_KV_NAMESPACE_ID`.

Set secrets (never commit these values):

```bash
npx wrangler secret put EPIC_CLIENT_ID
npx wrangler secret put EPIC_CLIENT_SECRET
```

Set `APP_ORIGIN` as a Worker variable to:

`https://skycloudi.github.io`

Optionally set `EPIC_DEPLOYMENT_ID` if Epic's client configuration requires it. Then deploy:

```bash
npx wrangler deploy
```

## 3. Connect the website

In the root `app.js`, set `AUTH_API_BASE` to the deployed Worker origin, e.g. `https://lockervault-auth.example.workers.dev` (no trailing slash).

The Worker must allow the exact GitHub Pages origin configured in `APP_ORIGIN`. The browser uses a Secure, HttpOnly, SameSite=None session cookie; test in a browser that permits the required cross-site cookies. For production, a custom domain with frontend and API on the same site is preferable.

## Security notes

- Never put the Epic Client Secret or Epic access/refresh tokens in `index.html`, `app.js`, GitHub Pages, or a public repository.
- The Worker stores tokens server-side in Cloudflare KV. The browser receives only an HttpOnly session cookie.
- Use HTTPS only. Restrict the OAuth client to the exact callback URL.
- Logout deletes the server-side session. Configure KV retention and review privacy obligations before public launch.
- This Worker currently exposes only account connection status and logout. It does not expose tokens to the browser and does not fetch Fortnite cosmetics.
