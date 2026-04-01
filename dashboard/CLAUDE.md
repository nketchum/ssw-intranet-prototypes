# CLAUDE.md

## Project

University of Michigan School of Social Work intranet migration from Drupal 7 to Drupal 11. This repository contains the dashboard tile system — a reorderable, personalized tile interface for staff, faculty, and students.

## Tech stack

- **CMS**: Drupal 11
- **JS**: jQuery (ships with Drupal 11), vanilla JS. No React. No Node dependencies unless absolutely necessary.
- **CSS**: SCSS compiled via the theme's build pipeline. Standalone CSS files exist for prototyping with stub design tokens.
- **Templates**: Twig (Drupal's templating engine)
- **Accessibility**: WCAG 2.1 AA compliance required. Screen reader support is a first-class concern, not an afterthought.

## Architecture decisions (do not revisit)

These have been discussed, decided, and ratified. Do not suggest alternatives.

- **`<ol>` with `role="list"`** for the tile container. Not `<ul>`, not `<table>`, not `role="grid"`. Order is user-defined and meaningful.
- **`role="listitem"` on each `<li>`** as a safeguard for `display: contents` stripping list semantics.
- **Sequential reordering, not directional**. Classes are `--moveEarlier` / `--moveLater`. Labels say "earlier/later", never "up/down/left/right". JS does `insertBefore`/`insertAfter` and is view-mode-agnostic.
- **Chevron icons** (‹ ›) for move buttons, not arrows. Non-directional visual metaphor that works in both list and grid layouts.
- **`data-tile-id` on each `<li>`** for persistence. `onOrderChanged()` fires with an ID array after every reorder.
- **`aria-live="polite"` region** announces position changes. Format: "[Tile name], moved to position N of M."
- **No drag-and-drop for MVP**. Architecture supports adding SortableJS later without refactoring.
- **CSS Grid for grid view, default flow for list view**. The toggle adds/removes `tileList--grid` class. JS is identical in both modes.

## Code conventions

### HTML / Twig
- BEM naming: `.block__element--modifier` (e.g., `.tile__action--moveEarlier`)
- All interactive elements must have `aria-label` that includes the tile name for screen reader context
- SVG icons wrapped in `<i class="icon" aria-hidden="true">` following Headscape's pattern
- `<button>` elements for all actions, never `<a>` unless it navigates

### SCSS / CSS
- Use Headscape's design tokens: `$spacing-xs`, `$primary`, `$grey`, etc.
- Chevron SVGs use `stroke` not `fill` — hover/active states must target both `fill` and `stroke`
- Do not use CSS `order` or `grid-area` to visually reorder items differently from DOM order
- `.visually-hidden` class for screen-reader-only content (Drupal's Claro theme provides this)

### JavaScript
- jQuery IIFE pattern: `(function ($) { 'use strict'; ... })(jQuery);`
- In production, use `Drupal.behaviors` instead of `$(document).ready()`
- Event delegation via `$(document).on('click', '.selector', handler)` — not direct binding
- DOM node movement is the source of truth for order. Never use data attributes or arrays as the canonical order — read order from the DOM.
- `announce()` helper for all user-facing state changes that need screen reader feedback
- No `console.log` in committed code (commented stubs are fine)

## File structure

```
dashboard-list-main.html   # Standalone prototype page (loads jQuery CDN)
dashboard-tiles.css         # Compiled CSS with stub design tokens
dashboard-tiles.scss        # Source SCSS (uses Headscape variables/mixins)
prototype.js                # All tile JS (reorder, favorites, theme, view toggle)
```

## Headscape design tokens (stub values for standalone dev)

```
$primary:   #00274C       $spacing-2xs: 0.25rem
$secondary: #00274C       $spacing-xs:  0.5rem
$blue:      #1E6AC2       $spacing-sm:  0.75rem
$navy:      #00274C       $spacing-xl:  2rem
$pink:      #C2185B       $border-accent-width: 0.2rem
$grey:      #999999       $grid-gutter-small:   0.75rem
$grey--dark: #666666
```

Mixins: `typescale('sm'|'lg')`, `line-height('compact')`, `link--stretched-before`

## Testing requirements

- NVDA + Firefox: verify `aria-live` announcements on reorder, edge-of-list feedback
- VoiceOver + Safari: same
- Keyboard-only navigation: tab through all tiles, confirm focus management after move
- Verify `display: contents` + `role="listitem"` preserves list semantics in all tested combos
- Grid and list views must produce identical screen reader experience (same item sequence, same announcements)

## What not to do

- Do not add React, Vue, or any frontend framework
- Do not add Node.js build dependencies unless there is no alternative
- Do not use `localStorage` or `sessionStorage` for order persistence — this will be server-side via Drupal
- Do not use CSS `order` property to rearrange tiles visually
- Do not use `aria-grabbed` / `aria-dropeffect` (deprecated, and we're not doing drag-and-drop)
- Do not recommend HTML `<table>` for this component (already discussed and rejected)
- Do not strip the `role="list"` / `role="listitem"` attributes — they exist to fix a real `display: contents` bug
