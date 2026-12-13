/**
 * Content - Media: autoplaying videos.
 *
 * render.php removes `autoplay` from autoplaying videos, sets
 * preload="none" and marks them with data-wbg-autoplay, so nothing
 * downloads on page load. This script then:
 * - plays each video only while it is on (or near) the screen, and pauses
 *   it when it scrolls away or the tab is hidden;
 * - leaves it paused on its poster for visitors who prefer reduced motion
 *   or have data saver on (they can still press play);
 * - adds a pause/play button (WCAG 2.2.2) to videos without controls.
 *   Videos with controls use the browser's own play/pause.
 */

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const saveData = !!navigator.connection?.saveData;

const ICON_PAUSE =
	'<svg class="wbg-content-media__icon-pause" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><rect x="3" y="2" width="3.5" height="12" rx="1" /><rect x="9.5" y="2" width="3.5" height="12" rx="1" /></svg>';
const ICON_PLAY =
	'<svg class="wbg-content-media__icon-play" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 2.5v11a1 1 0 0 0 1.5.86l9-5.5a1 1 0 0 0 0-1.72l-9-5.5A1 1 0 0 0 4 2.5Z" /></svg>';

class AutoplayVideo {
	constructor(video) {
		this.video = video;
		this.inView = false;
		this.userPaused = reducedMotion.matches || saveData;
		this.toggle = null;
		// Set while this script plays/pauses, so the video's own events can
		// tell those apart from the visitor using the native controls.
		this.internal = false;
	}

	init() {
		const { video } = this;

		// Autoplay is only allowed for muted video.
		video.muted = true;

		if (!video.controls) {
			this.addToggle();
		} else {
			// Respect the visitor's own play/pause on the native controls.
			video.addEventListener("pause", () => {
				if (!this.internal) {
					this.userPaused = true;
				}
			});
			video.addEventListener("play", () => {
				if (!this.internal) {
					this.userPaused = false;
				}
			});
		}

		this.updateToggle();
	}

	addToggle() {
		const { video } = this;

		// Wrap the video so the button sits on it, not on the caption.
		const frame = document.createElement("div");
		frame.className = "wbg-content-media__video-frame";
		video.before(frame);
		frame.append(video);

		const toggle = document.createElement("button");
		toggle.type = "button";
		toggle.className = "wbg-content-media__toggle";
		toggle.innerHTML = ICON_PAUSE + ICON_PLAY;
		toggle.addEventListener("click", () => {
			this.userPaused = !this.userPaused;
			this.updateToggle();
			this.sync();
		});
		frame.append(toggle);

		this.toggle = toggle;
	}

	updateToggle() {
		if (!this.toggle) {
			return;
		}
		const { labelPlay, labelPause } = this.video.dataset;
		this.toggle.classList.toggle("is-paused", this.userPaused);
		this.toggle.setAttribute(
			"aria-label",
			this.userPaused ? labelPlay || "Play video" : labelPause || "Pause video",
		);
	}

	sync() {
		const { video } = this;
		const shouldPlay = this.inView && !this.userPaused && !document.hidden;

		if (shouldPlay && video.paused) {
			video.preload = "auto";
			this.internal = true;
			const playing = video.play();
			// Autoplay can be refused (e.g. iOS Low Power Mode). Show the play
			// button so the visitor can start it.
			Promise.resolve(playing)
				.catch(() => {
					this.userPaused = true;
					this.updateToggle();
				})
				.finally(() => {
					this.internal = false;
				});
		} else if (!shouldPlay && !video.paused) {
			this.internal = true;
			video.pause();
			// The pause event fires on the next tick.
			setTimeout(() => {
				this.internal = false;
			});
		}
	}
}

function init() {
	const videos = Array.from(
		document.querySelectorAll(".wbg-content-media video[data-wbg-autoplay]"),
		(video) => {
			const item = new AutoplayVideo(video);
			item.init();
			return item;
		},
	);

	if (!videos.length) {
		return;
	}

	const byElement = new Map(videos.map((item) => [item.video, item]));

	// Start a little before the video reaches the screen, so it's playing by
	// the time it's visible.
	const observer = new IntersectionObserver(
		(entries) => {
			for (const entry of entries) {
				const item = byElement.get(entry.target);
				if (item) {
					item.inView = entry.isIntersecting;
					item.sync();
				}
			}
		},
		{ rootMargin: "200px 0px" },
	);

	videos.forEach((item) => observer.observe(item.video));

	document.addEventListener("visibilitychange", () =>
		videos.forEach((item) => item.sync()),
	);

	reducedMotion.addEventListener("change", () => {
		videos.forEach((item) => {
			item.userPaused = reducedMotion.matches || saveData;
			item.updateToggle();
			item.sync();
		});
	});
}

if (document.readyState === "loading") {
	document.addEventListener("DOMContentLoaded", init);
} else {
	init();
}
