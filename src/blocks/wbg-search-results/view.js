/**
 * Search Results: front-end script.
 *
 * Titles longer than 3 lines are cut off in CSS (style.scss), so only the
 * browser knows which ones were cut. This finds those titles and gives their
 * link a `title` attribute with the full title, so the browser shows it in a
 * tooltip on hover. Titles that fit get no tooltip.
 *
 * Titles are checked again whenever their size changes (window resize, the
 * grid switching columns) and once web fonts have loaded, since either can
 * change where a title wraps.
 */

const TITLE_SELECTOR = ".wbg-search-results__title";

/**
 * Adds or removes the tooltip on one title's link.
 *
 * @param {HTMLElement} title The title heading.
 */
function updateTooltip(title) {
	const link = title.querySelector("a");
	if (!link) {
		return;
	}

	// Cut off when the text is taller than the box showing it (1px slack
	// for rounding).
	const isCut = title.scrollHeight > title.clientHeight + 1;

	if (isCut) {
		// textContent drops Relevanssi's <mark> highlight tags.
		link.setAttribute("title", link.textContent.trim());
	} else {
		link.removeAttribute("title");
	}
}

function init() {
	const titles = document.querySelectorAll(TITLE_SELECTOR);
	if (!titles.length) {
		return;
	}

	titles.forEach(updateTooltip);

	// Check again when a title's size changes.
	if ("ResizeObserver" in window) {
		const observer = new ResizeObserver((entries) => {
			entries.forEach((entry) => updateTooltip(entry.target));
		});
		titles.forEach((title) => observer.observe(title));
	} else {
		window.addEventListener("resize", () => titles.forEach(updateTooltip));
	}

	// Check again once web fonts have loaded.
	if (document.fonts && document.fonts.ready) {
		document.fonts.ready.then(() => titles.forEach(updateTooltip));
	}
}

if ("loading" === document.readyState) {
	document.addEventListener("DOMContentLoaded", init);
} else {
	init();
}
