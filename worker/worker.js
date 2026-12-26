const COOKIE = "lv_epic_session";
const STATE_COOKIE = "lv_epic_state";

function cookie(request, name) {
  const header = request.headers.get("Cookie") || "";
  const part = header.split(";").map(x => x.trim()).find(x => x.startsWith(name + "="));
  return part ? decodeURIComponent(part.slice(name.length + 1)) : null;
}
function setCookie(name, value, maxAge, path = "/") {
  return `${name}=${encodeURIComponent(value)}; Path=${path}; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=None`;
}
function clearCookie(name, path = "/") {
  return `${name}=; Path=${path}; Max-Age=0; HttpOnly; Secure; SameSite=None`;
}
function cors(request, env) {
  const origin = request.headers.get("Origin");
  if (origin !== env.APP_ORIGIN) return {};
  return {
    "Access-Control-Allow-Origin": env.APP_ORIGIN,
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  };
}
function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers }
  });
}
function redirect(url, headers = {}) {
  return new Response(null, { status: 302, headers: { Location: url, "Cache-Control": "no-store", ...headers } });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const originHeaders = cors(request, env);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: originHeaders });
    }

    if (url.pathname === "/auth/login" && request.method === "GET") {
      if (!env.EPIC_CLIENT_ID || !env.APP_ORIGIN) return new Response("OAuth is not configured.", { status: 503 });
      const state = crypto.randomUUID();
      const callback = new URL("/auth/callback", url.origin).toString();
      const authorize = new URL("https://www.epicgames.com/id/authorize");
      authorize.searchParams.set("client_id", env.EPIC_CLIENT_ID);
      authorize.searchParams.set("redirect_uri", callback);
      authorize.searchParams.set("response_type", "code");
      authorize.searchParams.set("scope", "basic_profile");
      authorize.searchParams.set("state", state);
      return redirect(authorize.toString(), {
        "Set-Cookie": setCookie(STATE_COOKIE, state, 600, "/auth/callback")
      });
    }

    if (url.pathname === "/auth/callback" && request.method === "GET") {
      const returnedState = url.searchParams.get("state");
      const savedState = cookie(request, STATE_COOKIE);
      const code = url.searchParams.get("code");
      if (!returnedState || !savedState || returnedState !== savedState || !code) {
        return redirect(env.APP_ORIGIN + "/?epic_error=state");
      }
      try {
        const callback = new URL("/auth/callback", url.origin).toString();
        const body = new URLSearchParams({
          grant_type: "authorization_code",
          code,
          redirect_uri: callback,
          scope: "basic_profile",
          ...(env.EPIC_DEPLOYMENT_ID ? { deployment_id: env.EPIC_DEPLOYMENT_ID } : {})
        });
        const credentials = btoa(env.EPIC_CLIENT_ID + ":" + env.EPIC_CLIENT_SECRET);
        const tokenResponse = await fetch("https://api.epicgames.dev/epic/oauth/v2/token", {
          method: "POST",
          headers: {
            "Authorization": "Basic " + credentials,
            "Content-Type": "application/x-www-form-urlencoded"
          },
          body
        });
        if (!tokenResponse.ok) throw new Error("Epic token exchange failed");
        const token = await tokenResponse.json();
        if (!token.access_token || !token.account_id) throw new Error("Epic returned an incomplete account response");

        const sessionId = crypto.randomUUID();
        const ttl = Math.max(60, Math.min(Number(token.expires_in) || 3600, 7200));
        await env.SESSIONS.put(sessionId, JSON.stringify({
          accountId: token.account_id,
          displayName: token.displayName || null,
          accessToken: token.access_token,
          refreshToken: token.refresh_token || null,
          expiresAt: Date.now() + ttl * 1000
        }), { expirationTtl: ttl });

        return redirect(env.APP_ORIGIN + "/?epic=connected", {
          "Set-Cookie": [
            setCookie(COOKIE, sessionId, ttl),
            clearCookie(STATE_COOKIE, "/auth/callback")
          ]
        });
      } catch (error) {
        return redirect(env.APP_ORIGIN + "/?epic_error=exchange", {
          "Set-Cookie": clearCookie(STATE_COOKIE, "/auth/callback")
        });
      }
    }

    if (url.pathname === "/api/me" && request.method === "GET") {
      const sessionId = cookie(request, COOKIE);
      if (!sessionId) return json({ authenticated: false }, 401, originHeaders);
      const raw = await env.SESSIONS.get(sessionId);
      if (!raw) return json({ authenticated: false }, 401, { ...originHeaders, "Set-Cookie": clearCookie(COOKIE) });
      const session = JSON.parse(raw);
      return json({
        authenticated: true,
        accountId: session.accountId,
        displayName: session.displayName,
        expiresAt: session.expiresAt
      }, 200, originHeaders);
    }

    if (url.pathname === "/api/logout" && request.method === "POST") {
      const sessionId = cookie(request, COOKIE);
      if (sessionId) await env.SESSIONS.delete(sessionId);
      return json({ success: true }, 200, { ...originHeaders, "Set-Cookie": clearCookie(COOKIE) });
    }

    return json({ error: "Not found" }, 404, originHeaders);
  }
};
