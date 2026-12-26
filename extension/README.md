# LockerVault native browser extension

This folder is the Manifest V3 foundation for replacing the Tampermonkey userscript with a store-installable Edge/Chrome extension.

## Why this approach

A website cannot silently install a browser extension. For end users, the supported low-friction path is publication in Microsoft Edge Add-ons and/or the Chrome Web Store. After store approval, users install it like a normal extension; they do not need Tampermonkey or the browser's **Allow user scripts** switch.

## Development install

1. Download the repository ZIP and extract it.
2. Open `edge://extensions` in Microsoft Edge.
3. Enable Developer mode and choose **Load unpacked**.
4. Select this `extension` folder.

Developer mode is only a local testing method. It is not the intended public-user installation flow.

## Current status

The Manifest V3 manifest and background request bridge are in place. The content script is only a minimal page-detection bridge at this stage; Epic Device Code sign-in and Fortnite profile import have not yet been ported and verified in the extension. Do not publish or present this build as a working locker importer yet.

## Permissions planned

- LockerVault website: detect the connect action and return imported cosmetic IDs.
- Epic account service: Device Code authorization.
- Fortnite game service: read the signed-in account's `athena` and `common_core` profiles.

Epic's game profile endpoint is not a documented public Locker API and may change or be restricted by Epic. Full sign-in and import must be tested with a real account before release.
