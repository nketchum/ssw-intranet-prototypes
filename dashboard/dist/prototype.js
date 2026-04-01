// noinspection JSDeprecatedSymbols

/* NOTE: This file is just for demo purposes,
// to help show how UI interactions could work,
// assuming nothing about the intended integration
//
// It is NOT intended as production code!
//
*/

// ---------------------------------------------------------------------------
// SSW customizations (NK) — see prototype.diff for a full unified diff
// ---------------------------------------------------------------------------
// Headscape's original (src/js/prototype.js) was a minimal skeleton: basic
// view-mode toggle, tile reorder via insertBefore/After, a simple favorites
// toggle, and a theme picker — no animation, no persistence, no accessibility.
//
// This version adds:
//   - FLIP animation for tile and section reordering (capturePositions/animateFlip)
//   - Section reordering with mover buttons (initSectionMover)
//   - Tile truncation with dynamic "All"/"Less" toggle (initTileLimit)
//   - Cross-section favorite syncing via shared data-tile-id
//   - Clone-and-inject pattern to add tiles to favorites from other sections
//   - Dashboard state serialization for future Drupal AJAX persistence
//   - WCAG AA accessibility: aria-pressed, aria-live announcements, disabled
//     states on boundary buttons, aria-expanded on edit toggle
//   - prefers-reduced-motion support throughout all animations
//   - Console interaction logging via log() helper
//
// Key conventions:
//   - "NK:" prefix on comments marks SSW-specific decisions or known issues
//   - data-tile-id identifies a tile across sections; data-section-id identifies sections
//   - saveDashboardState() is the single exit point after any user action —
//     it updates visibility, truncation buttons, serializes, and logs
// ---------------------------------------------------------------------------

(function ($) {

	// Maximum tiles shown per section before truncation.
	// Must match the CSS :nth-child(n+N+1) rule in tiles.css.
	let TILE_LIMIT = 6;

	// Theme modifier classes used by Headscape's tile--{color} pattern.
	let THEME_CLASSES = 'tile--blue tile--navy tile--yellow tile--pink tile--grey';

	// --- Interaction logging ---

	let log = function (action, detail) {
		console.log('[Dashboard]', action + (detail ? ' — ' + detail : ''));
	}

	// --- Edit mode toggle ---

	// NK: Headscape's original was an empty stub. This now toggles edit mode
	// on the editable tile list, manages the page-level editing class, and
	// auto-expands/collapses truncation so all tiles are reachable during edit.
	let initPrototype = function () {
		$(document).on('click', '#editDashboard', function () {
			// Only toggle edit mode on the editable tile list, not all .tileList elements.
			// Other sections have display-only tiles with no edit controls.
			let $list = $('#tileList');
			$list.toggleClass('tileList--edit');
			let isEditing = $list.hasClass('tileList--edit');
			log('Edit mode', isEditing ? 'entered' : 'exited');
			$(this).text(isEditing ? 'Finish Editing' : 'Edit Dashboard');
			$(this).attr('aria-expanded', isEditing); // NK: Toggle aria-expanded for accessibility

			// Toggle page-level edit state on <main> so CSS can show/hide
			// elements outside the tileList (e.g. section mover arrows)
			$('#main-content').toggleClass('dashboard--editing', isEditing);

			// Auto-expand/collapse tile truncation so all tiles are
			// accessible for reorder during edit mode
			let $showAllBtn = $list.siblings('.tileList__showAll');
			if (isEditing) {
				$list.addClass('tileList--expanded');
				$showAllBtn.hide();
			} else {
				$list.removeClass('tileList--expanded');
				updateTileLimits(); // re-evaluate whether "All" buttons should show
			}

			updateChevronRotation();
		});
	};

	// --- View mode switching ---

	// Rotate chevron SVGs to match the current view mode:
	// grid = left/right (0deg), list = up/down (90deg clockwise)
	let updateChevronRotation = function () {
		let isGrid = $('.tileList').hasClass('tileList--grid');
		let rotation = isGrid ? 'rotate(0deg)' : 'rotate(90deg)';
		$('.tile__action--moveUp svg, .tile__action--moveDown svg').css('transform', rotation);
	}

	let initViewModeSwitcher = function () {
		// Headscape's original excluded .tileList--edit because edit was a
		// separate page. We merged into one page, so one handler covers both.
		$(document).on('change', 'input[name="viewModeSwitcher__radio"]', function () {
			let viewMode = $(this).val();
			log('View mode', viewMode);

			$('.tileList').toggleClass('tileList--grid', viewMode === 'grid');

			updateChevronRotation();
			saveDashboardState(); // persist view mode preference
		});
	}

	// --- Tile reordering ---

	// NK: Added for accessibility — updates disabled state on first/last move buttons after reorder
	let updateMoveButtons = function (list) {
		let items = list.children();
		let lastIndex = items.length - 1;
		items.each(function (index) {
			$(this).find('.tile__action--moveUp').prop('disabled', index === 0);
			$(this).find('.tile__action--moveDown').prop('disabled', index === lastIndex);
		});
	}

	// NK: Added for accessibility — announces tile reorder to screen readers via aria-live region
	let announceTileMove = function (item, list) {
		let position = item.index() + 1;
		let total = list.children().length;
		let tileName = item.find('.tile__link').text().trim();
		$('#tileAnnounce').text(tileName + ', moved to position ' + position + ' of ' + total);
	}

	// FLIP animation for DOM reordering (tiles and sections)
	//
	// CSS can't animate DOM moves (insertBefore/insertAfter destroy the
	// element's layout position), so we use the FLIP technique:
	//   1. capturePositions() — record every element's bounding rect before the move
	//   2. (the DOM move happens)
	//   3. animateFlip() — compare old vs new rects, apply an inverse translate,
	//      then transition to the final position
	//
	// For tiles: pass list.find('.tile') — .tileList > li uses display:contents
	// (main.css) so the <li> has no box; we measure the .tile div inside.
	// For sections: pass $('.moveableSection') directly.

	let reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	let capturePositions = function (elements) {
		let positions = new Map();
		elements.each(function () {
			positions.set(this, this.getBoundingClientRect());
		});
		return positions;
	}

	let animateFlip = function (elements, oldPositions) {
		if (reducedMotion) return;

		elements.each(function () {
			let el = this;
			let oldRect = oldPositions.get(el);
			if (!oldRect) return;

			let newRect = el.getBoundingClientRect();
			let dx = oldRect.left - newRect.left;
			let dy = oldRect.top - newRect.top;

			if (dx === 0 && dy === 0) return;

			// Invert: snap to old position instantly (no transition)
			el.style.transition = 'none';
			el.style.transform = 'translate(' + dx + 'px, ' + dy + 'px)';

			// Force reflow so the browser registers the starting transform
			el.offsetHeight;

			// Play: animate to the real (new) position
			el.style.transition = 'transform 200ms ease';
			el.style.transform = '';

			// Clean up inline styles once the animation finishes
			el.addEventListener('transitionend', function handler() {
				el.style.transition = '';
				el.removeEventListener('transitionend', handler);
			});
		});
	}

	let initTileMover = function () {
		$(document).on('click', '.tile__action--moveUp, .tile__action--moveDown', function () {
			let isUp = $(this).hasClass('tile__action--moveUp');
			let list = $(this).closest('.tileList');
			let item = $(this).closest('.tileList__item');
			let index = item.index();
			let canMove = isUp ? index > 0 : index < list.children().length - 1;

			if (canMove) {
				log('Tile move ' + (isUp ? 'up' : 'down'), item.find('.tile__link').text().trim());
				let sibling = list.children().eq(isUp ? index - 1 : index + 1);
				let tiles = list.find('.tile');
				let positions = capturePositions(tiles);
				if (isUp) { item.insertBefore(sibling); } else { item.insertAfter(sibling); }
				animateFlip(tiles, positions);
				$(this).focus();
				updateMoveButtons(list);
				announceTileMove(item, list);
				saveDashboardState(); // persist tile order
			}
		});
	}

	// --- Section reordering (moveable sections) ---

	// NK: Updates disabled state on first/last section mover buttons.
	// The first section's "up" and last section's "down" should be disabled
	// so users know they can't move beyond the boundary.
	let updateSectionMoverButtons = function () {
		let sections = $('.moveableSection');
		let lastIndex = sections.length - 1;
		sections.each(function (index) {
			// Each section has two .moveableSection__moverButton: up (first) and down (second)
			let buttons = $(this).find('.moveableSection__moverButton');
			buttons.eq(0).prop('disabled', index === 0);       // up button
			buttons.eq(1).prop('disabled', index === lastIndex); // down button
		});
	}

	// NK: Announces section reorder to screen readers via aria-live region
	let announceSectionMove = function (section) {
		let position = section.index('.moveableSection') + 1;
		let total = $('.moveableSection').length;
		let sectionName = section.find('.moveableSection__title').text().trim();
		$('#tileAnnounce').text(sectionName + ' section, moved to position ' + position + ' of ' + total);
	}

	let initSectionMover = function () {
		// Moveable section buttons are ordered: first = up, second = down.
		// We use index within the parent .moveableSection__mover to distinguish.
		$(document).on('click', '.moveableSection__moverButton', function () {
			let section = $(this).closest('.moveableSection');
			let isUp = $(this).index() === 0;
			let sibling = isUp ? section.prevAll('.moveableSection:visible').first() : section.nextAll('.moveableSection:visible').first();

			if (sibling.length) {
				let sectionName = section.find('.moveableSection__title').text().trim();
				log('Section move ' + (isUp ? 'up' : 'down'), sectionName);
				let allSections = $('.moveableSection');
				let positions = capturePositions(allSections);
				if (isUp) { section.insertBefore(sibling); } else { section.insertAfter(sibling); }
				animateFlip(allSections, positions);
				$(this).focus();
				updateSectionMoverButtons();
				announceSectionMove(section);
				saveDashboardState(); // persist section order
			}
		});
	}

	// --- Tile truncation (show max TILE_LIMIT per section) ---

	// NK: Caps each section at TILE_LIMIT visible tiles. Sections with more
	// get a toggle button ("All" / "Less") injected after the tile list.
	// CSS hides items beyond TILE_LIMIT via :nth-child(n+7); JS toggles
	// tileList--expanded. The CSS rule must stay in sync with TILE_LIMIT.

	// Show or hide "All" buttons based on current tile count per section.
	// Called on page load and after any tile add/remove (via saveDashboardState).
	let updateTileLimits = function () {
		let isEditing = $('#tileList').hasClass('tileList--edit');

		$('.moveableSection').each(function () {
			let $list = $(this).find('.tileList');
			let $btn = $list.siblings('.tileList__showAll');
			let count = $list.children().length;

			// During edit mode, all tiles are visible and buttons stay hidden
			if (isEditing) {
				$btn.hide();
			} else if (count > TILE_LIMIT) {
				$btn.show();
			} else {
				$list.removeClass('tileList--expanded');
				$btn.text('All').hide();
			}
		});
	}

	let initTileLimit = function () {
		$('.moveableSection').each(function () {
			let $list = $(this).find('.tileList');

			let $btn = $('<button class="button button--sm button--outline-tiertiary tileList__showAll">All</button>');
			$list.after($btn);

			// Hide by default — updateTileLimits() will show if needed
			$btn.hide();

			$btn.on('click', function () {
				let isExpanded = $list.hasClass('tileList--expanded');
				log('Tile truncation', isExpanded ? 'collapsed' : 'expanded');
				let el = $list[0];

				// Capture height before toggle
				let oldHeight = el.getBoundingClientRect().height;

				if (isExpanded) {
					$list.removeClass('tileList--expanded');
					$(this).text('All');
				} else {
					$list.addClass('tileList--expanded');
					$(this).text('Less');
				}

				if (reducedMotion) return;

				// Capture height after toggle, then FLIP the container height
				let newHeight = el.getBoundingClientRect().height;
				if (oldHeight === newHeight) return;

				el.style.overflow = 'hidden';
				el.style.transition = 'none';
				el.style.height = oldHeight + 'px';

				el.offsetHeight; // force reflow

				el.style.transition = 'height 200ms ease';
				el.style.height = newHeight + 'px';

				el.addEventListener('transitionend', function handler() {
					el.style.transition = '';
					el.style.height = '';
					el.style.overflow = '';
					el.removeEventListener('transitionend', handler);
				});
			});
		});
	}

	// --- Section visibility ---

	// Hide sections that have no tiles, show sections that do.
	// Runs on page load and after any favorite add/remove.
	let updateSectionVisibility = function () {
		$('.moveableSection').each(function () {
			let hasTiles = $(this).find('.tileList__item').length > 0;
			$(this).toggle(hasTiles);
		});
	}

	// --- Favorites ---

	// Helper: set the visual favorite state on a favorite button element.
	// Used to keep hearts in sync across sections for the same tile ID.
	let setFavoriteState = function (btn, isFavorite) {
		let label = isFavorite ? 'Remove from favorites' : 'Favorite this page';
		btn.attr({ 'data-favorite': isFavorite, 'aria-pressed': isFavorite, 'title': label, 'aria-label': label });
		btn.find('.visually-hidden').text(label);
		if (isFavorite) {
			btn.find('.svgHeart').addClass('svgHeart--filled').removeClass('svgHeart');
		} else {
			btn.find('.svgHeart--filled').addClass('svgHeart').removeClass('svgHeart--filled');
		}
	}

	// Fade out a tile from a list, then remove it and FLIP remaining tiles.
	let removeFavoriteTile = function (item, list) {
		if (reducedMotion) {
			item.remove();
			updateMoveButtons(list);
			saveDashboardState();
			return;
		}

		let tileEl = item.find('.tile')[0];
		tileEl.style.transition = 'opacity 200ms ease';
		tileEl.style.opacity = '0';

		tileEl.addEventListener('transitionend', function handler() {
			tileEl.removeEventListener('transitionend', handler);
			let tiles = list.find('.tile');
			let positions = capturePositions(tiles);
			item.remove();
			animateFlip(tiles, positions);
			updateMoveButtons(list);
			saveDashboardState();
		});
	}

	// NK: Edit controls markup (theme picker + move buttons) now lives in a
	// <template id="editControlsTemplate"> in the HTML. Read once on init.
	// In production this template should be rendered by Twig in the theme layer.
	let editControlsHtml;

	// NK: Headscape's original toggled one button's state in-place and nothing
	// else. This version syncs all instances of the same tile across sections,
	// clones tiles into the favorites list on add, and fades them out on remove.
	let initFavorites = function () {
		$(document).on('click', '.tile__action--favorite', function () {
			let btn = $(this);
			let adding = btn.attr('data-favorite') !== 'true';
			let tile = btn.closest('.tile');
			let tileId = tile.attr('data-tile-id');
			let tileName = tile.find('.tile__link').text().trim();
			let item = btn.closest('.tileList__item');
			let isInFavorites = item.closest('.moveableSection').attr('data-section-id') === 'favorites';
			log('Favorite ' + (adding ? 'added' : 'removed'), tileName + ' (tile ' + tileId + ', from ' + (isInFavorites ? 'favorites' : 'other section') + ')');

			// Toggle this button's state
			setFavoriteState(btn, adding);

			// Sync all other instances of the same tile across sections
			$('.tile[data-tile-id="' + tileId + '"]').not(tile).each(function () {
				setFavoriteState($(this).find('.tile__action--favorite'), adding);
			});

			// If unfavoriting from the favorites section, fade out and remove the tile
			if (!adding && isInFavorites) {
				removeFavoriteTile(item, item.closest('.tileList'));
				return;
			}

			// If unfavoriting from a non-favorites section, remove the
			// corresponding tile from the favorites list.
			if (!adding && !isInFavorites) {
				let favList = $('.moveableSection[data-section-id="favorites"]').find('.tileList');
				let favItem = favList.find('.tile[data-tile-id="' + tileId + '"]').closest('.tileList__item');

				if (favItem.length) {
					removeFavoriteTile(favItem, favList);
					return;
				}
			}

			// If favoriting from a non-favorites section, clone the tile
			// into the favorites list with edit controls added.
			if (adding && !isInFavorites) {
				let favList = $('.moveableSection[data-section-id="favorites"]').find('.tileList');

				// Don't add a duplicate if the tile is already in favorites
				if (favList.find('.tile[data-tile-id="' + tileId + '"]').length) {
					saveDashboardState();
					return;
				}

				// Clone the source <li> and inject edit controls (theme picker + move buttons)
				let newItem = item.clone();
				let actionsList = newItem.find('.tile__actionsList');
				actionsList.append(editControlsHtml);

				// Default new favorites tiles to yellow
				let newTile = newItem.find('.tile');
				newTile.removeClass(THEME_CLASSES).addClass('tile--yellow');

				// Append to favorites and animate in
				favList.append(newItem);

				if (!reducedMotion) {
					let el = newItem.find('.tile')[0];
					el.style.opacity = '0';
					el.offsetHeight; // force reflow
					el.style.transition = 'opacity 200ms ease';
					el.style.opacity = '1';
					el.addEventListener('transitionend', function handler() {
						el.style.transition = '';
						el.removeEventListener('transitionend', handler);
					});
				}

				updateMoveButtons(favList);
				saveDashboardState();
				return;
			}

			saveDashboardState(); // persist favorite state
		});
	}

	// --- Theme picker ---

	let initTileThemePicker = function () {
		$(document).on('click', '.themePicker__option:not([checked])', function () {
			let theme = $(this).attr('data-theme');
			log('Theme changed', theme + ' on ' + $(this).closest('.tile').find('.tile__link').text().trim());
			$(this).closest('.tile__actionDropdown').prop('open', false);
			$(this).closest('.tile').removeClass(THEME_CLASSES).addClass('tile--' + theme);
			saveDashboardState(); // persist tile color
		});
	}

	// --- Dashboard state persistence (placeholder for Drupal AJAX) ---

	// NK: Reads the current DOM and returns a plain object representing the
	// full dashboard state. In production, this is what gets POSTed to
	// Drupal's custom database table so state persists across sessions.
	//
	// Relies on data-section-id (on .moveableSection) and data-tile-id
	// (on .tile inside each .tileList__item) attributes to identify items.
	let serializeDashboardState = function () {
		let state = {
			viewMode: $('input[name="viewModeSwitcher__radio"]:checked').val() || 'grid',
			sections: []
		};

		$('.moveableSection').each(function (sectionIndex) {
			let sectionId = $(this).attr('data-section-id');
			let section = {
				id: sectionId,
				order: sectionIndex,
				tiles: []
			};

			// Only serialize tile order for favorites — the other sections
			// are display-only and their tile order is not user-configurable.
			if (sectionId === 'favorites') {
				$(this).find('.tileList__item').each(function (tileIndex) {
					// Extract the current color from the tile's class list.
					// Headscape uses tile--{color} modifier classes; default is yellow.
					let tileClasses = $(this).find('.tile').attr('class') || '';
					let colorMatch = tileClasses.match(/tile--(blue|navy|yellow|pink|grey)/);
					let color = colorMatch ? colorMatch[1] : 'yellow';

					section.tiles.push({
						id: $(this).find('.tile').attr('data-tile-id'),
						order: tileIndex,
						color: color,
						favorite: $(this).find('.tile__action--favorite').attr('data-favorite') === 'true'
					});
				});
			}

			state.sections.push(section);
		});

		return state;
	}

	// NK: Serializes dashboard state and sends it to the server.
	// Currently logs to console for prototype testing.
	// Replace the console.log with the $.ajax call when Drupal endpoint is ready.
	let saveDashboardState = function () {
		updateSectionVisibility();
		updateTileLimits();
		let state = serializeDashboardState();
		console.log('Dashboard state saved:', state);

		// TODO: Drupal AJAX integration
		// $.ajax({
		//     url: '/api/dashboard/save',   // Drupal custom route
		//     method: 'POST',
		//     contentType: 'application/json',
		//     data: JSON.stringify(state),
		//     headers: {
		//         'X-CSRF-Token': drupalSettings.csrfToken  // Drupal CSRF protection
		//     }
		// });
	}

	$(document).ready(function () {

		// TODO: Drupal integration — load saved dashboard state
		// In production, Drupal should render the HTML server-side in the
		// user's saved order with saved classes (tile colors, favorites,
		// view mode, section order). This avoids a client-side flash.
		//
		// If client-side hydration is needed instead:
		// $.ajax({
		//     url: '/api/dashboard/load',
		//     method: 'GET',
		//     headers: { 'X-CSRF-Token': drupalSettings.csrfToken },
		//     success: function (state) {
		//         // Re-order sections and tiles to match state.sections[].order
		//         // Apply tile--{color} classes from state.sections[].tiles[].color
		//         // Set data-favorite and aria-pressed from state.sections[].tiles[].favorite
		//         // Check the correct viewModeSwitcher radio from state.viewMode
		//     }
		// });

		// Read edit-controls markup from the <template> tag in the HTML
		editControlsHtml = $('#editControlsTemplate').html();

		initPrototype();
		initViewModeSwitcher();
		initTileMover();
		initSectionMover();
		initFavorites();
		initTileThemePicker();
		initTileLimit();
		updateTileLimits();

		// Set initial disabled state on first/last section mover buttons
		updateSectionMoverButtons();

		// Hide any sections that have no tiles (e.g. empty favorites on first load)
		updateSectionVisibility();

		// Sync view mode class with whichever radio the browser actually has
		// checked (handles browser form state caching on refresh)
		let checkedMode = $('input[name="viewModeSwitcher__radio"]:checked').val();
		if (checkedMode === 'list') {
			$('.tileList').removeClass('tileList--grid');
		} else if (checkedMode === 'grid') {
			$('.tileList').addClass('tileList--grid');
		}

		updateChevronRotation();
	});

})
(jQuery);
