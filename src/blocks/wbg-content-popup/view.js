/**
 * Popup: front-end behaviour.
 *
 * How it works:
 * - On load, the popup opens with showModal() after its delay
 *   (data-delay, in seconds), unless this visitor has already closed this
 *   version of the message (data-version, saved in localStorage).
 * - Closing it any way (the X, Esc, a click on the backdrop, or a link or
 *   button inside it) saves the version, so it doesn't come back on the
 *   next page. Changing the "Message version" setting shows it again.
 * - If localStorage isn't available (some private modes), the popup still
 *   works, but it may show again on the next page load.
 *
 * Accessibility:
 * - showModal() moves focus into the popup, keeps Tab inside it, makes the
 *   page behind it inert, and closes on Esc.
 * - Focus goes back to whatever had it before the popup opened.
 * - Page scrolling is locked while it's open (in style.scss).
 */

const STORAGE_KEY = "wbg-content-popup-dismissed";

function getDismissed() {
	try {
		return window.localStorage.getItem(STORAGE_KEY);
	} catch (error) {
		return null;
	}
}

function setDismissed(version) {
	try {
		window.localStorage.setItem(STORAGE_KEY, version);
	} catch (error) {
		// Storage blocked: the popup may show again next time.
	}
}

class ContentPopup {
	constructor(dialog) {
		this.dialog = dialog;
		this.version = dialog.dataset.version || "1";
		this.delay = Math.max(0, parseFloat(dialog.dataset.delay) || 0);
		this.returnFocus = null;
	}

	init() {
		if (typeof this.dialog.showModal !== "function") {
			return;
		}

		if (getDismissed() === this.version) {
			return;
		}

		this.dialog.addEventListener("close", () => this.onClose());

		// A click on the backdrop (outside the panel) closes it. The
		// dialog element itself is the target only when the backdrop is
		// clicked, because the panel's content covers the rest.
		this.dialog.addEventListener("click", (event) => {
			if (event.target === this.dialog) {
				this.close();
			}
		});

		// Following a link inside the popup counts as closing it.
		this.dialog.addEventListener("click", (event) => {
			if (event.target.closest("a[href]")) {
				setDismissed(this.version);
			}
		});

		window.setTimeout(() => this.open(), this.delay * 1000);
	}

	open() {
		if (this.dialog.open) {
			return;
		}
		this.returnFocus = document.activeElement;
		this.dialog.showModal();
	}

	close() {
		if (this.dialog.open) {
			this.dialog.close();
		}
	}

	onClose() {
		setDismissed(this.version);

		if (this.returnFocus && typeof this.returnFocus.focus === "function") {
			this.returnFocus.focus({ preventScroll: true });
		}
	}
}

function init() {
	document
		.querySelectorAll("dialog.wbg-content-popup")
		.forEach((dialog) => new ContentPopup(dialog).init());
}

if (document.readyState === "loading") {
	document.addEventListener("DOMContentLoaded", init);
} else {
	init();
}
