/** Width of the strip along each side where iOS starts its history swipe. */
const EDGE = 30;
/** Controls that still need the tap a cancelled touchstart would swallow. */
const INTERACTIVE = 'button, a, input, select, textarea, label, summary';

/**
 * Stops the browser's swipe-from-the-edge back/forward gesture (iOS Safari and
 * installed PWAs), so dragging across a board from its outermost column
 * doesn't leave the game. Cancelling the touchstart is the only hook WebKit
 * offers; pointer events still fire, so board input is unaffected.
 */
export function blockEdgeSwipe() {
  document.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length !== 1 || !e.cancelable) return;
      const x = e.touches[0].clientX;
      if (x > EDGE && x < window.innerWidth - EDGE) return;
      if (e.target instanceof Element && e.target.closest(INTERACTIVE)) return;
      e.preventDefault();
    },
    { passive: false },
  );
}
