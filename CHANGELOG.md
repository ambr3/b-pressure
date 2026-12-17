# Changelog

## [0.2.11] - 2026-12-17

- Animated start-up screen: logo, name and tagline ease in on a dark background, then fade away. It is skipped with reduced motion.
- The offline page now sets the dark theme colour, so there is no white flash.

## [0.2.10] - 2026-11-30

- Service worker registers under Trusted Types, so offline install works in Chrome.
- A full log no longer drops a newer reading when you add an older one.
- Unreadable saved readings are kept aside instead of deleted, and a far-ahead reading says it was removed.
- Printable copies use a fixed date and time that is not cut off.
- An encrypted backup asks you to share or save it after the password, so the file is not thrown away.
- Offline install refuses to finish if a script the app needs is missing, and a missed page falls back to the cached app.

## [0.2.9] - 2026-11-30

- Menu, Theme, Backup, and About float as squircle cards instead of rising from the bottom.

## [0.2.8] - 2026-11-30

- Footer is back: GPL-3.0, made with love, and the version.

## [0.2.7] - 2026-11-30

- Backup, Theme, and About use the same squircle cards as the menu.

## [0.2.6] - 2026-11-30

- Theme, Backup, About, and Clear live in the menu as squircle cards. The bottom bar is gone.

## [0.2.5] - 2026-11-30

- Simplified README in plain English and added hobbyist/AI disclaimer.

## [0.2.4] - 2026-11-15

- Form vitals row: equal-width columns, shorter labels, clearer spacing.
- Future-dated readings dropped on load; invalid timestamps rejected; note included in duplicate checks.
- Repair writes that fail no longer diverge the UI from disk; delete failures toast; Escape leaves password dialog alone.
- Multi-tab refresh on `storage` / visibility; encrypted save uses the prepared MIME type.
- Manifest splash colours match Instrument; unused `theme-sheet.js` removed.

## [0.2.3] - 2026-11-15

- Theme uses `seclusa-instrument`: Instrument (dark) / Dual (light) only — no System mode, no background swatches.
- Theme boot and theme.js from the instrument template (dark + orange lines / light + white sheet).

## [0.2.2] - 2026-11-15

- Instrument-panel look: warm Seclusa mark, monospace readings, outline primary actions, frosted chrome.
- Sheet hardening from Convert: inert when closed, Tab trap, Trusted Types (no HTML string sinks).

## [0.2.1] - 2026-11-14

- Opaque iOS home-screen status bar (`apple-mobile-web-app-status-bar-style` = black).

## [0.2.0] - 2026-11-10

- Backup can download a printable text or image copy of every reading.

## [0.1.12] - 2026-11-07

- Removed the “Saved on this device.” bar. A warning still shows if storage is blocked.

## [0.1.11] - 2026-11-06

- Readings must be whole numbers. An empty field is not treated as zero.
- Import keeps a different reading that reused an id. Stored duplicate ids are repaired.
- A full storage quota no longer reports the reading as saved.
- Clear all removes readings and the backup reminder, and leaves the shared theme alone.
- Encrypted backups reject an oversized password, salt, or key-derivation setting.
- The confirmation toast sits above the bottom nav.

## [0.1.10] - 2026-11-03

- Theme nav label is always **Theme**.
- Orange ruled lines faded further.
- About links point at the GitHub repo (`ambr3/b-pressure`).
- Offline page SRI for `seclusa-base.css` matched the current file.

## [0.1.9] - 2026-11-03

- Bottom nav matches Notes/Calendar: Theme · Backup · About sheets.
- Theme sheet with mode chips and background swatches (including custom hex).
- Fixed backup: `SeclusaBackup` is exposed on `window` so share/save work.

## [0.1.8] - 2026-11-03

- Orange ruled-lines theme shows full-page again (opaque body background was covering it).
- Synced `seclusa-base.css` from shared theme.

## [0.1.7] - 2026-11-03

- Separate Share and Save / Download backup actions.
- Optional encrypted backups (AES-GCM, same container as Notes / Calendar).
- Last-backup label and a soft reminder after 30 days.
- SRI hash for `seclusa-base.css` corrected to match the file on disk.

## [0.1.6] - 2026-11-02

- Service worker: network-first for assets (not only navigations) so a deploy cannot pair new SRI hashes with stale cached JS/CSS.
- `cacheable()` accepts `?v=` correctly (`URL.search` includes `?`); shell CSS/JS load with `?v=0.1.6` and are precached under that key.
- Import fills remaining room up to 5000 readings instead of refusing the whole file.
- Duplicate reading ids are reminted on add/set so delete cannot wipe multiple rows.
- Tests cover import-at-cap, future import rejection, id uniqueness, and SW `cacheable()`.

## [0.1.5] - 2026-11-02

- CSP tightened to `default-src 'none'` (explicit allowlists for what the app loads).
- HTTP Observatory B on GitHub Pages accepted and documented: missing framing/nosniff headers are host limits, not app gaps for this local-only PWA.
- Published the Observatory scan PDF under `reports/`.

## [0.1.4] - 2026-11-02

- Service worker cache prefix is app-specific (`seclusa-bp-`) so it no longer collides with other Seclusa apps on the same origin.
- Navigations are truly network-first again: a fresh 200 is returned, not the stale cached shell.
- Import and storage reject diastolic ≥ systolic, matching the form validator.
- Permissions-Policy intent meta restored to match the shared template.
- Theme / CSP aligned with `shared/templates/seclusa-app`.

## [0.1.3] - 2026-10-27

- Readings dated more than a day ahead are rejected on save and import. Stored readings are no longer hidden or removed when read.
- Import is refused, with a message, if it would go over the 5000-reading limit, instead of silently dropping older readings.
- Removed unused `Store.getData`/`setData` and `Theme.prefersDark`, and the ignored Permissions-Policy meta tag.
- Version label fixed. Service worker cache bumped so returning visitors get the new files.
