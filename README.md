# Nightwave Image Quality updater
Run Update Nightwave.cmd, select the existing unpacked extension directory, then select the bundled v1.3.11 ZIP if the online release feed is unavailable. Future runs remember the directory. Reload the extension in Chrome after updating. Do not remove the extension from Chrome.

GitHub setup: create refusebtw/nightwave-image-quality, upload the contents of this source folder (including .github), then tag the commit v1.3.11. The workflow validates and packages the extension and creates a release. The updater currently uses a public GitHub release feed; private repositories need authenticated access, not a token embedded in the extension. Chrome Web Store publication requires a developer account and review; this package does not publish to the store.

If Windows blocks script execution, inspect the script before choosing to run it using a permitted PowerShell policy. No policy changes are made by the updater. Backups are in %LOCALAPPDATA%\NightwaveUpdater. Restore by copying backup contents into the original folder and reloading Chrome. Chrome storage is separate from these file backups.
