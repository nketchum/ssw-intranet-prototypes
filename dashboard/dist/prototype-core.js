// noinspection JSDeprecatedSymbols

/* NOTE: This file is just for demo purposes,
// to help show how UI interactions could work,
// assuming nothing about the intended integration
//
// It is NOT intended as production code!
//
*/

/* prototype-core.js — animation-free reference copy of prototype.js
// All FLIP animations (tile reorder, section reorder, All/Less expand)
// have been removed. Chevron rotation is kept — it reflects view mode state.
// Everything else is identical to prototype.js.
*/

(function ($) {

	// --- Edit mode toggle ---

	let initPrototype = function () {
		$(document).on('click', '#editDashboard', function () {
			// Only toggle edit mode on the editable tile list, not all .tileList elements.
			// Other sections have display-only tiles with no edit controls.
			let $list = $('#tileList');
			$list.toggleClass('tileList--edit');
			let isEditing = $list.hasClass('tileList--edit');
			$(this).text(isEditing ? 'Finish Editing' : 'Edit Dashboard');
			$(this).attr('aria-expanded', isEditing);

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
				$showAllBtn.text('All').show();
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
		$(document).on('change', 'input[name="viewModeSwitcher__radio"]', function () {
			let viewMode = $(this).val();

			$('.tileList').toggleClass('tileList--grid', viewMode === 'grid');

			updateChevronRotation();
			saveDashboardState();
		});
	}

	// --- Tile reordering ---

	let updateMoveButtons = function (list) {
		let items = list.children();
		let lastIndex = items.length - 1;
		items.each(function (index) {
			$(this).find('.tile__action--moveUp').prop('disabled', index === 0);
			$(this).find('.tile__action--moveDown').prop('disabled', index === lastIndex);
		});
	}

	let announceTileMove = function (item, list) {
		let position = item.index() + 1;
		let total = list.children().length;
		let tileName = item.find('.tile__link').text().trim();
		$('#tileAnnounce').text(tileName + ', moved to position ' + position + ' of ' + total);
	}

	let initTileMover = function () {
		$(document).on('click', '.tile__action--moveUp', function () {
			let list = $(this).closest('.tileList');
			let item = $(this).closest('.tileList__item');

			if (item.index() > 0) {
				let previousItem = list.children().eq(item.index() - 1);
				item.insertBefore(previousItem);
				$(this).focus();
				updateMoveButtons(list);
				announceTileMove(item, list);
				saveDashboardState();
			}
		});

		$(document).on('click', '.tile__action--moveDown', function () {
			let list = $(this).closest('.tileList');
			let listItems = list.children().length;
			let item = $(this).closest('.tileList__item');

			if (item.index() < listItems - 1) {
				let nextItem = list.children().eq(item.index() + 1);
				item.insertAfter(nextItem);
				$(this).focus();
				updateMoveButtons(list);
				announceTileMove(item, list);
				saveDashboardState();
			}
		});
	}

	// --- Section reordering (moveable sections) ---

	let updateSectionMoverButtons = function () {
		let sections = $('.moveableSection');
		let lastIndex = sections.length - 1;
		sections.each(function (index) {
			let buttons = $(this).find('.moveableSection__moverButton');
			buttons.eq(0).prop('disabled', index === 0);
			buttons.eq(1).prop('disabled', index === lastIndex);
		});
	}

	let announceSectionMove = function (section) {
		let position = section.index('.moveableSection') + 1;
		let total = $('.moveableSection').length;
		let sectionName = section.find('.moveableSection__title').text().trim();
		$('#tileAnnounce').text(sectionName + ' section, moved to position ' + position + ' of ' + total);
	}

	let initSectionMover = function () {
		$(document).on('click', '.moveableSection__moverButton', function () {
			let section = $(this).closest('.moveableSection');
			let isUpButton = $(this).index() === 0;

			if (isUpButton) {
				let prev = section.prev('.moveableSection');
				if (prev.length) {
					section.insertBefore(prev);
					$(this).focus();
					updateSectionMoverButtons();
					announceSectionMove(section);
					saveDashboardState();
				}
			} else {
				let next = section.next('.moveableSection');
				if (next.length) {
					section.insertAfter(next);
					$(this).focus();
					updateSectionMoverButtons();
					announceSectionMove(section);
					saveDashboardState();
				}
			}
		});
	}

	// --- Tile truncation (show max 6 per section) ---

	let initTileLimit = function () {
		$('.moveableSection').each(function () {
			let $list = $(this).find('.tileList');
			let count = $list.children().length;

			if (count > 6) {
				let $btn = $('<button class="button button--sm button--outline-tiertiary tileList__showAll">All</button>');
				$list.after($btn);

				$btn.on('click', function () {
					let isExpanded = $list.hasClass('tileList--expanded');

					if (isExpanded) {
						$list.removeClass('tileList--expanded');
						$(this).text('All');
					} else {
						$list.addClass('tileList--expanded');
						$(this).text('Less');
					}
				});
			}
		});
	}

	// --- Favorites ---

	let initFavorites = function () {
		$(document).on('click', '.tile__action--favorite', function () {
			let adding = $(this).attr('data-favorite') !== 'true';
			let newLabel = adding ? 'Remove from favorites' : 'Favorite this page';

			$(this).attr({ 'data-favorite': adding, 'aria-pressed': adding, 'title': newLabel, 'aria-label': newLabel });
			$(this).find('.visually-hidden').text(newLabel);

			if (adding) {
				$(this).find('.svgHeart').addClass('svgHeart--filled').removeClass('svgHeart');
			} else {
				$(this).find('.svgHeart--filled').addClass('svgHeart').removeClass('svgHeart--filled');
			}

			saveDashboardState();
		});
	}

	// --- Theme picker ---

	let initTileThemePicker = function () {
		$(document).on('click', '.themePicker__option:not([checked])', function () {
			let theme = $(this).attr('data-theme');
			$(this).closest('.tile__actionDropdown').prop('open', false);
			$(this).closest('.tile').removeClass('tile--blue tile--navy tile--yellow tile--pink tile--grey');
			$(this).closest('.tile').addClass('tile--' + theme);
			saveDashboardState();
		});
	}

	// --- Dashboard state persistence (placeholder for Drupal AJAX) ---

	let serializeDashboardState = function () {
		let state = {
			viewMode: $('input[name="viewModeSwitcher__radio"]:checked').val() || 'grid',
			sections: []
		};

		$('.moveableSection').each(function (sectionIndex) {
			let section = {
				id: $(this).attr('data-section-id'),
				order: sectionIndex,
				tiles: []
			};

			$(this).find('.tileList__item').each(function (tileIndex) {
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

			state.sections.push(section);
		});

		return state;
	}

	let saveDashboardState = function () {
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

		initPrototype();
		initViewModeSwitcher();
		initTileMover();
		initSectionMover();
		initFavorites();
		initTileThemePicker();
		initTileLimit();

		// Set initial disabled state on first/last section mover buttons
		updateSectionMoverButtons();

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

	$(window).on('load', function () {
		// correct anything loaded on DOM load which might need adjusting (mostly once images have loaded)
	});


// $(window).smartResize(function () {
//   // events that need to fire after a window resize (or device rotation)
//   Waypoint.refreshAll();
// });

})
(jQuery);
