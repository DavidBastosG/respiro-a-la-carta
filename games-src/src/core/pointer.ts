/** Index of the board cell (an element with `data-i`) under a viewport point. */
export function cellAt(board: HTMLElement, x: number, y: number): number | null {
  const el = document.elementFromPoint(x, y);
  const cell = el instanceof Element ? el.closest<HTMLElement>('[data-i]') : null;
  if (!cell || !board.contains(cell)) return null;
  return Number(cell.dataset.i);
}

export interface StrokeHandlers {
  /** Finger down on a cell; return false to ignore the gesture. */
  start(cell: number): boolean;
  /** The finger moved onto another cell (gaps from fast swipes are filled in). */
  enter?(cell: number): void;
  /**
   * Finger lifted. `moved` is false for a plain tap. `cancelled` means the system took the gesture away
   * (pointercancel) instead: `moved` is then true, so nothing is taken for a tap, and a handler that acts on
   * where a drag ends should let it go.
   */
  end(moved: boolean, cancelled: boolean): void;
}

/**
 * Tracks one-finger tap/drag gestures over the cells of a board. Extra fingers
 * are ignored. Returns a function that removes the listeners.
 */
export function trackStrokes(board: HTMLElement, handlers: StrokeHandlers, hit = cellAt): () => void {
  let active: { pointerId: number; last: number; x: number; y: number; moved: boolean } | null = null;

  const visit = (x: number, y: number) => {
    if (!active) return;
    // Sample along the segment so quick swipes don't skip cells.
    const dx = x - active.x;
    const dy = y - active.y;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 6));
    for (let s = 1; s <= steps; s++) {
      const cell = hit(board, active.x + (dx * s) / steps, active.y + (dy * s) / steps);
      if (cell !== null && cell !== active.last) {
        active.last = cell;
        active.moved = true;
        handlers.enter?.(cell);
      }
    }
    active.x = x;
    active.y = y;
  };

  const down = (e: PointerEvent) => {
    // Only the main mouse button plays; touch and pen always report button 0.
    if (active || !e.isPrimary || e.button !== 0) return;
    const cell = hit(board, e.clientX, e.clientY);
    if (cell === null) return;
    e.preventDefault();
    if (!handlers.start(cell)) return;
    active = { pointerId: e.pointerId, last: cell, x: e.clientX, y: e.clientY, moved: false };
  };
  const move = (e: PointerEvent) => {
    if (active && e.pointerId === active.pointerId) visit(e.clientX, e.clientY);
  };
  const up = (e: PointerEvent) => {
    if (!active || e.pointerId !== active.pointerId) return;
    const { moved } = active;
    const cancelled = e.type === 'pointercancel';
    active = null;
    handlers.end(moved || cancelled, cancelled);
  };

  board.addEventListener('pointerdown', down);
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
  return () => {
    board.removeEventListener('pointerdown', down);
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', up);
  };
}

/**
 * Tap-to-cycle / drag-to-paint input shared by the shading games. A tap advances the cell to its next value. A drag
 * only ever fills empty cells, so it can't undo what is already on the board: with the value in `dragValue`, or,
 * without one, with what the first cell holds (an empty one is filled as a tap would).
 */
export function cyclePaint(opts: {
  board: HTMLElement;
  canEdit(): boolean;
  locked(i: number): boolean;
  /** The player's values, one per cell, changed in place. */
  cells(): number[];
  /** The value of an empty cell. */
  empty: number;
  next(v: number): number;
  /** Fills in a cell, for games where that changes others too. Defaults to setting its value. */
  put?(i: number, v: number): void;
  /** What a drag paints, in games where a row of the first tap's value would always be wrong (bulbs, tents). */
  dragValue?: number;
  /** What a drag paints when it sets off from a locked cell that holds nothing itself (an island's number). */
  lockedDragValue?: number;
  checkpoint(): void;
  /** Some cells changed (render them). */
  changed(): void;
  commit(): void;
}): () => void {
  const put = opts.put ?? ((i, v) => void (opts.cells()[i] = v));
  /** The stroke in progress: the board before it, and what it paints once it has turned out to be a drag. */
  let stroke: { start: number; before: number[]; paint: number | null } | null = null;

  const restore = (values: number[]) => values.forEach((v, i) => (opts.cells()[i] = v));
  const fill = (i: number) => {
    if (!opts.locked(i) && opts.cells()[i] === opts.empty) put(i, stroke!.paint!);
  };
  return trackStrokes(opts.board, {
    start(i) {
      const locked = opts.locked(i);
      // A drag may set off from a locked cell, to copy what it holds or, when what a drag paints is fixed, to dot what
      // a number sees, say.
      const fromLocked = opts.cells()[i] !== opts.empty || (opts.dragValue ?? opts.lockedDragValue) !== undefined;
      if (!opts.canEdit() || (locked && !fromLocked)) return false;
      stroke = { start: i, before: [...opts.cells()], paint: null };
      if (!locked) put(i, opts.next(opts.cells()[i]));
      opts.changed();
      return true;
    },
    enter(i) {
      if (!stroke) return;
      if (stroke.paint === null) {
        // Not a tap after all: take back what the tap had done.
        restore(stroke.before);
        const first = stroke.before[stroke.start];
        const fixed = opts.dragValue ?? (opts.locked(stroke.start) && first === opts.empty ? opts.lockedDragValue : undefined);
        stroke.paint = fixed ?? (first === opts.empty ? opts.next(first) : first);
        fill(stroke.start);
      }
      fill(i);
      opts.changed();
    },
    end(_, cancelled) {
      if (!stroke) return;
      const { before, paint } = stroke;
      stroke = null;
      if (cancelled && paint === null) {
        restore(before);
        opts.changed();
      }
      const after = [...opts.cells()];
      if (after.every((v, i) => v === before[i])) return;
      // The state to go back to is the one from before the stroke.
      restore(before);
      opts.checkpoint();
      restore(after);
      opts.commit();
    },
  });
}
