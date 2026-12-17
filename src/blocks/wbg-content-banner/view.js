/**
 * Content Banner: front-end scrolling.
 *
 * How it works:
 * - The original heading + buttons group is repeated until one set is at
 *   least as wide as the banner. The set is then copied, and the track
 *   slides left by 50% (one set) on a CSS loop, so the join never shows.
 * - The speed is constant whatever the content: the duration is the set's
 *   width divided by --wbg-content-banner-speed (pixels per second).
 * - Layout is only measured when the banner's width changes or web fonts
 *   finish loading. The animation itself is a CSS transform.
 *
 * Accessibility:
 * - Copies are aria-hidden and their links get tabindex="-1", so the heading
 *   and buttons are announced and tabbed to once. Every copy can still be
 *   clicked or tapped.
 * - The pause / play button stops the motion (WCAG 2.2.2). Hovering the
 *   banner also pauses it, so the moving buttons are easy to click.
 * - When a real button gets keyboard focus (not a mouse click), the track
 *   snaps back to its start, so the focused button is on screen and still.
 * - With reduced motion, or on small screens, nothing scrolls: the original
 *   group shows on its own.
 */

// Matches the stylesheet's small-screen breakpoint.
const MOBILE_QUERY = "(max-width: 781px)";
const DEFAULT_SPEED = 40;

class ContentBanner {
	constructor(el) {
		this.el = el;
		this.viewport = el.querySelector(".wbg-content-banner__viewport");
		this.track = el.querySelector(".wbg-content-banner__track");
		this.set = el.querySelector(".wbg-content-banner__set");
		this.group = el.querySelector(".wbg-content-banner__group");
		this.toggle = el.querySelector(".wbg-content-banner__toggle");

		this.mobile = window.matchMedia(MOBILE_QUERY);
		this.reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

		this.userPaused = false;
		this.lastWidth = 0;
		this.buildQueued = false;
	}

	init() {
		if (!this.viewport || !this.track || !this.set || !this.group) {
			return;
		}

		this.build();

		// Rebuild only when the width changes (height changes, e.g. from
		// stacking, don't affect how many copies are needed).
		new ResizeObserver(() => {
			if (this.el.clientWidth !== this.lastWidth) {
				this.queueBuild();
			}
		}).observe(this.el);

		this.mobile.addEventListener("change", () => this.queueBuild());
		this.reducedMotion.addEventListener("change", () => this.queueBuild());

		// Web fonts change the group's width.
		document.fonts?.ready.then(() => this.queueBuild());

		// No point animating off screen.
		new IntersectionObserver(([entry]) => {
			this.el.classList.toggle("is-offscreen", !entry.isIntersecting);
		}).observe(this.el);

		// Keyboard focus on a real button: hold the track at its start.
		// Only for keyboard focus (:focus-visible): pressing the mouse on a
		// link also focuses it, and moving the track then would pull the
		// button out from under the cursor before the click lands.
		this.viewport.addEventListener("focusin", (event) => {
			if (event.target.matches(":focus-visible")) {
				this.el.classList.add("is-focused");
			}
		});
		this.viewport.addEventListener("focusout", (event) => {
			if (!this.viewport.contains(event.relatedTarget)) {
				this.el.classList.remove("is-focused");
			}
		});

		if (this.toggle) {
			this.toggle.addEventListener("click", () => {
				this.userPaused = !this.userPaused;
				this.updateToggle();
			});
		}
	}

	queueBuild() {
		if (this.buildQueued) {
			return;
		}
		this.buildQueued = true;
		window.requestAnimationFrame(() => {
			this.buildQueued = false;
			this.build();
		});
	}

	/**
	 * Remove any copies, then (if the banner should scroll) make enough new
	 * ones to fill the current width.
	 */
	build() {
		this.lastWidth = this.el.clientWidth;

		this.track.querySelectorAll(".is-copy").forEach((node) => node.remove());
		this.el.classList.remove("is-running");

		if (this.mobile.matches || this.reducedMotion.matches) {
			this.setToggleHidden(true);
			return;
		}

		// is-running switches to the single-line layout, so measure after.
		this.el.classList.add("is-running");

		const groupWidth = this.group.getBoundingClientRect().width;
		const viewportWidth = this.viewport.clientWidth;

		if (!groupWidth || !viewportWidth) {
			this.el.classList.remove("is-running");
			this.setToggleHidden(true);
			return;
		}

		const copies = Math.max(1, Math.ceil(viewportWidth / groupWidth));

		for (let i = 1; i < copies; i++) {
			this.set.append(this.makeCopy(this.group));
		}
		this.track.append(this.makeCopy(this.set));

		const speed =
			parseFloat(
				getComputedStyle(this.el).getPropertyValue(
					"--wbg-content-banner-speed",
				),
			) || DEFAULT_SPEED;

		this.el.style.setProperty(
			"--wbg-content-banner-duration",
			`${((groupWidth * copies) / speed).toFixed(2)}s`,
		);

		this.setToggleHidden(false);
		this.updateToggle();
	}

	/**
	 * A copy that screen readers and the Tab key skip, but that can still
	 * be clicked or tapped. (Not inert: that would block clicks too, and
	 * most of the buttons on screen are copies.)
	 *
	 * @param {Element} node Node to copy.
	 * @return {Element} The copy.
	 */
	makeCopy(node) {
		const copy = node.cloneNode(true);
		copy.classList.add("is-copy");
		copy.setAttribute("aria-hidden", "true");
		copy
			.querySelectorAll("a, button, [tabindex]")
			.forEach((focusable) => focusable.setAttribute("tabindex", "-1"));
		copy.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
		return copy;
	}

	setToggleHidden(hidden) {
		if (this.toggle) {
			this.toggle.hidden = hidden;
		}
	}

	updateToggle() {
		this.el.classList.toggle("is-paused", this.userPaused);

		if (!this.toggle) {
			return;
		}
		this.toggle.classList.toggle("is-paused", this.userPaused);
		this.toggle.setAttribute(
			"aria-label",
			this.userPaused
				? this.toggle.dataset.labelPlay
				: this.toggle.dataset.labelPause,
		);
	}
}

function init() {
	document
		.querySelectorAll(".wbg-content-banner.is-marquee")
		.forEach((el) => new ContentBanner(el).init());
}

if (document.readyState === "loading") {
	document.addEventListener("DOMContentLoaded", init);
} else {
	init();
}
