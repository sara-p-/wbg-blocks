/**
 * Hero - Moving: front-end scroll animation.
 *
 * How it stays fast:
 * - Each phase of the animation is a single 0–1 number written to a CSS
 *   custom property (--wbg-p-frame, --wbg-p-heading, …). style.scss turns
 *   those into opacity, transforms and the video's clip-path, so nothing
 *   that runs per frame causes layout.
 * - Per frame, the only read is window.scrollY. Layout (the track's
 *   position and the pill's box) is measured only when something resizes.
 * - Scroll work and video playback stop while the block is off screen.
 *
 * Reduced motion: the layout switches between the two states at a scroll
 * point with a short cross-fade instead of moving, and the video does not
 * autoplay (the visitor can still press play).
 *
 * Loading (LCP): the poster <img> is the page's largest element. The video
 * doesn't start downloading until the page's load event, so on slow
 * connections it doesn't compete with the poster for bandwidth. The video
 * stays transparent until it is actually playing (.is-video-playing), so
 * the poster shows until then. Without a poster, the video starts at once.
 */

const linear = (t) => t;
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeInOutCubic = (t) =>
	t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

/**
 * Animation timeline, as fractions of the scroll track.
 * Order: scroll hint out → subheading / heading 1 out → frame forms →
 * heading 2 in → text in → overlapping image in.
 */
const PHASES = {
	hint: { from: 0, to: 0.05, ease: linear },
	intro: { from: 0, to: 0.14, ease: linear },
	frame: { from: 0.06, to: 0.6, ease: easeInOutCubic },
	heading: { from: 0.42, to: 0.66, ease: easeOutCubic },
	text: { from: 0.52, to: 0.76, ease: easeOutCubic },
	image: { from: 0.72, to: 0.9, ease: easeOutCubic },
};

// With reduced motion, everything switches at this point in the track.
const REDUCED_MOTION_SWITCH = 0.3;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

class HeroMoving {
	constructor(el) {
		this.el = el;
		this.stage = el.querySelector(".wbg-hero-moving__stage");
		this.wrapper = el.querySelector(".wbg-hero-moving__wrapper");
		this.pill = el.querySelector(".wbg-hero-moving__pill");
		this.video = el.querySelector(".wbg-hero-moving__video");
		this.poster = el.querySelector(".wbg-hero-moving__poster");
		this.toggle = el.querySelector(".wbg-hero-moving__toggle");

		this.reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
		this.saveData = !!navigator.connection?.saveData;

		this.start = 0;
		this.distance = 1;
		this.values = {};
		this.inView = false;
		this.ticking = false;
		this.measureQueued = false;
		// False until the page has loaded (see setUpVideo).
		this.videoAllowed = false;
		this.userPaused = this.reducedMotion.matches || this.saveData;

		this.onScroll = this.onScroll.bind(this);
	}

	init() {
		if (!this.stage || !this.pill) {
			return;
		}

		this.applyMotionPreference();
		this.measure();
		this.update();

		// Layout only changes on resize, or when content above the block
		// (images, fonts) loads and moves it down the page.
		const resizeObserver = new ResizeObserver(() => this.queueMeasure());
		resizeObserver.observe(this.el);
		resizeObserver.observe(document.body);
		// The pill's position depends on the height of the text below it,
		// which changes when web fonts load.
		this.el
			.querySelectorAll(".wbg-hero-moving__body, .wbg-hero-moving__buttons")
			.forEach((node) => resizeObserver.observe(node));
		document.fonts?.ready.then(() => this.queueMeasure());

		new IntersectionObserver(
			([entry]) => {
				this.inView = entry.isIntersecting;
				if (this.inView) {
					this.update();
				}
				this.syncPlayback();
			},
			{ rootMargin: "100px 0px" },
		).observe(this.el);

		window.addEventListener("scroll", this.onScroll, { passive: true });
		document.addEventListener("visibilitychange", () => this.syncPlayback());

		this.reducedMotion.addEventListener("change", () => {
			this.applyMotionPreference();
			this.userPaused = this.reducedMotion.matches || this.saveData;
			this.updateToggle();
			this.syncPlayback();
			this.queueMeasure();
		});

		this.setUpVideo();
		this.el.classList.add("is-ready");
	}

	applyMotionPreference() {
		this.el.classList.toggle("is-reduced-motion", this.reducedMotion.matches);
	}

	queueMeasure() {
		if (this.measureQueued) {
			return;
		}
		this.measureQueued = true;
		window.requestAnimationFrame(() => {
			this.measureQueued = false;
			this.measure();
			this.update(true);
		});
	}

	/**
	 * Read layout once and store everything the per-frame update needs.
	 */
	measure() {
		this.matchStickyTopToPosition();

		// Measure the finished layout without the start-of-animation shift.
		this.el.classList.add("is-measuring");
		const overflow = this.measureOverflow();

		const elRect = this.el.getBoundingClientRect();
		const stageRect = this.stage.getBoundingClientRect();
		const pillRect = this.pill.getBoundingClientRect();
		const stickyTop = parseFloat(getComputedStyle(this.stage).top) || 0;

		// The stage sticks when the block's top reaches the sticky offset,
		// and unsticks when the block's bottom reaches the stage's bottom.
		this.start = elRect.top + window.scrollY - stickyTop;
		// The overflow padding below the stage isn't part of the pin.
		this.distance = Math.max(1, elRect.height - overflow - stageRect.height);

		// The pill's box, relative to the stage (which the video fills).
		const top = pillRect.top - stageRect.top;
		const left = pillRect.left - stageRect.left;
		const right = stageRect.right - pillRect.right;
		const bottom = stageRect.bottom - pillRect.bottom;
		const radius = Math.min(pillRect.width, pillRect.height) / 2;

		// At the end the video is scaled to the smallest size that still
		// covers the pill and moved so its centre sits on the pill's centre.
		// (Scaling around the pill's centre instead would leave a gap at the
		// top whenever the pill sits above the middle of the screen.)
		// The extra 2px stops a hairline seam where the edges would meet
		// exactly.
		const scale = Math.max(
			(pillRect.width + 2) / stageRect.width,
			(pillRect.height + 2) / stageRect.height,
		);

		const px = (value) => `${value.toFixed(2)}px`;
		const { style } = this.el;
		style.setProperty("--wbg-clip-top", px(top));
		style.setProperty("--wbg-clip-right", px(right));
		style.setProperty("--wbg-clip-bottom", px(bottom));
		style.setProperty("--wbg-clip-left", px(left));
		style.setProperty("--wbg-clip-radius", px(radius));
		style.setProperty(
			"--wbg-shift-x",
			px(left + pillRect.width / 2 - stageRect.width / 2),
		);
		style.setProperty(
			"--wbg-shift-y",
			px(top + pillRect.height / 2 - stageRect.height / 2),
		);
		style.setProperty("--wbg-video-scale", scale.toFixed(4));

		this.el.classList.remove("is-measuring");
	}

	/**
	 * Pin the stage from the very first pixel of scroll.
	 *
	 * When the block sits near the top of the page (e.g. below padding that
	 * makes room for a fixed header), it would otherwise scroll up by that
	 * padding before it sticks, so the intro text moves at first. Using the
	 * block's own distance from the top of the page as the sticky offset
	 * makes it stick straight away, and the stage fills the screen below
	 * the header. The stage's height follows (100svh minus this offset).
	 *
	 * Skipped when --wbg-hero-moving-offset has been set by hand, or when
	 * the block is further down the page.
	 */
	matchStickyTopToPosition() {
		const { style } = this.el;
		style.removeProperty("--wbg-stage-top");

		const manualOffset = parseFloat(
			getComputedStyle(this.el).getPropertyValue("--wbg-hero-moving-offset"),
		);
		if (manualOffset) {
			return;
		}

		const docTop = this.el.getBoundingClientRect().top + window.scrollY;
		if (docTop > 0 && docTop <= window.innerHeight * 0.3) {
			style.setProperty("--wbg-stage-top", `${docTop.toFixed(2)}px`);
		}
	}

	/**
	 * How much taller the finished layout is than the stage (0 if it fits).
	 * Phones in particular can't fit the full-size pill, the headings, the
	 * text and the buttons in one screen. The stylesheet uses this to start
	 * the layout shifted up and to add room below the stage.
	 *
	 * @return {number} Overflow in px.
	 */
	measureOverflow() {
		if (!this.wrapper?.lastElementChild) {
			return 0;
		}

		const wrapperRect = this.wrapper.getBoundingClientRect();
		const lastRect = this.wrapper.lastElementChild.getBoundingClientRect();
		const paddingBottom = parseFloat(
			getComputedStyle(this.wrapper).paddingBottom,
		);
		const overflow = Math.max(
			0,
			Math.ceil(lastRect.bottom + paddingBottom - wrapperRect.bottom),
		);

		this.el.style.setProperty("--wbg-overflow", `${overflow}px`);
		return overflow;
	}

	onScroll() {
		if (!this.inView || this.ticking) {
			return;
		}
		this.ticking = true;
		window.requestAnimationFrame(() => {
			this.ticking = false;
			this.update();
		});
	}

	/**
	 * Write the phase values for the current scroll position.
	 *
	 * @param {boolean} force Write every value, even if unchanged.
	 */
	update(force = false) {
		const progress = clamp((window.scrollY - this.start) / this.distance, 0, 1);
		const reduced = this.reducedMotion.matches;

		for (const [name, phase] of Object.entries(PHASES)) {
			const value = reduced
				? Number(progress >= REDUCED_MOTION_SWITCH)
				: phase.ease(
						clamp((progress - phase.from) / (phase.to - phase.from), 0, 1),
					);

			if (force || Math.abs(value - (this.values[name] ?? -1)) > 0.0005) {
				this.values[name] = value;
				this.el.style.setProperty(`--wbg-p-${name}`, value.toFixed(4));
			}
		}

		this.el.classList.toggle("is-complete", progress >= 1);
	}

	setUpVideo() {
		if (!this.video) {
			return;
		}

		// Reveal the video only once it has a frame on screen. Until then the
		// poster underneath shows through.
		this.video.addEventListener(
			"playing",
			() => this.el.classList.add("is-video-playing"),
			{ once: true },
		);

		if (this.toggle) {
			this.toggle.hidden = false;
			this.toggle.addEventListener("click", () => {
				this.userPaused = !this.userPaused;
				// A visitor who presses play shouldn't have to wait for the
				// rest of the page.
				this.videoAllowed = true;
				this.updateToggle();
				this.syncPlayback();
			});
			this.updateToggle();
		}

		const allowVideo = () => {
			this.videoAllowed = true;
			if (!this.userPaused) {
				this.video.preload = "auto";
			}
			this.syncPlayback();
		};

		if (!this.poster || document.readyState === "complete") {
			allowVideo();
		} else {
			window.addEventListener("load", allowVideo, { once: true });
		}
	}

	syncPlayback() {
		if (!this.video) {
			return;
		}

		const shouldPlay =
			this.videoAllowed && this.inView && !this.userPaused && !document.hidden;

		if (shouldPlay && this.video.paused) {
			const playing = this.video.play();
			// Autoplay can be refused (e.g. iOS Low Power Mode). Show the
			// play button so the visitor can start it.
			playing?.catch(() => {
				this.userPaused = true;
				this.updateToggle();
			});
		} else if (!shouldPlay && !this.video.paused) {
			this.video.pause();
		}
	}

	updateToggle() {
		if (!this.toggle) {
			return;
		}
		const paused = this.userPaused;
		this.toggle.classList.toggle("is-paused", paused);
		this.toggle.setAttribute(
			"aria-label",
			paused ? this.toggle.dataset.labelPlay : this.toggle.dataset.labelPause,
		);
	}
}

function init() {
	document
		.querySelectorAll(".wbg-hero-moving.is-scroll-animated")
		.forEach((el) => new HeroMoving(el).init());
}

if (document.readyState === "loading") {
	document.addEventListener("DOMContentLoaded", init);
} else {
	init();
}
