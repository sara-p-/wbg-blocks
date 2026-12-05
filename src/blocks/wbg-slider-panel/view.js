/**
 * Slider - Panel: front-end behavior.
 *
 * Desktop/tablet: hovering a circle, or focusing or clicking it, makes that
 * slide active (yellow circle, content shown). The slide stays active after
 * the pointer leaves, so people can move down and read the content. Only one
 * slide is active at a time.
 *
 * Mobile (matches the CSS breakpoint): the track scrolls one slide at a time.
 * The arrows, swiping and focus all move between slides, and the slide in
 * view is always the active one.
 */
(() => {
	const MOBILE_QUERY = window.matchMedia("(max-width: 767px)");
	const REDUCED_MOTION = window.matchMedia("(prefers-reduced-motion: reduce)");

	const initSlider = (root) => {
		const track = root.querySelector("[data-wbg-slider-panel-track]");
		if (!track) {
			return;
		}

		const slides = Array.from(track.querySelectorAll("[data-wbg-slide-panel]"));
		if (!slides.length) {
			return;
		}

		const prevButton = root.querySelector("[data-wbg-slider-panel-prev]");
		const nextButton = root.querySelector("[data-wbg-slider-panel-next]");
		const status = root.querySelector("[data-wbg-slider-panel-status]");
		const statusTemplate =
			root.dataset.statusTemplate || "Slide {current} of {total}";

		const lastIndex = slides.length - 1;
		const startIndex = parseInt(root.dataset.activeIndex, 10);
		let activeIndex = Number.isNaN(startIndex)
			? Math.min(1, lastIndex)
			: Math.min(Math.max(startIndex, 0), lastIndex);

		const clamp = (index) => Math.min(Math.max(index, 0), lastIndex);

		const scrollToSlide = (index, smooth = true) => {
			track.scrollTo({
				left: slides[index].offsetLeft,
				behavior: smooth && !REDUCED_MOTION.matches ? "smooth" : "auto",
			});
		};

		const updateArrows = () => {
			if (prevButton) {
				prevButton.setAttribute(
					"aria-disabled",
					activeIndex === 0 ? "true" : "false",
				);
			}
			if (nextButton) {
				nextButton.setAttribute(
					"aria-disabled",
					activeIndex === lastIndex ? "true" : "false",
				);
			}
		};

		const announce = () => {
			if (!status) {
				return;
			}
			status.textContent = statusTemplate
				.replace("{current}", String(activeIndex + 1))
				.replace("{total}", String(slides.length));
		};

		/**
		 * Make one slide active.
		 *
		 * @param {number}  index             Slide to activate.
		 * @param {Object}  options
		 * @param {boolean} options.scroll    On mobile, scroll it into view.
		 * @param {boolean} options.smooth    Smooth-scroll (if motion is allowed).
		 * @param {boolean} options.announce  Update the screen reader status.
		 */
		const setActive = (
			index,
			{ scroll = false, smooth = true, announce: speak = false } = {},
		) => {
			activeIndex = clamp(index);

			slides.forEach((slide, i) => {
				const isActive = i === activeIndex;
				slide.classList.toggle("is-active", isActive);
				const trigger = slide.querySelector("[data-wbg-slide-panel-trigger]");
				if (trigger) {
					trigger.setAttribute("aria-expanded", isActive ? "true" : "false");
				}
			});

			updateArrows();

			if (scroll && MOBILE_QUERY.matches) {
				scrollToSlide(activeIndex, smooth);
			}
			if (speak) {
				announce();
			}
		};

		// Circles: hover (mouse only), click/tap, and focus.
		slides.forEach((slide, i) => {
			const circle = slide.querySelector(".wbg-slide-panel__circle");
			const trigger = slide.querySelector("[data-wbg-slide-panel-trigger]");

			if (circle) {
				circle.addEventListener("pointerenter", (event) => {
					if (event.pointerType === "mouse" && !MOBILE_QUERY.matches) {
						setActive(i);
					}
				});
			}

			if (trigger) {
				trigger.addEventListener("click", () => setActive(i, { scroll: true }));
			}

			// Focus anywhere in a slide (the circle or a link in its content)
			// shows that slide, so nothing focused is ever invisible.
			slide.addEventListener("focusin", () => {
				if (i !== activeIndex) {
					setActive(i, { scroll: true });
				}
			});
		});

		// Arrows (mobile).
		const step = (direction) => {
			const target = clamp(activeIndex + direction);
			if (target !== activeIndex) {
				setActive(target, { scroll: true, announce: true });
			}
		};

		if (prevButton) {
			prevButton.addEventListener("click", () => step(-1));
		}
		if (nextButton) {
			nextButton.addEventListener("click", () => step(1));
		}

		// Swiping (mobile): once scrolling settles, the slide in view is active.
		let scrollTimer;
		track.addEventListener(
			"scroll",
			() => {
				if (!MOBILE_QUERY.matches) {
					return;
				}
				window.clearTimeout(scrollTimer);
				scrollTimer = window.setTimeout(() => {
					const width = track.clientWidth || 1;
					const index = clamp(Math.round(track.scrollLeft / width));
					if (index !== activeIndex) {
						setActive(index, { announce: true });
					}
				}, 120);
			},
			{ passive: true },
		);

		// Switching between mobile and desktop keeps the active slide in view.
		MOBILE_QUERY.addEventListener("change", () => {
			if (MOBILE_QUERY.matches) {
				scrollToSlide(activeIndex, false);
			}
		});

		setActive(activeIndex, { scroll: true, smooth: false });
		root.classList.add("is-ready");
	};

	const init = () => {
		document
			.querySelectorAll("[data-wbg-slider-panel]")
			.forEach((root) => initSlider(root));
	};

	if (document.readyState === "loading") {
		document.addEventListener("DOMContentLoaded", init);
	} else {
		init();
	}
})();
