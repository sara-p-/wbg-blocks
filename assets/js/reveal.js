// This is the code to animate each block on the site as is comes into view.
/* ==========================================================
   Reveal settings: adjust these
   ========================================================== */
const REVEAL_SETTINGS = {
	selector: ".reveal", // elements to animate (added by animate.php)
	visibleClass: "is-visible", // class added when an element comes into view
	threshold: 0.2, // share of the element that must be visible (0–1)
	rootMargin: "0px 0px -10% 0px", // shrink/grow the trigger area; negative bottom = trigger a bit later
	once: true, // true = animate once; false = replay each time it scrolls back in
	stagger: 0.1, // seconds between items that appear at the same time (0 = off)
	maxStagger: 0.5, // cap so long lists don't wait forever
};

/* ==========================================================
   Script (no need to edit below)
   ========================================================== */
(() => {
	const s = REVEAL_SETTINGS;
	document.documentElement.classList.add("js");

	const els = document.querySelectorAll(s.selector);
	if (!els.length) return;

	// Older browsers without IntersectionObserver: just show everything.
	if (!("IntersectionObserver" in window)) {
		els.forEach((el) => el.classList.add(s.visibleClass));
		return;
	}

	const io = new IntersectionObserver(
		(entries, observer) => {
			let i = 0;
			entries.forEach((entry) => {
				const el = entry.target;
				if (entry.isIntersecting) {
					if (s.stagger > 0) {
						const delay = Math.min(i * s.stagger, s.maxStagger);
						el.style.setProperty("--reveal-delay", `${delay}s`);
						i++;
					}
					el.classList.add(s.visibleClass);
					if (s.once) observer.unobserve(el);
				} else if (!s.once) {
					el.classList.remove(s.visibleClass);
					el.style.removeProperty("--reveal-delay");
				}
			});
		},
		{ threshold: s.threshold, rootMargin: s.rootMargin },
	);

	els.forEach((el) => io.observe(el));
})();
