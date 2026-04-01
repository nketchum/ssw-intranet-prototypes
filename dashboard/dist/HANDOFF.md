# Dashboard Tiles Prototype — Handoff Report

**Author:** NK (Senior Full-Stack Developer, SSW Web Team)
**Assisted by:** Claude AI
**Date:** February 2026
**Scope:** Interactive prototype for customizable dashboard tiles, built from Headscape's Fractal design system

---

## Executive Summary

We built a fully working single-page prototype of a customizable tile dashboard in roughly one session, starting from Headscape's static Fractal component library. The prototype demonstrates every planned user interaction — tile reordering, section reordering, favorites, color theming, view mode switching, edit mode — with WCAG AA accessibility and animated transitions. It runs as a flat HTML/CSS/JS page with zero build tools or server dependencies.

The prototype is ready for Drupal integration. All persistence is stubbed with `console.log` and commented-out `$.ajax` calls. The HTML uses `data-tile-id` and `data-section-id` attributes that will map to Drupal entity IDs. The next developer's job is to build the custom Drupal module that stores and serves this state, wire up the AJAX endpoints, and convert the HTML to a Twig template.

---

## What the Prototype Does

Open `dist/tiles.html` in a browser. You'll see:

1. **Three tile sections** — "My Favorites" (9 tiles, editable), "My Recently Accessed" (4 tiles, display-only), "SSW Frequently Accessed" (10 tiles, display-only). Tiles that represent the same content share the same `data-tile-id` across sections (10 unique IDs).
2. **View mode switcher** — radio buttons toggle between grid (3-column) and list layouts. Works in both view and edit mode.
3. **Tile truncation** — each section shows a maximum of `TILE_LIMIT` tiles (currently 6, set as a constant in `prototype.js`). Sections with more get an "All" button that expands to show everything, then becomes "Less" to re-collapse. The button appears/disappears dynamically as tiles are added or removed. Always starts collapsed on page load (not persisted — this is intentional).
4. **Edit mode** — the "Edit Dashboard" button reveals tile controls (move, favorite, theme picker) and section reorder arrows. Button text changes to "Finish Editing".
5. **Tile reordering** — left/right chevrons (grid) or up/down chevrons (list) swap tiles with a smooth FLIP animation. First and last tiles have their boundary buttons disabled.
6. **Section reordering** — up/down arrows on each section header swap entire sections. First section's up and last section's down are disabled.
7. **Favorites** — heart toggle on each tile. Favoriting a tile from any section adds it to the favorites list (cloned with edit controls). Unfavoriting from any section removes it from favorites (fade-out animation). Hearts stay synced across all instances of the same tile. Unfavoriting every tile hides the favorites section; favoriting a new tile brings it back.
8. **Section visibility** — sections with no tiles are automatically hidden (on page load and after any state change). This applies to all three sections.
9. **Theme picker** — 5-color swatch dropdown per tile (blue, navy, yellow, pink, grey) using native `<details>/<summary>`.
10. **State logging** — every action that changes dashboard state logs a serialized JSON object to the browser console. Only the favorites section includes tile data in the payload — the other sections are display-only. This is the exact payload that will be POSTed to Drupal.

---

## File Inventory

All files live in `dist/`. No build step. No dependencies beyond jQuery (loaded from CDN in the HTML).

| File | Lines | Role | Origin |
|------|-------|------|--------|
| `tiles.html` | ~1337 | The prototype page — all HTML | New. Merged from 6+ Headscape source components |
| `prototype.js` | ~603 | All dashboard JavaScript | Heavily modified from Headscape's empty `src/js/prototype.js` |
| `prototype.diff` | ~660 | Unified diff (src vs. dist) | New. Quick reference for all JS changes vs. Headscape original |
| `tiles-edit.css` | ~95 | Edit mode styles, tile truncation, section mover visibility, grid edit layout | New |
| `dash-edit-btn.css` | ~37 | Edit button styling | New. Adapted from Headscape's `.button` classes for a native `<button>` |
| `main.css` | ~5800 | Headscape's full stylesheet | Direct copy of `src/styles/main.css`, unmodified |
| `tiles.css` | ~310 | Extracted CSS subset | New but currently unused (commented out in HTML, `main.css` used instead) |
| `CHANGES.md` | ~214 | Detailed technical changelog | New. Documents every deviation from Headscape source |

### What you can ignore

- `tiles.css` — unused extraction experiment. Can be deleted.
- `src/` — read-only Headscape Fractal source. Reference only. Don't modify.

---

## Architecture at a Glance

### CSS class-driven state

Everything toggles via CSS classes. No element is created or destroyed for state changes — only classes are added/removed and DOM order changes for reordering.

| Class | Applied to | Toggled by | Purpose |
|-------|-----------|------------|---------|
| `tileList--edit` | `<ol id="tileList">` | Edit button JS | Shows edit controls on tiles |
| `tileList--grid` | All `.tileList` elements | View mode radio JS | Switches grid/list layout |
| `dashboard--editing` | `<main id="main-content">` | Edit button JS | Shows section mover arrows (outside tile list) |
| `tileList--expanded` | Individual `.tileList` | "All"/"Less" button JS + edit toggle | Reveals tiles beyond the 6th |
| `tile--{color}` | `.tile` div | Theme picker JS | Sets tile background color |

### JavaScript structure

`prototype.js` is a single IIFE wrapping private functions, all wired up in `$(document).ready()`. It follows Headscape's original pattern. Key functions:

- **`initPrototype()`** — edit toggle handler
- **`initViewModeSwitcher()`** — grid/list radio handler
- **`capturePositions()` / `animateFlip()`** — unified FLIP animation pair, takes any jQuery collection (tiles or sections)
- **`initTileMover()`** — single handler for both up/down tile reorder with FLIP animation
- **`initSectionMover()`** — single handler for both up/down section reorder, skips hidden sections (so empty hidden sections don't block movement), reuses the same FLIP pair
- **`setFavoriteState()`** — helper to set all visual/aria attributes on a favorite button (used for cross-section sync)
- **`removeFavoriteTile()`** — helper to fade out, remove, and FLIP-animate remaining tiles (used by both unfavorite paths)
- **`initFavorites()`** — heart toggle with cross-section sync, add-to-favorites (clone + inject edit controls), remove-from-favorites (via `removeFavoriteTile`), section visibility updates
- **`updateSectionVisibility()`** — hides sections with no tiles, shows sections with tiles
- **`updateTileLimits()`** — shows/hides "All" buttons based on current tile count vs `TILE_LIMIT`. Suppresses buttons during edit mode
- **`initTileThemePicker()`** — color swatch picker
- **`initTileLimit()`** — injects "All"/"Less" toggle buttons (hidden by default); `updateTileLimits()` controls visibility
- **`serializeDashboardState()`** — reads DOM, returns state as JSON (tile data for favorites section only)
- **`saveDashboardState()`** — updates section visibility and tile limits, calls serializer, logs to console (placeholder for AJAX)
- **`THEME_CLASSES`** — constant listing all `tile--{color}` classes, used by theme picker and clone-to-favorites
- **`log()`** — interaction logging helper, prints `[Dashboard] action — detail` to console

### Data attributes

```html
<section class="moveableSection" data-section-id="favorites">
  <li class="tileList__item">
    <div class="tile tile--yellow" data-tile-id="1">
```

- `data-section-id` — string identifier for each section ("favorites", "recently-accessed", "frequently-accessed")
- `data-tile-id` — numeric ID for each unique tile ("1" through "10"), placed on the `.tile` div (the entity), not the `<li>` (the sorting container). Tiles representing the same content share the same ID across sections — this is how JS syncs favorite state.

**In production, these map to Drupal entity IDs.** The IDs identify *what* a tile/section is. Order comes from DOM position, read at save time by `serializeDashboardState()`.

### Serialized state format

Every user action that changes state calls `saveDashboardState()`, which produces:

```json
{
  "viewMode": "grid",
  "sections": [
    {
      "id": "favorites",
      "order": 0,
      "tiles": [
        { "id": "1", "order": 0, "color": "yellow", "favorite": true },
        { "id": "2", "order": 1, "color": "blue",   "favorite": true }
      ]
    },
    {
      "id": "recently-accessed",
      "order": 1,
      "tiles": []
    },
    {
      "id": "frequently-accessed",
      "order": 2,
      "tiles": []
    }
  ]
}
```

Only the favorites section includes tile data — the other sections are display-only with server-determined tile order. Section order is still tracked for all sections. This is the exact payload that should be POSTed to the Drupal endpoint.

---

## Accessibility (WCAG AA)

These are baked in, not afterthoughts. The Drupal integration must preserve all of them.

| Feature | Implementation |
|---------|---------------|
| Edit button state | `aria-expanded` + `aria-controls="tileList"` |
| Favorite state | `aria-pressed` on each heart button, toggled by JS. Pre-filled for all tiles in favorites section and their matching tiles in other sections |
| View mode grouping | `<div role="radiogroup" aria-labelledby="viewModeSwitcherLegend">` with visually-hidden `<span>` label. Changed from `<form>`+`<fieldset>` to avoid WCAG 3.2.2 (form without submit button) |
| Reorder announcements | `<div id="tileAnnounce" aria-live="polite" aria-atomic="true">` — shared by tile and section reordering |
| Focus indicator | `focus-visible` outline on edit button (in `dash-edit-btn.css`) |
| Disabled boundaries | First/last tile move buttons and section mover buttons are `disabled` with `opacity: 0.3`. Recalculated after every reorder. |
| Disabled hover override | CSS explicitly prevents interactive appearance on disabled section mover buttons (`:hover` fires on disabled buttons — only click is suppressed) |
| Reduced motion | FLIP animation checks `prefers-reduced-motion: reduce` and skips entirely |

---

## What's Placeholder vs. Production-Ready

### Production-ready (keep as-is)

- All HTML structure and BEM class naming
- All CSS in `tiles-edit.css` and `dash-edit-btn.css`
- All JS logic (event handlers, FLIP animation, state management, accessibility)
- The serialized state format
- `data-section-id` attribute names and pattern (values will change to real Drupal IDs)
- `data-tile-id` attribute names and pattern (values will change to real Drupal entity IDs)

### Placeholder (must be replaced)

| What | Where | Replace with |
|------|-------|-------------|
| `console.log('Dashboard state saved:', state)` | `prototype.js` line 356 | `$.ajax` POST to Drupal custom route |
| Commented-out `$.ajax` POST block | `prototype.js` lines 359-367 | Uncomment and configure with real endpoint |
| Commented-out `$.ajax` GET block | `prototype.js` lines 380-390 | Server-side rendering (preferred) or client-side fetch |
| `data-tile-id="1"` through `"10"` | `tiles.html` on each `.tile` div | Drupal node/entity IDs |
| `data-section-id="favorites"` etc. | `tiles.html` on each `<section>` | Drupal config or taxonomy term IDs |
| Static HTML tile content | `tiles.html` | Twig template rendering from Drupal data |
| jQuery CDN `<script>` | `tiles.html` `<head>` | Drupal's bundled jQuery (already available in Drupal themes) |

---

## Drupal Integration Roadmap

### 1. Custom module

Create a custom Drupal module (e.g. `ssw_dashboard`) that owns:

- A **custom database table** storing per-user dashboard state
- **REST API routes** for save (POST) and optionally load (GET)
- **CSRF protection** via Drupal's `X-CSRF-Token` header pattern
- A **Twig template** that renders the dashboard HTML server-side in the user's saved order

### 2. Database schema

Single table, one row per user:

| Column | Type | Purpose |
|--------|------|---------|
| `uid` | int (PK) | Drupal user ID |
| `section_order` | text/JSON | Ordered array of section IDs |
| `tile_order` | text/JSON | Per-section ordered arrays of tile IDs |
| `tile_colors` | text/JSON | Map of tile ID to color string |
| `tile_favorites` | text/JSON | Map of tile ID to boolean |
| `view_mode` | varchar | `"grid"` or `"list"` |

Alternatively, store the entire serialized state JSON in one column. The structure is already defined by `serializeDashboardState()`.

### 3. Save flow

1. User performs an action (move tile, toggle favorite, etc.)
2. `saveDashboardState()` calls `serializeDashboardState()` to snapshot the DOM
3. The serialized JSON is POSTed to the custom module's route (e.g. `/api/dashboard/save`)
4. The module controller writes to the custom table, keyed by the logged-in user's `uid`

### 4. Load flow (preferred: server-side rendering)

Drupal reads the user's saved state from the custom table and renders the Twig template with:
- Sections in saved order
- Tiles in saved order within each section
- Correct `tile--{color}` classes applied
- Correct `data-favorite` and `aria-pressed` values
- Correct view mode radio checked and `tileList--grid` class present/absent

This avoids any client-side flash of unstyled/reordered content.

**Fallback** (if server-side isn't feasible): client-side hydration via `$.ajax` GET on page load, rearranging the DOM to match saved state. The commented-out block in `$(document).ready()` shows the pattern.

### 5. Convert HTML to Twig

`tiles.html` becomes a Drupal Twig template. The tile content (titles, URLs, icons) will come from Drupal entities. The repetitive tile markup becomes a Twig loop:

```twig
{% for tile in section.tiles %}
  <li class="tileList__item" data-tile-id="{{ tile.id }}">
    <div class="tile tile--{{ tile.color }}">
      {# tile content #}
    </div>
  </li>
{% endfor %}
```

### 6. What does NOT get persisted

- **Tile truncation state** (expanded/collapsed) — always starts collapsed. The "All" button only appears when a section exceeds `TILE_LIMIT`. This is intentional UX, not a user preference.
- **Edit mode** — always starts in view mode on page load.
- **Recently Accessed / Frequently Accessed tile order** — these sections are display-only; their tile order is server-determined and not included in the save payload.

---

## Technical Gotchas for the Next Developer

1. **`display: contents` on `<li>` elements.** Headscape's `main.css` uses `display: contents` on `.tileList > li`, which means the `<li>` has no box model. The `.tile` div inside is the actual grid item. All position measurements (FLIP animation) target `.tile`, not `<li>`. Don't add padding/margin/border to the `<li>` — it won't render.

2. **CSS `:hover` fires on disabled buttons.** The `disabled` attribute only suppresses click — hover styles still apply. `tiles-edit.css` has explicit overrides for `.moveableSection__moverButton:disabled:hover` to prevent the interactive appearance. If you add new disabled buttons, remember this.

3. **`tileList--edit` vs. `dashboard--editing`.** Two separate edit state classes exist because edit controls live at different DOM levels. `tileList--edit` is on the `<ol id="tileList">` (for tile edit controls). `dashboard--editing` is on `<main>` (for section mover arrows, which are siblings of the `<ol>`, not children). Both are toggled by the same edit button click.

4. **Browser form state caching.** On page refresh, browsers may restore the previously checked radio button without firing a `change` event. The `$(document).ready()` block explicitly syncs the `tileList--grid` class with whatever radio is actually checked.

5. **FLIP animation and `prefers-reduced-motion`.** The FLIP check is a one-time `window.matchMedia` read at script load. If you need to support dynamic changes (user toggles reduced motion while page is open), switch to checking on each animation call.

6. **jQuery is required.** The prototype uses jQuery throughout (Headscape's choice). Drupal ships jQuery, so this isn't a problem for integration. Don't try to rewrite it in vanilla JS unless there's a specific reason.

7. **The "All"/"Less" buttons are JS-injected and dynamic.** They don't exist in the HTML. `initTileLimit()` creates a hidden button for every section on page load. `updateTileLimits()` then shows the button only when a section has more than `TILE_LIMIT` tiles (currently 6) and hides it when the count drops to or below the limit. The limit is set by the `TILE_LIMIT` constant at the top of `prototype.js` — the CSS `:nth-child(n+7)` rule in `tiles.css` must stay in sync (`n+7` = `TILE_LIMIT + 1`). The Twig template doesn't need to include these buttons — just make sure `prototype.js` runs after the DOM is ready.

8. **Only the first section is editable.** "My Favorites" uses `<ol id="tileList">` and has edit controls. The other two sections use plain `<ul>` with no edit controls. The edit toggle only targets `#tileList`. If you need to make other sections editable, replicate the pattern.

9. **Tiles cloned into favorites get edit controls injected.** When a tile is favorited from another section, `initFavorites()` clones the `<li>` and appends theme picker + move button HTML read from `<template id="editControlsTemplate">` in the page. The markup lives in HTML, not JS — `editControlsHtml` is populated once in `$(document).ready()` via `$('#editControlsTemplate').html()`. In production, this template should be rendered by Twig. If the edit control markup changes, update the `<template>` tag.

10. **Shared `data-tile-id` across sections.** Tiles that represent the same content have the same `data-tile-id` in all sections. This is how JS syncs favorite hearts across sections. Drupal must render the same entity ID for a tile regardless of which section it appears in.

11. **Empty sections are hidden automatically.** `updateSectionVisibility()` runs on page load and after every state save. If Drupal renders a section with no tiles (e.g. a new user with no favorites), the section will be hidden by JS. No server-side conditional rendering needed.

12. **Section movers skip hidden sections.** `initSectionMover()` uses `.prevAll(':visible').first()` / `.nextAll(':visible').first()` rather than `.prev()` / `.next()`. This prevents a hidden section (e.g. empty favorites) from acting as a phantom blocker that absorbs a move click with no visible effect.

---

## How We Built This

This prototype was developed collaboratively — an experienced full-stack developer (NK) directing architecture, UX decisions, and accessibility requirements, with Claude AI handling code generation, bulk edits, and documentation. The workflow was:

1. **NK provided architectural direction** — what to merge, how state should work, what the UX should be, which Headscape patterns to follow vs. deviate from
2. **Claude generated code** — JS functions, CSS rules, HTML modifications, always following Headscape's existing conventions (BEM naming, jQuery patterns, IIFE structure)
3. **NK reviewed and iterated** — rejected approaches that weren't elegant enough (e.g., one-way "All" button), requested changes to layout and behavior, confirmed accessibility requirements
4. **Claude documented** — CHANGES.md, inline comments explaining *why* not just *what*, this handoff report

The result is a prototype that would have taken days of solo development, completed in a few hours, with thorough documentation and accessibility built in from the start.

---

## Files to Read

If you're picking this up, read in this order:

1. **This file** — you're here
2. **`CHANGES.md`** — detailed technical changelog with every deviation from Headscape, function-by-function diff table, and the full Drupal integration plan
3. **`prototype.js`** — all the JS, well-commented
4. **`tiles-edit.css`** — all custom CSS, well-commented
5. **`tiles.html`** — the working prototype (open in browser first, then read source)
6. **`dash-edit-btn.css`** — small file, read once

You probably don't need to read `main.css` (Headscape's full stylesheet — large and unmodified) or `tiles.css` (unused).
