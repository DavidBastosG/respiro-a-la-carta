import { trackPlay } from './analytics';
import { dailyNumber, dailySeed, hintsText, shareText } from './daily';
import { DAILY_DIR } from '../pages/dirs';
import { cancelGeneration, generatePuzzle, preparePuzzle, takePrepared } from './generate';
import { openGuide, shouldAutoShowGuide } from './guide';
import { guideFor } from './guides';
import { lang, t } from './i18n';
import {
  getProgressReport,
  recordLoss as recordProgressLoss,
  recordWin as recordProgressWin,
  setAutoMode,
  suggestedVariant,
  type ProgressionUpdate,
} from './progression';
import { randomSeed } from './rng';
import { openShare } from './share';
import { keepStorage, load, save } from './storage';
import type { BasePuzzle, GameContext, GameModule, GameView } from './types';
import { axisPicks, el, firstVariant, formatResult, formatTime, variantLabel } from './util';

const MAX_HISTORY = 300;
/** Only show the spinner if generation is noticeably slow. */
const LOADING_DELAY = 150;

export interface Saved<P = BasePuzzle, S = unknown> {
  v: 1;
  variant: string;
  puzzle: P;
  state: S;
  /** Milliseconds played. */
  elapsed: number;
  solved: boolean;
  lost: boolean;
  /** When it was last played, as `Date.now()`. Saves from before this was kept have none. */
  at?: number;
  /** A daily challenge's number (see `daily.ts`); other puzzles have none. */
  day?: number;
  /** The board was lost once, which shows its mines, so its time is no best time. */
  steppedBack?: boolean;
  /** How many times Check was used, for the daily challenge and adaptive difficulty. */
  checks?: number;
  /** How many times Restart was used on this puzzle. */
  restarts?: number;
}

export const sessionKey = (id: string) => `game:${id}`;
/** The daily challenge is saved apart, so that it doesn't replace the puzzle in progress. */
export const dailyKey = (id: string) => `daily:${id}`;
const settingsKey = (id: string) => `settings:${id}`;
export const BEST_KEY = 'best';

export function bestTimes(): Record<string, number> {
  return load<Record<string, number>>(BEST_KEY) ?? {};
}

/** Whether the player has ever solved this game. Someone who has isn't a newcomer, even with no puzzle in progress. */
const hasWon = (id: string) => Object.keys(bestTimes()).some((key) => key.startsWith(`${id}:`));

export function loadSession(game: GameModule, key = sessionKey(game.id)): Saved | null {
  const saved = load<Saved>(key);
  if (!saved || saved.v !== 1 || !saved.puzzle || saved.state === undefined) return null;
  if (!game.variants.some((v) => v.id === saved.variant)) return null;
  try {
    if (game.isValidSave && !game.isValidSave(saved.puzzle, saved.state)) return null;
  } catch {
    return null;
  }
  return saved;
}

const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel)!;

const SUDOKU_SIZE_KEY = 'sudoku:preferred-size';
const MANUAL_SIZE_GAMES = new Set(['sudoku']);

export function preferredSizeOf(game: GameModule): string | undefined {
  if (!MANUAL_SIZE_GAMES.has(game.id) || !game.variantAxes?.length) return undefined;
  const saved = load<string>(SUDOKU_SIZE_KEY);
  const valid = game.variantAxes[0].options.some((o) => o.id === saved);
  return valid && saved ? saved : '9';
}

function sizeIdOfVariant(game: GameModule, variant: string): string | undefined {
  if (!MANUAL_SIZE_GAMES.has(game.id) || !game.variantAxes?.length) return undefined;
  return axisPicks(game.variantAxes, variant)[0];
}

function progressOptsFor(game: GameModule, variant?: string): { sizeId?: string } | undefined {
  if (!MANUAL_SIZE_GAMES.has(game.id)) return undefined;
  const sizeId = variant ? sizeIdOfVariant(game, variant) : preferredSizeOf(game);
  return sizeId ? { sizeId } : undefined;
}

/** Drives the game screen for one game at a time. */
export class GameScreen {
  private readonly screen = $('#game-screen');
  private readonly titleEl = $('#game-title');
  private readonly metaEl = $('#game-meta');
  private readonly timerEl = $('#timer');
  private readonly playEl = $<HTMLElement>('.play');
  private readonly wrap = $('#board-wrap');
  private readonly loadingEl = $('#loading');
  private readonly statusEl = $('#status');
  private readonly toolbar = $('#toolbar');
  private readonly undoBtn = $<HTMLButtonElement>('#undo');
  private readonly checkBtn = $<HTMLButtonElement>('#check');
  private readonly restartBtn = $<HTMLButtonElement>('#restart');
  private readonly sheet = $<HTMLDialogElement>('#sheet');
  private sizeBar: HTMLElement | null = null;

  private game: GameModule | null = null;
  private session: Saved<any, any> | null = null;
  private board: HTMLElement | null = null;
  private view: GameView | null = null;
  /** States to go back to, as JSON. One left by a restart also has the clock to put back. */
  private history: { state: string; elapsed?: number }[] = [];
  private settings: Record<string, boolean> = {};
  private runningSince: number | null = null;
  private ticker = 0;
  private loadToken = 0;
  private fitSize: [number, number] = [1, 1];
  private statusTimer = 0;
  private spinner = 0;
  /** Playing today's daily challenge rather than a puzzle of the player's choosing. */
  private daily = false;
  /** Latest adaptive-difficulty update to show in the win/loss status banner. */
  private lastProgression: ProgressionUpdate | null = null;
  /** Ensures a loss only counts once per lost board. */
  private lossRecordedForSeed: number | null = null;

  constructor(private readonly onBack: () => void) {
    $('#back').addEventListener('click', () => this.onBack());
    this.undoBtn.addEventListener('click', () => this.undo());
    this.checkBtn.addEventListener('click', () => this.check());
    this.restartBtn.addEventListener('click', () => this.restart());
    $('#game-rules').addEventListener('click', () => this.game && openGuide(this.game.id));
    $('#guide').addEventListener('close', () => this.syncTimer());
    $('#more').addEventListener('click', () => this.openSheet());
    new ResizeObserver(() => this.applyFit()).observe(this.wrap);
    document.addEventListener('visibilitychange', () => this.syncTimer());
    window.addEventListener('pagehide', () => this.persist());
  }

  open(game: GameModule, daily = false, requestedSize?: string) {
    this.close();
    this.game = game;
    this.daily = daily;
    // The daily puzzle is fixed: the "New" button only opens the settings and the rules.
    const more = $('#more');
    more.dataset.i18n = daily ? 'Options' : 'New';
    more.textContent = t(more.dataset.i18n);
    this.screen.hidden = false;
    this.titleEl.textContent = t(game.title);
    document.title = t(game.title);
    this.undoBtn.hidden = !!game.noUndo;
    this.checkBtn.hidden = !!game.noCheck;
    this.settings = Object.fromEntries((game.settings ?? []).map((s) => [s.id, s.default]));
    Object.assign(this.settings, load<Record<string, boolean>>(settingsKey(game.id)) ?? {});

    const saved = loadSession(game, this.key(game));
    const wantsDifferentSize =
      !daily &&
      Boolean(requestedSize) &&
      MANUAL_SIZE_GAMES.has(game.id) &&
      (!saved || sizeIdOfVariant(game, saved.variant) !== requestedSize);

    if (requestedSize && MANUAL_SIZE_GAMES.has(game.id)) {
      save(SUDOKU_SIZE_KEY, requestedSize);
    }

    const hasOngoing = Boolean(
      !wantsDifferentSize &&
        saved &&
        !saved.solved &&
        !saved.lost &&
        game.hasProgress(saved.puzzle, saved.state),
    );

    if (!wantsDifferentSize && saved && (!daily || saved.day === dailyNumber())) {
      this.start(saved);
    } else {
      const sizeId = requestedSize ?? preferredSizeOf(game);
      const opts = sizeId && MANUAL_SIZE_GAMES.has(game.id) ? { sizeId } : undefined;
      const report = getProgressReport(game, Date.now(), opts);
      const pick = daily
        ? game.defaultVariant
        : opts?.sizeId
          ? report.autoMode
            ? suggestedVariant(game, opts)
            : `${opts.sizeId}e`
          : report.autoMode
            ? suggestedVariant(game)
            : hasWon(game.id)
              ? game.defaultVariant
              : firstVariant(game);
      void this.newPuzzle(pick);
    }
    this.renderSizeBar();
    if (!hasOngoing && shouldAutoShowGuide(game.id)) {
      openGuide(game.id, { intro: true });
      this.syncTimer();
    }
  }

  private renderSizeBar() {
    this.sizeBar?.remove();
    this.sizeBar = null;
    const game = this.game;
    if (!game || this.daily || !MANUAL_SIZE_GAMES.has(game.id) || !game.variantAxes?.length) return;
    const sizeAxis = game.variantAxes[0];
    const bar = el('div', 'size-switcher-bar');
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', 'Tipo de Sudoku');
    const activeSize = this.session ? sizeIdOfVariant(game, this.session.variant) : preferredSizeOf(game);
    for (const opt of sizeAxis.options) {
      const btn = el('button', `size-switcher-btn${opt.id === activeSize ? ' is-active' : ''}`, opt.label);
      btn.type = 'button';
      btn.dataset.size = opt.id;
      btn.setAttribute('aria-pressed', String(opt.id === activeSize));
      btn.addEventListener('click', () => {
        const s = this.session;
        const currentSize = s ? sizeIdOfVariant(game, s.variant) : activeSize;
        if (opt.id === currentSize) return;
        if (s && !this.finished && game.hasProgress(s.puzzle, s.state)) {
          if (!confirm(`¿Cambiar a Sudoku ${opt.label} y empezar una partida nueva?`)) return;
        }
        save(SUDOKU_SIZE_KEY, opt.id);
        const opts = { sizeId: opt.id };
        const rep = getProgressReport(game, Date.now(), opts);
        const nextVar = rep.autoMode ? suggestedVariant(game, opts) : `${opt.id}e`;
        void this.newPuzzle(nextVar);
      });
      bar.append(btn);
    }
    this.playEl.prepend(bar);
    this.sizeBar = bar;
  }

  private updateSizeBar() {
    if (!this.sizeBar || !this.game || !this.session) return;
    const activeSize = sizeIdOfVariant(this.game, this.session.variant);
    this.sizeBar.querySelectorAll<HTMLButtonElement>('.size-switcher-btn').forEach((btn) => {
      const active = btn.dataset.size === activeSize;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  close() {
    if (!this.game) return;
    this.persist();
    this.view?.destroy?.();
    this.view = null;
    this.game = null;
    this.session = null;
    this.loadToken++;
    this.setLoading(false);
    cancelGeneration();
    this.sizeBar?.remove();
    this.sizeBar = null;
    this.screen.hidden = true;
    this.sheet.close();
    this.syncTimer();
  }

  private key(game: GameModule) {
    return this.daily ? dailyKey(game.id) : sessionKey(game.id);
  }

  private get finished() {
    return !!this.session && (this.session.solved || this.session.lost);
  }

  private async newPuzzle(variant: string) {
    const game = this.game!;
    const token = ++this.loadToken;
    this.setLoading(false);
    // A puzzle made ahead for this is used. Failing that, whatever is being generated is no longer wanted: free
    // the worker for this one.
    const prepared = game.initialPuzzle || this.daily ? null : takePrepared<BasePuzzle>(game.id, variant);
    if (!prepared) cancelGeneration();
    this.persist();
    this.view?.destroy?.();
    this.view = null;
    this.session = null;
    this.syncTimer();
    this.wrap.querySelector('.board')?.remove();
    this.toolbar.replaceChildren();
    this.setStatus('');
    this.updateChrome();
    const day = this.daily ? dailyNumber() : undefined;
    const seed = day ? dailySeed(game.id, day) : randomSeed();
    let puzzle: BasePuzzle;
    if (game.initialPuzzle) {
      puzzle = game.initialPuzzle(variant, seed);
    } else {
      this.setLoading(true);
      try {
        puzzle = await (prepared ?? generatePuzzle<BasePuzzle>(game.id, variant, seed));
      } catch (err) {
        if (token !== this.loadToken) return;
        console.error(err);
        this.setStatus(t("Couldn't create a puzzle."), 'bad');
        this.addStatusAction(t('Try again'), () => void this.newPuzzle(variant), true);
        return;
      } finally {
        if (token === this.loadToken) this.setLoading(false);
      }
    }
    if (token !== this.loadToken) return;
    this.start({ v: 1, variant, puzzle, state: game.newState(puzzle), elapsed: 0, solved: false, lost: false, day, checks: 0, restarts: 0 });
    this.lastProgression = null;
    this.lossRecordedForSeed = null;
    this.persist();
    trackPlay(game.id);
  }

  private start(session: Saved) {
    const game = this.game!;
    this.session = session;
    this.history = [];
    this.wrap.querySelector('.board')?.remove();
    this.toolbar.replaceChildren();
    this.board = el('div', `board board-${game.id}`);
    this.wrap.prepend(this.board);
    this.view = game.mount(this.context());
    this.view.render();
    this.applyFit();
    this.setStatus('');
    this.afterChange();
  }

  private context(): GameContext<any, any> {
    const shell = this;
    const board = this.board!;
    return {
      board,
      toolbar: this.toolbar,
      get puzzle() {
        return shell.session!.puzzle;
      },
      get state() {
        return shell.session!.state;
      },
      get finished() {
        return shell.finished;
      },
      checkpoint: () => {
        if (!this.session) return;
        this.history.push({ state: JSON.stringify(this.session.state) });
        if (this.history.length > MAX_HISTORY) this.history.shift();
      },
      commit: () => this.commit(),
      fit: (cols, rows) => {
        this.fitSize = [cols, rows];
        // For stylesheets that lay the screen out around the board (see Alibi).
        this.screen.style.setProperty('--fit-cols', String(cols));
        this.screen.style.setProperty('--fit-rows', String(rows));
        this.applyFit();
      },
      setting: (id) => !!this.settings[id],
      tell: (text) => this.setStatus(text, '', 2500),
      replacePuzzle: (puzzle, state) => {
        if (!this.session) return;
        this.session.puzzle = puzzle;
        this.session.state = state;
        this.history = [];
        this.commit();
      },
      generate: async (variant, seed, extra) => {
        const token = this.loadToken;
        this.setLoading(true);
        try {
          const puzzle = await generatePuzzle<any>(this.game!.id, variant, seed, extra);
          if (token !== this.loadToken) throw new Error('stale');
          return puzzle;
        } finally {
          if (token === this.loadToken) this.setLoading(false);
        }
      },
    };
  }

  /**
   * Shows the "Creating puzzle…" overlay, after a moment so that quick generations don't flash it, or takes it
   * away. Whoever moves on (another puzzle, another game, back to the menu) takes it away too: a generation
   * that has been left behind must not, and so cannot be relied on to.
   */
  private setLoading(on: boolean) {
    clearTimeout(this.spinner);
    if (on) this.spinner = window.setTimeout(() => (this.loadingEl.hidden = false), LOADING_DELAY);
    else this.loadingEl.hidden = true;
  }

  private applyFit() {
    if (!this.board) return;
    const [cols, rows] = this.fitSize;
    const w = this.wrap.clientWidth - 12;
    const h = this.wrap.clientHeight - 8;
    if (w <= 0 || h <= 0) return;
    const cell = Math.max(16, Math.min(72, Math.floor(Math.min(w / cols, h / rows))));
    this.board.style.setProperty('--cell', `${cell}px`);
  }

  private commit() {
    const { game, session } = this;
    if (!game || !session) return;
    if (!this.finished) {
      session.solved = game.isSolved(session.puzzle, session.state);
      session.lost = !session.solved && !!game.isLost?.(session.puzzle, session.state);
      if (session.solved) this.recordWin();
    }
    this.setStatus('');
    this.view?.render();
    this.afterChange();
    this.persist();
  }

  /** Refresh everything that depends on the session state. */
  private afterChange() {
    this.syncTimer();
    this.updateChrome();
    const { session } = this;
    if (!session) return;
    if (session.solved) this.showWin();
    if (session.lost) this.showLoss();
    this.prepareNext();
  }

  /**
   * Has the next puzzle made in the background once the player is into this one, so that "Next puzzle" doesn't
   * keep them waiting. Not before the first move: someone only looking around shouldn't cost a generation.
   */
  private prepareNext() {
    const { game, session } = this;
    if (!game || !session || game.initialPuzzle || this.daily) return;
    if (this.finished || game.hasProgress(session.puzzle, session.state)) preparePuzzle(game.id, session.variant, randomSeed());
  }

  private updateChrome() {
    const { game, session } = this;
    if (!game) return;
    const id = session ? `#${session.puzzle.seed.toString(36).toUpperCase()}` : '';
    if (this.daily) {
      this.metaEl.innerHTML = session?.day
        ? `Reta<em class="enterate-te enterate-te-bar">té</em> #${session.day}`
        : 'Reta<em class="enterate-te enterate-te-bar">té</em>';
    }
    else this.metaEl.textContent = [session && game.variants.length > 1 ? variantLabel(game, session.variant) : '', id].filter(Boolean).join(' · ');
    this.undoBtn.disabled = !session || this.finished || this.history.length === 0;
    this.checkBtn.disabled =
      !session || this.finished || !game.hasProgress(session.puzzle, session.state);
    this.restartBtn.hidden = false;
    this.restartBtn.disabled =
      !session || !game.hasProgress(session.puzzle, session.state) || session.lost;
    this.board?.classList.toggle('solved', !!session?.solved);
    this.board?.classList.toggle('lost', !!session?.lost);
    this.updateSizeBar();
    this.renderTime();
  }

  private undo() {
    const prev = this.history.pop();
    if (prev === undefined || !this.session || this.finished) return;
    this.session.state = JSON.parse(prev.state);
    // Undoing a restart gives the time back along with the board.
    if (prev.elapsed !== undefined) this.setClock(prev.elapsed);
    this.setStatus('');
    this.view?.render();
    this.afterChange();
    this.persist();
  }

  private check() {
    const { game, session, view } = this;
    if (!game || !session || !view || this.finished) return;
    const wrong = game.mistakes(session.puzzle, session.state);
    session.checks = (session.checks ?? 0) + 1;
    this.persist();
    if (wrong.length) {
      view.showMistakes(wrong);
      this.setStatus(t(wrong.length === 1 ? '{n} mistake found' : '{n} mistakes found', { n: wrong.length }), 'bad', 3000);
    } else {
      this.setStatus(t('No mistakes so far ✓'), 'good', 3000);
    }
  }

  private restart() {
    const { game, session } = this;
    if (!game || !session || session.lost) return;
    if (!game.hasProgress(session.puzzle, session.state)) return;
    if (!confirm('¿Borrar el tablero y empezar este puzzle desde cero?')) return;
    // Undo takes a restart back, clock included (except once already solved).
    if (this.finished) this.history = [];
    else this.history.push({ state: JSON.stringify(session.state), elapsed: this.elapsed() });
    session.state = game.retryState ? game.retryState(session.puzzle, session.state) : game.newState(session.puzzle);
    session.restarts = (session.restarts ?? 0) + 1;
    session.solved = false;
    session.lost = false;
    this.lossRecordedForSeed = null;
    this.setClock(0);
    this.commit();
  }

  private recordWin() {
    const { game, session } = this;
    if (!game || !session) return;
    this.syncTimer();
    this.lastProgression = recordProgressWin(
      game,
      {
        variant: session.variant,
        elapsed: session.elapsed,
        checks: session.checks ?? 0,
        restarts: session.restarts ?? 0,
        steppedBack: Boolean(session.steppedBack),
        daily: this.daily,
      },
      Date.now(),
      progressOptsFor(game, session.variant),
    );
    if (session.steppedBack) return keepStorage();
    const best = bestTimes();
    const key = `${game.id}:${session.variant}`;
    if (!(key in best) || session.elapsed < best[key]) {
      best[key] = session.elapsed;
      save(BEST_KEY, best);
    }
    keepStorage();
  }

  private showWin() {
    const { game, session } = this;
    if (!game || !session) return;
    const best = bestTimes()[`${game.id}:${session.variant}`];
    const suffix =
      best !== undefined && best >= session.elapsed && !session.steppedBack ? t(' · New best!') : best ? t(' · Best {time}', { time: formatResult(best) }) : '';
    if (session.day) return this.showDailyWin(game, session);
    const prog = this.lastProgression;
    const nextVariant = prog?.report.autoMode ? prog.report.currentVariant : session.variant;
    this.setStatus(t('Solved in {time} 🎉', { time: formatResult(session.elapsed) }) + suffix, 'win');
    if (prog?.summary) {
      this.statusEl.append(el('span', `status-note${prog.leveledUp ? ' status-levelup' : ''}`, prog.summary));
    }
    const nextLabel =
      prog?.leveledUp && prog.report.autoMode
        ? `Siguiente (${variantLabel(game, nextVariant)})`
        : t('Next puzzle');
    this.addStatusAction(nextLabel, () => void this.newPuzzle(nextVariant), true);
  }

  /** The daily challenge's win: share the result, or carry on with puzzles of one's own choosing. */
  private showDailyWin(game: GameModule, session: Saved) {
    const checks = session.checks ?? 0;
    this.setStatus(t('Solved in {time} 🎉', { time: formatResult(session.elapsed) }), 'win');
    const hints = hintsText(checks);
    this.statusEl.append(el('span', 'status-note', `${hints[0].toUpperCase()}${hints.slice(1)} · ${t('A new one tomorrow.')}`));
    this.addStatusAction(t('More puzzles'), () => location.replace(`#/${game.id}`));
    // A page of its own rather than the app: it has a link preview, and goes straight on to today's puzzle.
    const url = `${location.origin}${location.pathname}${DAILY_DIR[lang()]}`;
    const text = shareText(game.title, session.day!, session.elapsed, checks, url);
    const share = () =>
      openShare({
        title: t('Share result'),
        note: t('Scan the code with another phone’s camera to play today’s challenge.'),
        url,
        data: { text },
        copy: text,
      });
    this.addStatusAction(t('Share result'), share, true);
  }

  private showLoss() {
    const { game, session } = this;
    if (!game || !session) return;
    if (this.lossRecordedForSeed !== session.puzzle.seed) {
      this.lossRecordedForSeed = session.puzzle.seed;
      this.lastProgression = recordProgressLoss(
        game,
        {
          variant: session.variant,
          elapsed: session.elapsed,
          checks: session.checks ?? 0,
          restarts: session.restarts ?? 0,
          daily: this.daily,
        },
        Date.now(),
        progressOptsFor(game, session.variant),
      );
    }
    const nextVariant = this.lastProgression?.report.autoMode
      ? this.lastProgression.report.currentVariant
      : session.variant;
    this.setStatus(t('💥 Boom!'), 'bad');
    if (this.lastProgression?.summary) {
      this.statusEl.append(el('span', 'status-note', this.lastProgression.summary));
    }
    if (game.stepBackState) {
      this.addStatusAction(t('Step back'), () => {
        if (!this.session || !game.stepBackState) return;
        this.session.state = game.stepBackState(this.session.puzzle, this.session.state);
        this.session.lost = false;
        this.session.steppedBack = true;
        // In a daily challenge it counts as a hint.
        if (this.daily) this.session.checks = (this.session.checks ?? 0) + 1;
        this.commit();
      });
    }
    if (game.retryState) {
      this.addStatusAction(t('Retry board'), () => {
        if (!this.session || !game.retryState) return;
        this.session.state = game.retryState(this.session.puzzle, this.session.state);
        this.session.lost = false;
        // The mines have been shown: this no longer counts for the best time.
        this.session.steppedBack = true;
        this.session.restarts = (this.session.restarts ?? 0) + 1;
        this.lossRecordedForSeed = null;
        this.setClock(0);
        this.history = [];
        this.commit();
      });
    }
    this.addStatusAction(t('New puzzle'), () => void this.newPuzzle(nextVariant), true);
  }

  /** Shows a message under the board. With none, the line goes back to what the board itself calls for. */
  private setStatus(text: string, tone = '', clearAfter = 0) {
    clearTimeout(this.statusTimer);
    if (!text) [text, tone] = this.standingStatus();
    // Left alone when it already says this, so that a screen reader doesn't read the goal out after every move.
    if (!clearAfter && this.statusEl.className === `status ${tone}` && this.statusEl.textContent === text) return;
    this.statusEl.replaceChildren();
    this.statusEl.className = `status ${tone}`;
    if (text) this.statusEl.append(el('span', '', text));
    if (tone === 'aim' && this.game) {
      const howBtn = el('button', 'inline-rules-btn', 'Ver reglas');
      howBtn.type = 'button';
      howBtn.addEventListener('click', () => {
        if (this.game) {
          openGuide(this.game.id);
          this.syncTimer();
        }
      });
      this.statusEl.append(howBtn);
    }
    if (clearAfter) this.statusTimer = window.setTimeout(() => this.setStatus(''), clearAfter);
  }

  /** What stands under the board while there is no message: that a full board is wrong, or else the game's goal. */
  private standingStatus(): [text: string, tone: string] {
    const { game, session } = this;
    if (!game || !session || this.finished) return ['', ''];
    const done = game.looksDone?.(session.puzzle, session.state);
    if (done) return [typeof done === 'string' ? done : t('It’s complete, but something doesn’t fit. Try Check.'), 'bad'];
    return [guideFor(game.id, lang())?.aim ?? '', 'aim'];
  }

  private addStatusAction(label: string, onClick: () => void, primary = false) {
    const btn = el('button', primary ? 'primary' : '', label);
    btn.type = 'button';
    btn.addEventListener('click', onClick);
    this.statusEl.append(btn);
  }

  private shouldRun(): boolean {
    const { game, session } = this;
    if (!game || !session || this.finished || document.visibilityState !== 'visible') return false;
    if (document.querySelector('#guide[open]')) return false;
    return game.isStarted ? game.isStarted(session.puzzle, session.state) : true;
  }

  private syncTimer() {
    const run = this.shouldRun();
    if (run && this.runningSince === null) {
      this.runningSince = performance.now();
      this.ticker = window.setInterval(() => this.renderTime(), 1000);
    } else if (!run && this.runningSince !== null) {
      if (this.session) this.session.elapsed += performance.now() - this.runningSince;
      this.runningSince = null;
      clearInterval(this.ticker);
      this.persist();
    }
    this.renderTime();
  }

  private setClock(elapsed: number) {
    if (this.session) this.session.elapsed = elapsed;
    if (this.runningSince !== null) this.runningSince = performance.now();
  }

  private elapsed(): number {
    if (!this.session) return 0;
    return this.session.elapsed + (this.runningSince === null ? 0 : performance.now() - this.runningSince);
  }

  private renderTime() {
    this.timerEl.textContent = this.session ? formatTime(this.elapsed()) : '';
  }

  private persist() {
    const { game, session } = this;
    if (!game || !session) return;
    save(this.key(game), { ...session, elapsed: this.elapsed(), at: Date.now() });
  }

  private openSheet() {
    const game = this.game;
    if (!game) return;
    const session = this.session;
    let variant = session?.variant ?? game.defaultVariant;
    const body = el('form', 'sheet-body');
    body.method = 'dialog';

    body.append(el('h2', '', t(game.title)));

    // Adaptive difficulty progress card (per game, or per selected size for Sudoku).
    const pOpts = progressOptsFor(game, variant);
    const prog = getProgressReport(game, Date.now(), pOpts);
    const progBox = el('div', 'progress-box');
    const progHead = el('div', 'progress-head');
    const scopeText = pOpts?.sizeId ? ` · ${variantLabel(game, prog.currentVariant)}` : '';
    progHead.append(
      el('strong', '', `Nivel ${prog.level + 1} de ${prog.maxLevel + 1}`),
      el('span', 'progress-level-name', pOpts?.sizeId ? variantLabel(game, prog.currentVariant) : variantLabel(game, prog.currentVariant)),
    );
    void scopeText;
    const progTrack = el('div', 'progress-track');
    const progFill = el('div', 'progress-fill');
    const pct = prog.level >= prog.maxLevel ? 100 : Math.min(100, Math.round((prog.xp / prog.needed) * 100));
    progFill.style.width = `${pct}%`;
    progTrack.append(progFill);
    const progNoteText =
      prog.level >= prog.maxLevel
        ? `Has llegado al nivel más alto · ${prog.wins} completados.`
        : prog.readyWhenCooldownEnds
          ? `Progreso completo (${prog.wins} resueltos). Subirá mañana para ir a buen ritmo.`
          : `${Math.round(prog.xp * 10) / 10} / ${prog.needed} puntos hacia ${variantLabel(game, prog.nextVariant!)} · ${prog.wins} resueltos`;
    const progNote = el('p', 'progress-note', progNoteText);
    const autoLabel = el('label', 'progress-toggle');
    const autoInput = document.createElement('input');
    autoInput.type = 'checkbox';
    autoInput.checked = prog.autoMode;
    autoInput.addEventListener('change', () => {
      setAutoMode(game, autoInput.checked, pOpts);
    });
    autoLabel.append(autoInput, el('span', '', 'Adaptar dificultad automáticamente (máx. 1 nivel/día)'));
    progBox.append(progHead, progTrack, progNote, autoLabel);
    body.append(progBox);

    // One row of chips per choice: the variants themselves, or each of the game's axes.
    const axes = game.variantAxes ?? [{ label: 'Puzzle type', options: game.variants }];
    const picks = axisPicks(axes, variant);
    if (game.variants.length > 1 && !this.daily) {
      axes.forEach((axis, a) => {
        if (axis.options.length < 2) return;
        const chips = el('div', 'chips');
        chips.setAttribute('role', 'radiogroup');
        chips.setAttribute('aria-label', t(axis.label));
        for (const v of axis.options) {
          const chip = el('button', 'chip', t(v.label));
          chip.type = 'button';
          chip.setAttribute('role', 'radio');
          chip.setAttribute('aria-checked', String(v.id === picks[a]));
          chip.addEventListener('click', () => {
            picks[a] = v.id;
            variant = picks.join('');
            chips.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-checked', String(c === chip)));
          });
          chips.append(chip);
        }
        body.append(chips);
      });
    }

    const newBtn = el('button', 'primary wide', t('New puzzle'));
    newBtn.type = 'button';
    newBtn.addEventListener('click', () => {
      const s = this.session;
      if (s && !this.finished && game.hasProgress(s.puzzle, s.state) && !confirm(t('Abandon this puzzle and start a new one?')))
        return;
      this.sheet.close();
      void this.newPuzzle(variant);
    });
    if (!this.daily) body.append(newBtn);

    const restartBtn = el('button', 'wide', t('Restart this puzzle'));
    restartBtn.type = 'button';
    restartBtn.disabled = !session || !game.hasProgress(session.puzzle, session.state) || session.lost;
    restartBtn.addEventListener('click', () => {
      this.sheet.close();
      this.restart();
    });
    body.append(restartBtn);

    if (game.settings?.length) {
      const box = el('fieldset', 'settings');
      box.append(el('legend', '', t('Settings')));
      for (const s of game.settings) {
        const label = el('label', 'switch');
        const input = el('input');
        input.type = 'checkbox';
        input.checked = !!this.settings[s.id];
        input.addEventListener('change', () => {
          this.settings[s.id] = input.checked;
          save(settingsKey(game.id), this.settings);
          this.view?.render();
        });
        label.append(el('span', '', t(s.label)), input);
        box.append(label);
      }
      body.append(box);
    }

    const rulesBtn = el('button', 'wide', t('How to play'));
    rulesBtn.type = 'button';
    rulesBtn.addEventListener('click', () => {
      this.sheet.close();
      openGuide(game.id);
    });
    body.append(rulesBtn);

    const closeBtn = el('button', 'wide', t('Close'));
    closeBtn.type = 'submit';
    body.append(closeBtn);

    this.sheet.replaceChildren(body);
    this.sheet.showModal();
  }
}
