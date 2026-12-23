# Development Log — Iteration 25

- **Iteration ID:** `iteration_25`
- **Date:** `2026-11-22`
- **Specs Directory:** No separate specification; the request in this session defines the scope.

## Summary of Changes

### Added

- **URL preview entry points**: Pasting a single HTTP or HTTPS URL creates a preview block. The editor context menu offers Embed URL, and command mode prioritizes that action when a URL is selected. Running Embed URL with a selected URL inserts the block directly, including when invoked by a custom hotkey.
- **Preview controls**: Independent settings control paste conversion, the editor menu, the command-mode suggestion, and direct insertion from a selection. They are enabled by default and preserve explicit saved opt-outs.

### Changed

- **URL preview default**: URL previews are enabled by default for new settings, while an existing explicit opt-out remains in effect. Preview metadata requests contact the linked site and its image hosts.
- **Literal text protection**: Automatic paste conversion leaves URLs in frontmatter and code as literal text, and does not convert surrounding prose or multiple URLs.

### Fixed

### Tests

- All 489 tests, typecheck, formatting, lint, and production builds passed. Tests cover defaults and saved opt-outs, paste conversion and its opt-out, URL validation, and literal text protection.
- `mise run install:all` installed the plugins into `seam_test_vault`. Live desktop checks exercised URL paste, context-menu insertion, command-mode suggestion, direct command and Palette insertion, and literal paste inside a fenced code block. Runtime and console checks were clean; temporary fixtures were removed.
- Mobile long-touch and physical-device behavior were not tested.
