/**
 * Progressive Disclosure
 *
 * Content is not dumped onto the screen the moment a section becomes active.
 * Each group of related elements is tagged, then released one after another
 * as it crosses into view: a soft mask wipes down the element while the
 * element itself rises a short distance and settles on a damped curve.
 *
 * The stagger is deliberately uneven. A fixed 100ms step between every item
 * is a metronome and reads as machine timing; a step that eases out - large
 * between the first few, tightening after - reads as a hand dealing cards.
 *
 * All of the actual motion lives in CSS (see [data-reveal] in main.css). This
 * module only decides what is a group, what order it goes in, and when.
 */

/* Groups are declared as [selector, stagger step in ms]. The step is a base:
   the curve below stretches the first intervals and compresses the rest. */
const REVEAL_GROUPS = [
  ['.section-header > *', 90],
  ['.about-bento > .about-nav-panel', 0],
  ['.about-bento > .portrait-card', 0],
  ['.hardware-bento', 0],
  ['.hardware-specs-grid > .spec-item', 75],
  ['.contact-info-panel > .contact-chip', 65],
  ['.contact-form-card', 0],
  ['.projects-bento', 0],
  ['.site-footer', 0]
];

/* Ease the stagger itself. index 0,1,2,3... maps to a delay that grows fast
   then flattens, so a long row does not end up waiting three seconds for its
   last item while the first four still feel deliberately spaced. */
function staggerDelay(index, step) {
  if (step <= 0 || index <= 0) return 0;
  return Math.round(step * (1 - Math.exp(-index * 0.55)) / 0.42);
}

export function initReveal() {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const tagged = [];
  REVEAL_GROUPS.forEach(([selector, step]) => {
    document.querySelectorAll(selector).forEach((el, i) => {
      // A node caught by two group selectors keeps the first delay it was
      // given rather than being re-timed by the later group.
      if (el.hasAttribute('data-reveal')) return;
      el.setAttribute('data-reveal', '');
      el.style.setProperty('--reveal-delay', `${staggerDelay(i, step)}ms`);
      tagged.push(el);
    });
  });

  if (prefersReduced || !('IntersectionObserver' in window)) {
    tagged.forEach((el) => el.classList.add('is-revealed', 'reveal-done'));
    return;
  }

  // Set the first time the observer delivers anything at all. If it is still
  // false when the failsafe runs, the observer is not working.
  let observerFired = false;

  const observer = new IntersectionObserver((entries) => {
    observerFired = true;
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      el.classList.add('is-revealed');
      observer.unobserve(el);

      // Drop the mask and the will-change hint once the wipe has finished.
      // A live mask keeps clipping the element's own hover shadow, and a
      // permanent will-change holds a compositing layer for nothing.
      const delay = parseFloat(el.style.getPropertyValue('--reveal-delay')) || 0;
      window.setTimeout(() => {
        el.classList.add('reveal-done');
        el.style.willChange = 'auto';
      }, delay + 520);
    });
  }, {
    // Fires a little before the element reaches the fold, so the motion is
    // already underway by the time it is properly on screen - content that
    // starts animating only once you are looking straight at it always
    // reads as late.
    rootMargin: '0px 0px -12% 0px',
    threshold: 0.08
  });

  tagged.forEach((el) => observer.observe(el));

  // Failsafe. A reveal-on-scroll system has one catastrophic failure mode: if
  // the observer never delivers - a browser that throttles rendering, a page
  // restored from bfcache mid-scroll, an offscreen or embedded frame - the
  // content stays at opacity 0 forever and the page looks empty.
  //
  // The test is whether the observer has spoken at all, not whether time has
  // passed. Revealing everything on a plain timeout would also fire on a
  // perfectly healthy page and pre-reveal the whole document, which is the
  // one thing this module exists to avoid.
  const failsafe = window.setTimeout(() => {
    if (observerFired) return;
    tagged.forEach((el) => {
      observer.unobserve(el);
      el.style.setProperty('--reveal-delay', '0ms');
      el.classList.add('is-revealed', 'reveal-done');
      el.style.willChange = 'auto';
    });
  }, 4000);

  return () => {
    window.clearTimeout(failsafe);
    observer.disconnect();
  };
}
