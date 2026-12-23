# Development Log — Iteration 27

- **Iteration ID:** `iteration_27`
- **Date:** `2026-12-22`
- **Specs Directory:** No separate specification; the request in this session defines the scope.

## Summary of Changes

### Added

- **Paste a plain URL**: Press Cmd+Shift+V on macOS or Ctrl+Shift+V on Windows/Linux to paste a URL as plain text instead of a URL preview. A regular paste still creates the preview.
- **Create notes from filtered searches**: When a search with tags, folders, `@` filters, or custom queries finds no notes, the Palette offers to create a note named after the text you typed. The note gets the search's tags, which are added to its properties, and is created in the folder from the search. Without a folder, it goes to the Fleeting folder, or to the Permanent folder for `@permanent`. Excluded tags are never added. With `OR`, the first alternative is used. If a note with the same name exists, a number is added.

### Changed

- **Tag searches with text**: Text after an inline tag, such as `#projects/idea house`, now narrows the results like text after a folder filter. Previously it was ignored, and every note with the tag appeared.
- **Calendar on mobile**: Keyboard shortcut tooltips are no longer shown on mobile. This includes the previous and next buttons and the period note actions.
- **Custom query creation folder**: Notes created from a custom query whose filter has no folder now go to the Fleeting folder instead of the vault root, like other new notes.

### Fixed

- **URL previews disappearing after restart**:
  - **Root Cause**: Preview metadata was kept only in memory and was downloaded again on every launch. When that request failed, for example while the network was not ready at startup, Seam kept the empty result for the rest of the session, and the preview showed only the URL.
  - **Fix**: Downloaded metadata is saved to `url-previews.json` in the plugin folder, and preview images are saved in the existing disk image cache. Previews render from the cache immediately. They refresh in the background when the cached copy is more than a week old or when the block's URL, title, description, or image changes. A failed download never replaces cached data and is retried after a minute. The cache keeps the 500 most recently downloaded previews.
  - **Verified Scenarios**: A preview saved its metadata and showed its image from the disk cache. After a reload, a cached preview for an unreachable URL still rendered its stored title and description, and the stored entry was not overwritten. Adding a custom title to a block refreshed and updated the cached entry.

### Tests

- New unit tests cover loading the preview cache from disk; refreshes after block edits or when entries are old; failed downloads, the retry delay, and shared downloads; pruning; malformed or unreadable storage; the plain paste shortcut, including non-Latin keyboard layouts, and the paste handler skipping one paste; text applied after inline tags; and create-note suggestions for tags, exclusions, folders, quoted titles, `OR` branches, name conflicts, `@permanent`, and custom queries. All 516 tests, typecheck, formatting, lint, and the production build passed.
- After `mise run install:seam`, Seam was reloaded in `seam_test_vault`. Checks covered the preview cache scenarios above. Cmd+Shift+V and Cmd+V were sent through Chromium's input pipeline over the DevTools protocol: Cmd+Shift+V inserted the raw URL, and Cmd+V inserted a preview block. Calendar navigation had no shortcut tooltips in mobile emulation and kept them on desktop. Selecting the `#projects/idea` tag and typing "A new project for the house" offered creation and created `Fleeting/A new project for the house.md` with the tag in its properties. Create offers also appeared for an inline tag, a folder with a quoted title, `@todo`, and `@permanent`. Runtime errors were clean. Fixtures and the seeded cache entry were removed.
- Physical mobile devices, Windows/Linux Ctrl+Shift+V, and popout windows were not tested.
