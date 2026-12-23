# Changelog

What's new and changed in each Seam release.

## [5.1.1] - 2026-12-22

<!-- iterations: iteration_25..iteration_27 -->

### Added

- **Note tasks**: Run **View tasks for this note** to see the note's tasks in order and press Enter to jump to one. Press Cmd/Ctrl+E to edit, then mark a task completed (`x`), canceled (`-`), moved (`>`), or scheduled (`<`).

!["Tasks view"](https://raw.githubusercontent.com/WillACosta/obsidian-seam/5.1.1/docs/images/v5.1.1/tasks.png)

- **Exact phrase search**: Wrap text in single or double quotes, like `"spec driven - sdd"`, to search for that exact phrase. You can combine it with tags, folders, and `@` searches.

- **Create from any search**: When a tag, folder, or `@` search finds nothing, create a note from the text you typed. The note gets the search's tags and folder.

!["Create a new note"](https://raw.githubusercontent.com/WillACosta/obsidian-seam/5.1.1/docs/images/v5.1.1/create_n_note.png)

- **Faster URL previews**: Paste a URL to turn it into a preview, or select one and choose **Embed URL** from the editor menu. Press Cmd/Ctrl+Shift+V to paste the plain link instead. URLs pasted into code or frontmatter stay as text.

!["URL preview"](https://raw.githubusercontent.com/WillACosta/obsidian-seam/5.1.1/docs/images/v5.1.1/url_prev.png)

### Changed

- **URL previews are on by default** for new installs. If you turned them off, they stay off. Previews contact the linked website to fetch titles and images.
- **Note completion** moved from Note statistics to the tasks view, with a simpler one-line summary.
- **Tag searches with text**: e.g. `#projects/idea house` now shows only tagged notes that also mention "house".
- **Saved searches without a folder** now create notes in your Fleeting folder.
- **Calendar on mobile** no longer shows keyboard shortcut tooltips.

### Fixed

- URL previews no longer disappear after restarting Obsidian. They're saved locally, show offline, and refresh when you edit a preview's details.

## [5.0.0] - 2026-11-06

<!-- iterations: iteration_18..iteration_24 -->

### Added

- **Calendar events and monthly notes**: Add `- [<] Event title` to a Daily Note to show it in `@calendar`. Expand the calendar to full screen, pin daily, weekly, or monthly notes, and use `@thisMonth` to find or create this month's note.

![Calendar events](https://raw.githubusercontent.com/WillACosta/obsidian-seam/5.0.0/docs/images/v5.0.0/calendar_events.png)

- **Tab previews**: Hold Ctrl and press Tab to preview open tabs. Release Ctrl or click a preview to switch tabs. Turn previews off in **Settings → Seam → Interface**.

![Tab previews](https://raw.githubusercontent.com/WillACosta/obsidian-seam/5.0.0/docs/images/v5.0.0/tabs_preview.png)

- **Image Layout**: Arrange images in grid, flex, or masonry galleries. Turn existing image embeds into a layout and expand the gallery to zoom or fit the whole composition.

- **URL previews**: Show links as cards, compact previews, or minimal links. Customize the title, description, and image.

- **Image captions**: Add captions from the Palette or an image's context menu. Edit the caption in your note to update it immediately.

![Image Layout, URL previews, and captions](https://raw.githubusercontent.com/WillACosta/obsidian-seam/5.0.0/docs/images/v5.0.0/img_layout_url_preview.png)

- **Writing tools**: Fold the current heading or list, dim completed tasks, and optionally move newly completed tasks to the end of their list.

Choose your tools in **Settings → Seam → Editor & media**. URL previews and automatic task sorting are off by default.

### Changed

- **Daily task transfers**: Moving unfinished tasks between Daily Notes leaves the originals marked `[>]` and adds unchecked copies to the destination.

- **Note statistics**: See word count, reading time, and task progress in one view. Expand completion with Cmd/Ctrl+Enter or a click.

![Note statistics](https://raw.githubusercontent.com/WillACosta/obsidian-seam/5.0.0/docs/images/v5.0.0/note_stats.png)

- **Outline folding**: Fold a heading in the Palette and its section folds in the note too.
- **Writing statistics**: See words added this month and compare the same days with last month.
- **Back navigation**: Use Cmd+[ on macOS or Ctrl+[ elsewhere. Views opened from commands return to the command list; Backspace keeps editing text.

## [4.0.1] - 2026-11-03

### Fixed

- Improved compatibility with Obsidian’s plugin guidelines while preserving writing statistics and recovery data.


### Added

- **Initialize Seam**: Preview and set up recommended folders, templates, settings, and searches for your vault. Existing notes stay untouched, and configuration backups are kept for recovery.

!["Setup SEAM"](./docs/images/v4.0.0/setup_seam.png)

- **Bookshelf**: Set up a four-view reading dashboard in Obsidian Bases, with `@bookshelf` and `@reading` searches.

!["Bookshelf view"](./docs/images/v4.0.0/boohshelf.gif)

- **Global Statistics**: Explore your note and word totals, writing streaks, activity calendar, and monthly trends. Select a day to see its notes, and sync activity across devices by enabling “Sync all other types” in Obsidian Sync.

!["Global Statistics"](./docs/images/v4.0.0/global_stats.png)

- **Calendar and periodic notes**: Browse Daily Notes with `@calendar`, open or create notes with `@today`, `@yesterday`, `@thisWeek`, and `@thisYear`, and pin up to three notes above the calendar.

!["Calendar view"](./docs/images/v4.0.0/calendar.gif)

- **Daily task transfer**: Move unfinished tasks to tomorrow's Daily Note or bring yesterday's tasks into today, keeping their nested context.
- **Note reports**: View a note's word count, reading time, task completion, and outline in the Universal Palette. Fold outline headings to focus on a section.
- **Delete current note**: Delete the open note with a command that respects your Obsidian deletion settings.
- **Palette pins and command mode**: Pin notes and up to five commands for quick access. Open the Palette directly in command mode with an assignable shortcut.
- **More special searches**: Find recently opened files and notes in your Fleeting or Permanent folders with `@recentlyOpened`, `@fleeting`, and `@permanent`.
- **Create from saved searches**: Create a note directly from an empty saved search, using its folder and positive tag filters.
- **Settings search**: Find settings by name or description and expand or collapse sections.

!["Global Statistics"](./docs/images/v4.0.0/pinned_items.png)

### Changed

- **Palette search**: Optionally show only Markdown files, and choose separately whether to show file extensions and match counts. Title matches are included in the count.
- **Palette and Bases navigation**: Use keyboard shortcuts to open notes in tabs or splits and navigate Base results. Commands and searches can show group names and descriptions.
- **Periodic note creation**: Review a confirmation before creating a missing daily, weekly, or yearly note; you can turn this off in settings.
- **Mobile Palette**: Hide the keyboard with an optional button beside the search field while keeping your search open.
- **Query history**: Up and Down now navigate results instead of cycling through previous searches.

## [4.0.0] - 2026-11-03
<!-- iterations: iteration_11..iteration_17 -->

### Added

- **Initialize Seam**: Preview and set up recommended folders, templates, settings, and searches for your vault. Existing notes stay untouched, and configuration backups are kept for recovery.

!["Setup SEAM"](./docs/images/v4.0.0/setup_seam.png)

- **Bookshelf**: Set up a four-view reading dashboard in Obsidian Bases, with `@bookshelf` and `@reading` searches.

!["Bookshelf view"](./docs/images/v4.0.0/boohshelf.gif)

- **Global Statistics**: Explore your note and word totals, writing streaks, activity calendar, and monthly trends. Select a day to see its notes, and sync activity across devices by enabling “Sync all other types” in Obsidian Sync.

!["Global Statistics"](./docs/images/v4.0.0/global_stats.png)

- **Calendar and periodic notes**: Browse Daily Notes with `@calendar`, open or create notes with `@today`, `@yesterday`, `@thisWeek`, and `@thisYear`, and pin up to three notes above the calendar.

!["Calendar view"](./docs/images/v4.0.0/calendar.gif)

- **Daily task transfer**: Move unfinished tasks to tomorrow's Daily Note or bring yesterday's tasks into today, keeping their nested context.
- **Note reports**: View a note's word count, reading time, task completion, and outline in the Universal Palette. Fold outline headings to focus on a section.
- **Delete current note**: Delete the open note with a command that respects your Obsidian deletion settings.
- **Palette pins and command mode**: Pin notes and up to five commands for quick access. Open the Palette directly in command mode with an assignable shortcut.
- **More special searches**: Find recently opened files and notes in your Fleeting or Permanent folders with `@recentlyOpened`, `@fleeting`, and `@permanent`.
- **Create from saved searches**: Create a note directly from an empty saved search, using its folder and positive tag filters.
- **Settings search**: Find settings by name or description and expand or collapse sections.

!["Global Statistics"](./docs/images/v4.0.0/pinned_items.png)

### Changed

- **Palette search**: Optionally show only Markdown files, and choose separately whether to show file extensions and match counts. Title matches are included in the count.
- **Palette and Bases navigation**: Use keyboard shortcuts to open notes in tabs or splits and navigate Base results. Commands and searches can show group names and descriptions.
- **Periodic note creation**: Review a confirmation before creating a missing daily, weekly, or yearly note; you can turn this off in settings.
- **Mobile Palette**: Hide the keyboard with an optional button beside the search field while keeping your search open.
- **Query history**: Up and Down now navigate results instead of cycling through previous searches.

## [3.0.1] - 2026-10-04
<!-- iterations: iteration_08..iteration_10 -->

!["Seam V3"](docs/images/v3.0.0/seam_v3.gif)

### Added

- **Special Search and custom queries**: Save and pin searches using the Seam search system or an Obsidian Base. Choose which built-in searches appear and reorder them.
- **Obsidian Bases**: Browse Base views directly in the Universal Palette, including on mobile.
- **Combined search**: Search notes and files by name, path, or extension; combine text, tags, saved searches, and `/` folder filters. Results show matching passages and match counts.

!["Combined Search"](docs/images/v3.0.0/combined_search.gif)

- **Special searches**: Find recent files, notes from a date range, today's or yesterday's Daily Note, and tasks. `@todo` results can show task completion percentages.
- **Quick note command**: Create and open a note instantly using the configured Fleeting folder and template.

!["Quick note"](docs/images/v3.0.0/quick_note.gif)

- **Source notes**: Automatically create linked notes for supported documents and images in a chosen folder with your template, or create them from an attachment in the Universal Palette. Find them with `@sources`; embedded PDFs display as continuous pages. Existing files are included when source automation is enabled or the folder changes.

### Changed

- Seam now requires Obsidian **1.13.0** or newer.
- Open search results in a vertical split with `Shift + Enter`.

## [3.0.0] - 2026-10-04
<!-- iterations: iteration_08..iteration_10 -->

!["Seam V3"](docs/images/v3.0.0/seam_v3.gif)

### Added

- **Special Search and custom queries**: Save and pin searches using the Seam search system or an Obsidian Base. Choose which built-in searches appear and reorder them.
- **Obsidian Bases**: Browse Base views directly in the Universal Palette, including on mobile.
- **Combined search**: Search notes and files by name, path, or extension; combine text, tags, saved searches, and `/` folder filters. Results show matching passages and match counts.

!["Combined Search"](docs/images/v3.0.0/combined_search.gif)

- **Special searches**: Find recent files, notes from a date range, today's or yesterday's Daily Note, and tasks. `@todo` results can show task completion percentages.
- **Quick note command**: Create and open a note instantly using the configured Fleeting folder and template.

!["Quick note"](docs/images/v3.0.0/quick_note.gif)

- **Source notes**: Automatically create linked notes for supported documents and images in a chosen folder with your template, or create them from an attachment in the Universal Palette. Find them with `@sources`; embedded PDFs display as continuous pages. Existing files are included when source automation is enabled or the folder changes.

### Changed

- Seam now requires Obsidian **1.13.0** or newer.
- Open search results in a vertical split with `Shift + Enter`.

## [2.0.1] - 2026-09-23

### Changed

- Release screenshots now display in Seam's update window.

## [2.0.0] - 2026-09-23
<!-- iterations: iteration_06..iteration_07 -->

!["Seam v2 Showcase"](./docs/images/v2.0.0/seam_v2_showcase.gif)

### Added

- **Quick Capture**: Create capture shortcuts with your preferred templates and folders.

!["Quick Capture V2"](./docs/images/v2.0.0/quick_add_choices.png)

- **Special searches**: Find documents, images, tasks, code, and untagged notes. Search exact phrases with double quotes.

!["Special Search"](./docs/images/v2.0.0/special_search.png)

- **Exclude tags**: Use `!#tag` to leave matching notes out of your search.

!["Filtering Tags"](./docs/images/v2.0.0/filtering_tags.png)

- **Recent Files**: Browse your ten most recently modified notes.

!["Commands Listing"](./docs/images/v2.0.0/commands_listing.png)

- **Release updates**: Choose when to receive update notices and read release notes in settings.

### Changed

- **Universal Palette**: Clearer search hints and command navigation.
- **Quick Capture settings**: Filter, reorder, duplicate, and customize your capture choices.

## [1.0.4] - 2026-09-15

### Changed

- Clearer English and Brazilian Portuguese guides for getting started and using Seam.

## [1.0.3] - 2026-09-14

### Added

- **Automation timing**: Organize notes when switching notes or after a short delay.
- **Shortcut settings**: See your Palette shortcut and customize it through Obsidian's Hotkeys settings.
- **Visual walkthrough**: Preview Seam's organization and search features in the documentation.
- **Project support**: New sponsorship options.

### Changed

- Seam is now licensed under the GNU General Public License v3.0.

## [1.0.2] - 2026-09-13

### Changed

- Choose your Palette shortcut in Obsidian's Hotkeys settings; no shortcut is assigned by default.
- Improved native settings appearance and support for pop-out windows.

## [1.0.1] - 2026-09-13

### Changed

- Updated Seam's plugin listing information.

## [1.0.0] - 2026-09-13
<!-- iterations: iteration_00..iteration_05 -->

Initial public release of **Seam**.

### Added

- **Automatic organization**: Move notes with `#permanent` and `#archive` on desktop and mobile.
- **Move cleanup**: Remove temporary tags and properties as notes are organized.
- **Universal Palette**: Search titles, note content, and tags from one place.
- **Fleeting notes**: Create notes instantly with an optional template.
- **Palette actions**: Open results in new tabs and run Seam commands.
- **Organization commands**: Archive notes, move them to Permanent, and process pending automations.
- **Personalization**: Customize folders, shortcuts, and search icons.
- **Languages**: English and Brazilian Portuguese.
