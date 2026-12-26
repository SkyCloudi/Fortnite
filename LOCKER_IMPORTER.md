# LockerVault Epic Locker Importer

This repository includes an optional desktop userscript that reads the signed-in user's Fortnite cosmetic profiles and imports matching cosmetic IDs into the LockerVault page.

## Install (desktop only)

1. Open Chrome, Edge, or Firefox on Windows/macOS/Linux.
2. Install the Tampermonkey browser extension from its official browser-extension store.
3. Open this raw userscript URL:
   https://raw.githubusercontent.com/SkyCloudi/Fortnite/main/locker-importer.user.js
4. Tampermonkey should show the install screen. Review the code and choose **Install**.
5. Open or refresh https://skycloudi.github.io/Fortnite/
6. Use the **LOCKERVAULT EPIC SYNC** panel in the bottom-right corner.
7. Click **Connect Epic Account**, approve sign-in on the official Epic website, return to LockerVault, then click **Import Locker**.

If the Epic login tab does not open, allow popups for the LockerVault site and try again.

## Security

- Epic credentials are entered only on Epic's official website.
- The userscript uses Epic's Device Code flow and makes read-only Fortnite profile requests.
- The access token stays in the browser tab's userscript memory. It is not sent to the LockerVault website, GitHub Pages, or a third-party server.
- The script sends only the list of cosmetic template IDs to the LockerVault page using same-origin postMessage.
- The token is cleared after import or when the page is closed. Disconnect also clears it.
- Review the complete userscript before installing. Never install a modified copy from an unknown source.

## Limitations

- Desktop browsers are required. iPhone/iPad and most mobile browsers do not support this userscript workflow.
- This reads Epic's Fortnite game profile endpoints used by the game; it is not an official public third-party Locker API and may stop working if Epic changes access.
- Only items that match the current LockerVault cosmetics catalogue can be displayed. Some banners, vehicles, LEGO, Festival, or newly released cosmetics may not be represented in the catalogue yet.
- The importer does not buy, equip, modify, or otherwise write anything to the Epic account.
- Epic account authorization and profile availability can vary. HTTP errors are shown in the importer panel.

## Attribution

The Device Code authentication and Fortnite QueryProfile request pattern were adapted from the MIT-licensed [Fortnite.gg Locker Importer by ItsReepze](https://github.com/ItsReepze/fngg-locker-importer). This LockerVault importer is an independent implementation and does not send data to Fortnite.gg.