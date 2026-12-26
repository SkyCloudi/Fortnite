# LockerVault — Epic Locker Sync

The browser helper is a one-time desktop setup. After it is installed, the LockerVault page has a single **Continue with Epic Games** button. Press it, approve sign-in on Epic's official website, and the helper automatically reads the Fortnite `athena` and `common_core` profiles and matches cosmetics in the catalogue. There is no separate floating importer panel or manual JSON upload flow.

## One-time setup

1. Install Tampermonkey in Chrome, Edge, or Firefox on desktop: https://www.tampermonkey.net/
2. Open the raw helper script: https://raw.githubusercontent.com/SkyCloudi/Fortnite/main/locker-importer.user.js
3. Install it in Tampermonkey.
4. Open or refresh https://skycloudi.github.io/Fortnite/.
5. Press **Continue with Epic Games** and approve access on Epic's official sign-in page.

## Important limitations

- A website cannot silently install a browser extension or userscript. The one-time Tampermonkey installation must be approved by the user.
- The helper is currently desktop-browser only; iPhone/iPad Safari does not run this userscript flow.
- Epic's game profile endpoint is not a documented public Locker API and may change or restrict third-party access.
- The integration is read-only: it does not equip, purchase, or modify items.
- Epic access tokens stay in the userscript's tab memory and are cleared after the sync or when the page closes. Only cosmetic IDs are posted to the LockerVault page.
- Items absent from the current catalogue cannot be displayed as matched cosmetics.
- This flow has not yet been confirmed against a real Epic account; first live testing is still required.

The Epic Device Code and QueryProfile approach is adapted from the MIT-licensed Fortnite.gg Locker Importer by ItsReepze: https://github.com/ItsReepze/fngg-locker-importer.
