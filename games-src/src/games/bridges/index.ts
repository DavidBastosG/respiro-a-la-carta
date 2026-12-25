import { svgEl, type SvgAttrs } from '../../core/svg';
import { sizeAxes } from '../../core/difficulty';
import { t } from '../../core/i18n';
import type { GameModule } from '../../core/types';
import { el, TEXT_DY } from '../../core/util';
import { crosses, DEFAULT_VARIANT, SIZES, VARIANTS, type BridgesPuzzle } from './logic';
import './style.css';

/** Island radius, in cells. */
const RADIUS = 0.36;
/** A finger within this distance of an island's centre is on that island. */
const ISLAND_HIT = 0.5;
/** A tap within this distance of a possible bridge picks it. */
const EDGE_HIT = 0.3;
/** Bridges whose distances to a tap differ by less than this are as near, and the shortest is taken. */
const EDGE_TIE = 0.12;
/** Spacing of the two lines of a double bridge. */
const SPLIT = 0.075;

export interface BridgesState {
  /** Per possible bridge (see `puzzle.edges`): 0, 1 or 2 bridges drawn. */
  bridges: number[];
}

export const bridges: GameModule<BridgesPuzzle, BridgesState> = {
  id: 'bridges',
  title: 'Bridges',
  blurb: 'Join the islands with bridges to match their numbers.',
  icon: `<svg viewBox="0 0 30 30"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 7h12M9 23h12M7 9v12"/><path d="M23 8.4v13.2M21.2 8.4v13.2" stroke-width="1.5"/></g><g style="fill:var(--surface)" stroke="currentColor" stroke-width="2"><circle cx="7" cy="7" r="4.6"/><circle cx="23" cy="7" r="4.6"/><circle cx="7" cy="23" r="4.6"/><circle cx="23" cy="23" r="4.6"/></g><g font-family="system-ui,sans-serif" font-weight="700" font-size="7" text-anchor="middle" fill="currentColor"><text x="7" y="9.4">2</text><text x="23" y="9.4">3</text><text x="7" y="25.4">2</text><text x="23" y="25.4">3</text></g></svg>`,
  variants: VARIANTS,
  defaultVariant: DEFAULT_VARIANT,
  variantAxes: sizeAxes(SIZES),
  newState: (p) => ({ bridges: new Array(p.edges.length).fill(0) }),
  isSolved: (p, s) => p.solution.every((v, e) => s.bridges[e] === v),
  // Every island has its bridges, so what's left to go wrong is that some cross or that they don't all hang together.
  looksDone: (p, s) => {
    const degree = p.numbers.map(() => 0);
    p.edges.forEach(([a, b], e) => {
      degree[a] += s.bridges[e];
      degree[b] += s.bridges[e];
    });
    if (degree.some((d, k) => d !== p.numbers[k])) return false;
    const used = p.edges.filter((_, e) => s.bridges[e] > 0);
    return used.some((e, i) => used.slice(i + 1).some((f) => crosses(p.size, p.cells, e, f)))
      ? t('The numbers fit, but some bridges cross.')
      : t('The numbers fit, but the islands aren’t all connected.');
  },
  mistakes: (p, s) => s.bridges.flatMap((v, e) => (v > p.solution[e] ? [e] : [])),
  hasProgress: (_, s) => s.bridges.some((v) => v > 0),
  isValidSave: (p, s) => Array.isArray(s?.bridges) && s.bridges.length === p.edges.length,

  mount(ctx) {
    const { board } = ctx;
    const { size: n, cells, numbers, edges } = ctx.puzzle;
    board.style.setProperty('--span', String(n));
    const svg = svgEl('svg', { viewBox: `0 0 ${n} ${n}`, role: 'img', 'aria-label': t('Bridges board') }, board);
    const make = (tag: string, attrs: SvgAttrs, parent: Element = svg) => svgEl(tag, attrs, parent);
    const pos = cells.map((c) => ({ x: (c % n) + 0.5, y: Math.floor(c / n) + 0.5 }));

    // Faint grid dots so the playing field reads as a grid.
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) make('circle', { cx: c + 0.5, cy: r + 0.5, r: 0.04, class: 'pt' });
    const edgeEls = edges.map(([a, b]) => {
      const [pa, pb] = [pos[a], pos[b]];
      const guide = make('line', { x1: pa.x, y1: pa.y, x2: pb.x, y2: pb.y, class: 'guide' });
      const g = make('g', { class: 'bridge' });
      const horiz = pa.y === pb.y;
      const lines = [-SPLIT, 0, SPLIT].map((o) =>
        make('line', { x1: pa.x + (horiz ? 0 : o), y1: pa.y + (horiz ? o : 0), x2: pb.x + (horiz ? 0 : o), y2: pb.y + (horiz ? o : 0) }, g),
      );
      return { g, lines, guide };
    });
    const islandEls = pos.map(({ x, y }, k) => {
      const g = make('g', { class: 'island' });
      make('circle', { cx: x, cy: y, r: RADIUS }, g);
      const label = make('text', { x, y, dy: TEXT_DY }, g);
      label.textContent = String(numbers[k]);
      return g;
    });
    const crossing = edges.map((e, i) => edges.flatMap((f, j) => (j !== i && crosses(n, cells, e, f) ? [j] : [])));
    ctx.fit(n, n);
    ctx.toolbar.append(el('p', 'hint', t('Tap the line between two islands: one bridge → two → none. Or tap both islands, or drag.')));

    const edgeBetween = (a: number, b: number): number => edges.findIndex(([p, q]) => (p === a && q === b) || (p === b && q === a));

    /** The island picked by a tap, waiting for a tap on a neighbour, or the one a drag sets off from; -1 for none. */
    let picked = -1;

    const render = () => {
      const s = ctx.state.bridges;
      if (ctx.finished) picked = -1;
      const degree = new Array<number>(cells.length).fill(0);
      edges.forEach(([a, b], e) => {
        degree[a] += s[e];
        degree[b] += s[e];
      });
      edgeEls.forEach(({ g, lines, guide }, e) => {
        const v = s[e];
        guide.style.display = v > 0 || ctx.finished ? 'none' : '';
        lines[0].style.display = lines[2].style.display = v === 2 ? 'inline' : 'none';
        lines[1].style.display = v === 1 ? 'inline' : 'none';
        const bad = v > 0 && crossing[e].some((f) => s[f] > 0);
        g.setAttribute('class', `bridge${bad ? ' bad' : ''}`);
      });
      islandEls.forEach((g, k) => {
        const cls = degree[k] > numbers[k] ? ' bad' : degree[k] === numbers[k] ? ' done' : '';
        const pick = k === picked ? ' picked' : picked >= 0 && edgeBetween(picked, k) >= 0 ? ' near' : '';
        g.setAttribute('class', `island${cls}${pick}`);
      });
    };

    const local = (e: PointerEvent): [number, number] => {
      const r = svg.getBoundingClientRect();
      const k = r.width / n;
      return [(e.clientX - r.left) / k, (e.clientY - r.top) / k];
    };
    const islandAt = (x: number, y: number): number => {
      let best = -1;
      let bestD = ISLAND_HIT;
      pos.forEach((p, k) => {
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < bestD) [best, bestD] = [k, d];
      });
      return best;
    };
    const edgeNear = (x: number, y: number): number => {
      const hits: { e: number; d: number; length: number }[] = [];
      edges.forEach(([a, b], e) => {
        const [pa, pb] = [pos[a], pos[b]];
        const px = Math.max(Math.min(pa.x, pb.x), Math.min(Math.max(pa.x, pb.x), x));
        const py = Math.max(Math.min(pa.y, pb.y), Math.min(Math.max(pa.y, pb.y), y));
        const d = Math.hypot(px - x, py - y);
        if (d < EDGE_HIT) hits.push({ e, d, length: Math.abs(pa.x - pb.x) + Math.abs(pa.y - pb.y) });
      });
      const nearest = Math.min(...hits.map((h) => h.d));
      return hits.filter((h) => h.d - nearest < EDGE_TIE).sort((a, b) => a.length - b.length || a.d - b.d)[0]?.e ?? -1;
    };

    let gesture: {
      id: number;
      island: number;
      edge: number;
      x: number;
      y: number;
      moved: boolean;
      /** The bridges before the gesture. */
      before: number[];
      /** The bridge the drag has just drawn: where it set off from, and how many there were before. */
      last: { from: number; edge: number; before: number } | null;
    } | null = null;
    const bump = (e: number) => {
      ctx.state.bridges[e] = (ctx.state.bridges[e] + 1) % 3;
      render();
    };
    const down = (e: PointerEvent) => {
      if (gesture || !e.isPrimary || e.button !== 0 || ctx.finished) return;
      const [x, y] = local(e);
      const island = islandAt(x, y);
      const edge = island < 0 ? edgeNear(x, y) : -1;
      if (island < 0 && edge < 0) return;
      e.preventDefault();
      gesture = { id: e.pointerId, island, edge, x, y, moved: false, before: [...ctx.state.bridges], last: null };
    };
    const move = (e: PointerEvent) => {
      if (!gesture || e.pointerId !== gesture.id) return;
      const [x, y] = local(e);
      if (!gesture.moved && Math.hypot(x - gesture.x, y - gesture.y) > 0.2) {
        gesture.moved = true;
        // Show where the drag can go.
        picked = gesture.island;
        render();
      }
      if (gesture.island < 0) return;
      const cur = islandAt(x, y);
      if (cur >= 0 && cur !== gesture.island) {
        const { island, last } = gesture;
        const edge = edgeBetween(island, cur);
        gesture.island = picked = cur;
        if (last && last.edge === edge && last.from === cur) {
          // Back where it came from: take back the bridge just drawn.
          ctx.state.bridges[edge] = last.before;
          gesture.last = null;
        } else if (edge >= 0) {
          gesture.last = { from: island, edge, before: ctx.state.bridges[edge] };
          bump(edge);
        }
        render();
      }
    };
    const up = (e: PointerEvent) => {
      if (!gesture || e.pointerId !== gesture.id) return;
      const g = gesture;
      // A touch the system took away (pointercancel) is not a tap.
      if (!g.moved && e.type === 'pointerup') {
        if (g.edge >= 0) {
          picked = -1;
          bump(g.edge);
        } else {
          const edge = picked < 0 ? -1 : edgeBetween(picked, g.island);
          picked = edge >= 0 || g.island === picked ? -1 : g.island;
          if (edge >= 0) bump(edge);
          else render();
        }
      }
      if (g.moved && picked >= 0) {
        picked = -1;
        render();
      }
      gesture = null;
      const after = [...ctx.state.bridges];
      if (after.every((v, k) => v === g.before[k])) return;
      // The state to go back to is the one from before the gesture.
      ctx.state.bridges = g.before;
      ctx.checkpoint();
      ctx.state.bridges = after;
      ctx.commit();
    };
    svg.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);

    return {
      render,
      showMistakes: (wrong) =>
        wrong.forEach((e) => edgeEls[e].g.setAttribute('class', `${edgeEls[e].g.getAttribute('class')} wrong`)),
      destroy() {
        svg.removeEventListener('pointerdown', down);
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
      },
    };
  },
};
