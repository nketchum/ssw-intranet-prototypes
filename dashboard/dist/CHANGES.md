# Dashboard Tiles — Changes from Headscape Source

## Overview

Built a single working prototype (`dist/tiles.html`) from Headscape's static Fractal components. The source used separate pages for default and edit views, separate HTML files for list and grid layouts, and separate tile templates for view vs. edit mode. We merged these into one interactive page where everything toggles via CSS classes and JS.

---

## What We Built

### Single-page dashboard (`tiles.html`)
- 9 tiles in an ordered list
- View mode switcher (grid/list) via radio buttons — toggles `tileList--grid` class
- Edit mode toggle button — toggles `tileList--edit` class
- All edit controls (favorite, theme picker, move chevrons) present in HTML, shown/hidden with CSS
- Grid view is the default on page load

### Supporting files
| File | Purpose |
|------|---------|
| `prototype.js` | All dashboard JS — edit toggle, view mode, tile reorder with FLIP animation, section reorder, favorites, theme picker (see detailed changes below) |
| `tiles-edit.css` | Show/hide edit controls, disabled button styles, chevron rotation transition, section mover show/hide and disabled styles, tile truncation (show 6) |
| `dash-edit-btn.css` | Edit button styling (adapted from Headscape's `.button` classes for a `<button>` element) |
| `main.css` | Headscape's full stylesheet, copied as-is |
| `tiles.css` | Extracted subset of relevant CSS rules (currently disabled in favor of main.css) |

---

## Deviations from Headscape

### 1. Separate pages → single page
**Headscape:** Two separate HTML pages — `dashboard--default.html` and `dashboard--edit.html` — linked to each other via the edit button.

**We did:** One page. The edit button toggles `tileList--edit` on the editable `<ol id="tileList">` (not all `.tileList` elements) and swaps its own text between "Edit Dashboard" and "Finish Editing". Also toggles `dashboard--editing` on `<main>` so CSS can show/hide elements outside the tile list (e.g. section mover arrows). CSS handles showing/hiding the edit-only controls.

### 2. `<ul>` → `<ol>`
**Headscape:** Used `<ul class="tileList">` (unordered list).

**We did:** Changed to `<ol>` because the tiles have a meaningful order that the user can rearrange. Semantically more accurate.

### 3. Edit button: `<a>` → `<button>`
**Headscape:** Used an `<a>` tag styled as a button (`class="button button--sm button--outline-secondary"`), linking to the edit page. Included a gear icon.

**We did:** Used a native `<button>` element since it toggles state rather than navigating. No gear icon. Styled in `dash-edit-btn.css`, adapted from Headscape's `.button` / `.button--sm` / `.button--outline-secondary` CSS for a real button (with appearance resets).

### 4. Up/down arrows → left/right chevrons
**Headscape:** Used tall up/down arrow SVGs (22x23 viewBox, arrow-with-stem shape) for `tile__action--moveUp` and `tile__action--moveDown`.

**We did:** Replaced with left/right chevron SVGs (16x16 viewBox, stroke-based). In grid view (3x3), left/right makes more spatial sense than up/down. In list view, JS rotates the chevrons 90deg (clockwise) so they point up/down, matching the stacked layout. The rotation is animated with a 150ms CSS transition. Labels also changed from "Move up"/"Move down" to "Move earlier"/"Move later" — directionally neutral wording that works in both view modes.

### 5. Grid is the default view mode
**Headscape:** Grid was checked by default in the radio buttons, but the edit page loaded in list mode (no `tileList--grid` class).

**We did:** Grid is the default everywhere. The grid radio is `checked`, and the `<ol>` starts with `tileList--grid`. On page load, JS syncs the class with whichever radio the browser actually has checked (handles browser form state caching on refresh).

### 6. View mode toggle works in edit mode
**Headscape:** `prototype.js` excludes `.tileList--edit` from view mode changes (`.not(".tileList--edit")`). The edit page was a separate page that didn't have the grid class.

**We did:** Removed the `.not(".tileList--edit")` exclusion. Since we merged into one page, the single handler covers all `.tileList` elements in both edit and non-edit modes. Users can freely switch between grid and list while editing.

### 7. Removed the grid-hides-non-favorite rule
**Headscape:** `main.css` contains `.tileList--grid .tile__actionListItem:where(:not(.tile__actionListItem--favorite)) { display: none; }` which hides all non-favorite actions in grid mode.

**We did:** Omitted this rule from `tiles-edit.css`. Our show/hide logic is based solely on `tileList--edit`, not view mode. Edit controls should be visible in both grid and list when editing.

### 8. First/last tile move buttons are disabled
**Headscape:** All move buttons were enabled regardless of position.

**We did:** The first tile's left (moveUp) chevron is `disabled`, and the last tile's right (moveDown) chevron is `disabled`. After any reorder, `updateMoveButtons()` recalculates which buttons should be disabled. Disabled buttons get `opacity: 0.3` styling.

### 9. FLIP animation for tile reordering
**Headscape:** Tiles swap instantly on move — the DOM node is removed and re-inserted with no visual transition.

**We did:** Added a FLIP (First-Last-Invert-Play) animation. Before each DOM move, `capturePositions()` records every `.tile`'s bounding rect. After the move, `animateFlip()` compares old vs new positions, applies an inverse `translate()` to snap tiles to their old positions, then transitions to the new positions over 200ms. `.tileList > li` uses `display: contents`, so the `<li>` has no box — all measurements target the `.tile` div inside. Respects `prefers-reduced-motion: reduce` by skipping animation entirely.

### 10. Three moveable sections with reordering
**Headscape:** The moveable section component (`moveableSection__header`, `moveableSection__mover`) exists in the Fractal design system but was not wired to any JS behavior. Each section has up/down arrow buttons in a `.moveableSection__mover` container.

**We did:** Three sections use the moveable section wrapper: "My Favorites" (editable tiles in `<ol>`), "My Recently Accessed" (display-only tiles in `<ul>`), and "SSW Frequently Accessed" (display-only tiles in `<ul>`). JS handlers (`initSectionMover()`) allow reordering via `insertBefore`/`insertAfter`. The mover skips hidden sections (e.g. an empty favorites section hidden by `updateSectionVisibility()`) by using `.prevAll(':visible').first()` / `.nextAll(':visible').first()` instead of `.prev()` / `.next()`. Section mover arrows are hidden by default (`display: none`) and shown when editing via `.dashboard--editing .moveableSection__mover { display: flex }`. First section's "up" button and last section's "down" button are disabled. `updateSectionMoverButtons()` recalculates disabled state after every reorder. `announceSectionMove()` writes to the aria-live region.

### 11. `dashboard--editing` class on `<main>`
**Headscape:** No page-level edit state class.

**We did:** The edit toggle adds/removes `dashboard--editing` on `<main id="main-content">`. This bridges the gap between `tileList--edit` (on the editable `<ol>`) and elements outside the tile list, like section mover arrows which are siblings of the `<ol>`, not children.

### 12. Tile truncation — show max TILE_LIMIT per section
**Headscape:** All tiles are always visible.

**We did:** The maximum visible tiles per section is controlled by a `TILE_LIMIT` constant (currently `6`) at the top of `prototype.js`. CSS hides tiles beyond that limit (`.tileList__item:nth-child(n+7) { display: none }` — the CSS `n+7` value must equal `TILE_LIMIT + 1`). On page load, `initTileLimit()` injects an "All" toggle button after every section's tile list (hidden by default). `updateTileLimits()` then shows the button only for sections exceeding `TILE_LIMIT`, and hides it when the count drops at or below the limit (e.g. after unfavoriting tiles). Clicking "All" adds `tileList--expanded` and changes the button text to "Less"; clicking again collapses. Edit mode auto-expands the editable section so all tiles are accessible for reorder, hiding the toggle button; exiting edit mode re-collapses.

### 13. `data-section-id` and `data-tile-id` attributes
**Headscape:** No unique identifiers on sections or tile list items.

**We did:** Added `data-section-id` to each `<section class="moveableSection">` (`"favorites"`, `"recently-accessed"`, `"frequently-accessed"`) and `data-tile-id` to the `<div class="tile ...">` inside each `<li class="tileList__item">`. IDs represent unique content — tiles that appear in multiple sections share the same `data-tile-id` (IDs `"1"` through `"10"` for 10 unique pages). The `<li>` is a sorting container only — it carries no identity attribute. The `.tile` div is the entity. These are required for serializing dashboard state and for syncing favorite state across sections. In production, tile IDs will map to Drupal node/entity IDs.

### 14. Dashboard state serialization and save placeholders
**Headscape:** No state persistence — purely static pages.

**We did:** Added `serializeDashboardState()` which reads the DOM and produces a JSON object containing `viewMode`, section order (by `data-section-id`), and per-tile `order`, `color`, and `favorite` state (by `data-tile-id`). Only the favorites section serializes tile data — the other sections are display-only and their tile order is server-determined. Added `saveDashboardState()` which calls the serializer, updates section visibility, and logs to console (placeholder). Every user action that changes state calls `saveDashboardState()`: tile move, section move, view mode switch, favorite toggle, and theme color pick. A commented-out `$.ajax` block shows the intended Drupal POST endpoint. A commented-out load block in `$(document).ready()` shows where saved state would be fetched on page load.

### 15. Favorites — cross-section sync, add, and remove
**Headscape:** Favorite button was a simple visual toggle with no cross-section behavior.

**We did:** Favorites are now fully interactive across all three sections:
- **Unfavoriting from favorites:** The tile fades out (200ms opacity), is removed from the DOM, and remaining tiles FLIP-animate into position. Matching tiles in other sections have their hearts unfilled.
- **Unfavoriting from another section:** The heart is unfilled on the clicked tile, the matching tile in favorites fades out and is removed, and any other instances across sections are synced.
- **Favoriting from another section:** The tile is cloned, edit controls (theme picker + move buttons) are injected, it defaults to yellow theme, and it is appended to the end of the favorites list with a fade-in animation. All instances across sections have their hearts filled.
- **Duplicate prevention:** If a tile is already in favorites, clicking favorite elsewhere won't add a duplicate.
- All favorite tiles in the favorites section are pre-filled (hearts filled, `data-favorite="true"`, `aria-pressed="true"`) on page load, with matching tiles in other sections synced.

### 16. Section visibility — hide empty sections
**Headscape:** Sections were always visible regardless of content.

**We did:** `updateSectionVisibility()` hides any `.moveableSection` that has zero `.tileList__item` children and shows sections that have tiles. This runs on page load (to catch server-rendered empty sections) and inside `saveDashboardState()` (so it triggers after every favorite add/remove). This means: unfavoriting every tile in favorites hides the favorites section; favoriting a tile from another section brings it back. Works for all three sections.

---

## Accessibility Additions (NK)

These were not present in the Headscape source and were added for WCAG AA compliance.

### Edit button: `aria-expanded` + `aria-controls`
The edit button declares `aria-expanded="false"` (toggled by JS) and `aria-controls="tileList"`, linking it to the tile list it controls.

### Favorite buttons: `aria-pressed`
All favorite buttons have `aria-pressed` in HTML. Tiles in the favorites section (and their matching tiles in other sections) are pre-filled with `aria-pressed="true"`. JS toggles this alongside `data-favorite` so screen readers announce the pressed/unpressed state. The `setFavoriteState()` helper ensures `aria-pressed` is always kept in sync across all instances of the same tile.

### View mode switcher: `role="radiogroup"` + `aria-labelledby`
Changed from `<form>` + `<fieldset>`/`<legend>` to a `<div role="radiogroup" aria-labelledby="viewModeSwitcherLegend">` with a visually-hidden `<span>` label. The original `<form>` wrapper triggered a WCAG 3.2.2 violation (form without submit button) since the radios act immediately via JS `change` handler — there is no form submission.

### Aria-live region for reorder announcements
Added `<div id="tileAnnounce" class="visually-hidden" aria-live="polite" aria-atomic="true">` after the tile list. Shared by both tile and section reordering. When a tile is moved, `announceTileMove()` writes text like "Advisor / Advisee Information, moved to position 3 of 9". When a section is moved, `announceSectionMove()` writes text like "My Favorites section, moved to position 2 of 3".

### Edit button: `focus-visible` outline
Added a `focus-visible` rule in `dash-edit-btn.css` so keyboard users see a clear `#315D90` outline. Headscape's button styles relied on `box-shadow` alone for focus, which doesn't meet WCAG AA focus indicator requirements.

### Dynamic disabled state on tile move buttons
`updateMoveButtons()` in `prototype.js` recalculates `disabled` on first/last tile move buttons after every reorder, so screen readers and keyboard users get accurate state information.

### Dynamic disabled state on section mover buttons
`updateSectionMoverButtons()` in `prototype.js` disables the first section's "up" button and the last section's "down" button. Recalculated after every section reorder. Disabled section mover buttons also have explicit CSS overrides for `:hover` and `:focus` states (CSS `:hover` still fires on disabled buttons — only click is suppressed).

---

## File Origin Map

| dist/ file | Origin |
|------------|--------|
| `tiles.html` | New — merged from `dashboard--default.html`, `dashboard--edit.html`, `tile.html`, `tile--edit-mode.html`, `tile-list.html`, `tile-grid.html`, plus `moveableSection__header` wrapper from Headscape's moveable section component |
| `prototype.js` | Heavily modified from `src/js/prototype.js` — all dashboard JS consolidated into one file (see `prototype.js` changes below). File header summarizes all SSW additions |
| `prototype.diff` | New — unified diff of `src/js/prototype.js` vs. `dist/prototype.js` for quick review of all JS changes |
| `tiles-edit.css` | New |
| `dash-edit-btn.css` | New — styles adapted from `.button` rules in `src/styles/main.css` |
| `main.css` | Direct copy of `src/styles/main.css` |
| `tiles.css` | New — extracted subset of `main.css` (currently unused) |

---

## `prototype.js` Changes (vs. `src/js/prototype.js`)

The source file's `initPrototype()` was an empty function. All JS is now consolidated into this single file — no separate `tiles-edit.js` or `tiles-animate.js`. The file follows Headscape's original pattern: an IIFE wrapping private functions, all wired up in `$(document).ready()`.

| Function | Source | Dist |
|----------|--------|------|
| `initPrototype()` | Empty | Edit toggle: toggles `tileList--edit` on `#tileList`, swaps button text, toggles `aria-expanded`, toggles `dashboard--editing` on `<main>`, auto-expands/collapses tile truncation for edit mode |
| `updateChevronRotation()` | Did not exist | New — rotates move chevron SVGs: `0deg` in grid, `90deg` in list. Called on edit toggle, view mode change, and page load |
| `initViewModeSwitcher()` | Had `.not(".tileList--edit")` exclusion | Removed the exclusion — one handler covers all `.tileList` elements since we merged into one page. Calls `saveDashboardState()` |
| `updateMoveButtons()` | Did not exist | New — disables first/last tile move buttons after reorder |
| `announceTileMove()` | Did not exist | New — writes tile name and position to `#tileAnnounce` aria-live region |
| `capturePositions()` | Did not exist | New — FLIP step 1: takes a jQuery collection of elements, records `getBoundingClientRect()` for each, returns a Map. Used for both tiles (`list.find('.tile')`) and sections (`$('.moveableSection')`) |
| `animateFlip()` | Did not exist | New — FLIP steps 2-3: takes a jQuery collection + old positions Map, compares old vs new rects, applies inverse translate, transitions to final position (200ms ease). Respects `prefers-reduced-motion`. Shared by tile and section reordering |
| `initTileMover()` | Two separate handlers (up/down), no animation | Unified into a single handler for `.tile__action--moveUp, .tile__action--moveDown` with `isUp` flag. Added FLIP animation, `updateMoveButtons()`, `announceTileMove()`, and `saveDashboardState()` calls |
| `updateSectionMoverButtons()` | Did not exist | New — disables first section's "up" and last section's "down" mover buttons |
| `announceSectionMove()` | Did not exist | New — writes section name and position to `#tileAnnounce` aria-live region |
| `initSectionMover()` | Did not exist | New — single handler for `.moveableSection__moverButton` with `isUp` flag. Skips hidden sections (`.prevAll(':visible').first()`) so invisible empty sections don't block movement. Uses the shared `capturePositions`/`animateFlip` pair (no separate section FLIP functions). Updates disabled states, announces moves, calls `saveDashboardState()` |
| `TILE_LIMIT` | Did not exist | New — constant (`6`) defining max visible tiles per section before truncation. Must match CSS `:nth-child(n+7)` rule |
| `THEME_CLASSES` | Did not exist | New — constant string `'tile--blue tile--navy tile--yellow tile--pink tile--grey'` used by theme picker and clone-to-favorites to avoid repeating the class list |
| `log()` | Did not exist | New — helper for interaction logging. Prints `[Dashboard] action — detail` to console for every click interaction |
| `updateTileLimits()` | Did not exist | New — shows/hides "All" buttons based on current tile count vs `TILE_LIMIT`. Suppresses buttons during edit mode so reordering tiles doesn't flash the button. Hides button and collapses expanded state when count drops to or below limit. Called on page load, on edit mode exit, and inside `saveDashboardState()` |
| `initTileLimit()` | Did not exist | New — injects "All" / "Less" toggle button (hidden by default) after every section's tile list, toggles `tileList--expanded`. `updateTileLimits()` controls visibility |
| `setFavoriteState()` | Did not exist | New — helper that sets all visual/aria attributes on a favorite button (`data-favorite`, `aria-pressed`, title, label, SVG class). Used for cross-section sync |
| `removeFavoriteTile()` | Did not exist | New — helper that fades out a tile (200ms opacity), removes it from the DOM, and FLIP-animates remaining tiles. Respects `prefers-reduced-motion`. Used by both unfavorite paths in `initFavorites()` |
| `editControlsHtml` | Did not exist | New — variable populated from `<template id="editControlsTemplate">` in the HTML on page load. The markup (theme picker + move buttons) lives in the HTML layer, not as a JS string. In production, this template should be rendered by Twig |
| `initFavorites()` | No `aria-pressed`, had `console.log` | Complete rewrite: cross-section favorite sync via `setFavoriteState()`, unfavorite-from-favorites and unfavorite-from-other-section both use `removeFavoriteTile()`, favorite-from-other-section (clone + inject edit controls + append + fade in), duplicate prevention |
| `updateSectionVisibility()` | Did not exist | New — hides sections with no tiles, shows sections with tiles. Called on page load and inside `saveDashboardState()` |
| `initTileThemePicker()` | Unchanged | Calls `saveDashboardState()` after color change |
| `serializeDashboardState()` | Did not exist | New — reads DOM and returns full dashboard state as a plain object (view mode, section order, tile order/color/favorite for favorites section only) using `data-section-id` and `data-tile-id` attributes. Non-favorites sections include `id` and `order` but an empty `tiles` array |
| `saveDashboardState()` | Did not exist | New — calls `updateSectionVisibility()` and `updateTileLimits()`, then `serializeDashboardState()`, logs to console. Placeholder for Drupal `$.ajax` POST |
| `$(document).ready()` | Called `initPrototype`, `initViewModeSwitcher`, `initTileMover`, `initFavorites`, `initTileThemePicker` | Added `initSectionMover()`, `updateSectionMoverButtons()`, `updateSectionVisibility()`, `updateTileLimits()`, `initTileLimit()`, browser form state sync, and commented-out Drupal load placeholder |

---

## Drupal Integration Plan

The prototype currently uses `console.log` as a placeholder for persistence. When integrated into Drupal, the following architecture is anticipated:

### Custom module
A custom Drupal module will own the dashboard functionality. It will provide:
- A **custom database table** storing per-user dashboard state (tile order, section order, tile colors, favorites, view mode)
- **REST API routes** for saving and loading state (POST to save, GET to load)
- **CSRF protection** via Drupal's `X-CSRF-Token` header pattern

### Database schema (anticipated)
The custom table stores state per user. Likely columns:
| Column | Type | Purpose |
|--------|------|---------|
| `uid` | int | Drupal user ID (primary key or part of composite key) |
| `section_order` | text/JSON | Ordered array of section IDs |
| `tile_order` | text/JSON | Per-section ordered arrays of tile IDs |
| `tile_colors` | text/JSON | Map of tile ID → color string |
| `tile_favorites` | text/JSON | Map of tile ID → boolean |
| `view_mode` | varchar | `"grid"` or `"list"` |

Alternatively, this could be normalized into multiple tables (one for sections, one for tiles), but a single JSON-per-user row is simpler for a settings-like payload.

### How save works
1. User performs an action (move tile, toggle favorite, etc.)
2. `saveDashboardState()` calls `serializeDashboardState()` to read the current DOM
3. The serialized JSON is POSTed to the Drupal custom route
4. The module's controller writes to the custom table, keyed by the logged-in user's `uid`

### How load works
Preferred approach: **server-side rendering**. Drupal reads the user's saved state from the custom table and renders the HTML in the correct order with the correct classes already applied. No client-side rearrangement needed, no flash of unstyled/reordered content.

Fallback: **client-side hydration**. On page load, JS fetches the saved state via GET and rearranges the DOM. This would cause a visible flash and is less ideal.

### What maps to what
| Prototype (static) | Drupal (production) |
|---------------------|---------------------|
| `data-tile-id="1"` through `"23"` (placeholder sequential) | Drupal node/entity IDs |
| `data-section-id="favorites"` etc. (hardcoded strings) | Drupal config or taxonomy term IDs |
| `console.log(state)` in `saveDashboardState()` | `$.ajax` POST to custom module route |
| Commented-out `$.ajax` GET in `$(document).ready()` | Server-side rendering by Drupal, or client-side fetch as fallback |
| `tiles.html` (static file) | Drupal Twig template rendering the dashboard |

### Tile truncation ("All" / "Less")
The tile limit (controlled by `TILE_LIMIT` constant, currently `6`) and toggle button are purely a UI feature. The "All" button is dynamically shown/hidden — it appears only when a section has more tiles than `TILE_LIMIT` and disappears when the count drops to or below the limit. The expanded/collapsed state is **not persisted** — every page load starts collapsed. This is intentional: the truncation is a display convenience, not user preference.

### Interaction logging
Every click interaction logs a `[Dashboard]` message to the browser console via the `log()` helper. This aids development and debugging. Messages describe the action and include relevant context (tile name, section name, theme color, etc.).
