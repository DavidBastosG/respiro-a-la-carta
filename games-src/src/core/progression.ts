import { load, save } from './storage';
import type { GameModule } from './types';
import { variantLabel } from './util';

const STORAGE_KEY = 'progression:v1';
/** Gentle pacing: at most one automatic level jump per game every 24 hours. */
const LEVEL_UP_COOLDOWN_MS = 24 * 60 * 60 * 1000;
const MAX_RECENT = 8;

export interface GameOutcome {
  variant: string;
  elapsed: number;
  checks: number;
  restarts: number;
  steppedBack: boolean;
  won: boolean;
  daily: boolean;
  at: number;
}

export interface GameProgress {
  /** Index inside `ladderFor(game)`. */
  level: number;
  /** Progress points accumulated inside the current level. */
  xp: number;
  /** Total solved puzzles for this game (including daily). */
  wins: number;
  /** Wins recorded while on the current ladder level. */
  winsAtLevel: number;
  /** Consecutive clean wins (0 checks, 0 restarts, 0 step-backs). */
  cleanStreak: number;
  /** Consecutive struggles (lost, or 3+ checks/restarts). */
  struggleStreak: number;
  /** Whether automatic difficulty adaptation is enabled for this game. */
  autoMode: boolean;
  /** Timestamp of the most recent automatic level change. */
  lastLevelUpAt?: number;
  /** Recent results for pacing/relief decisions. */
  recent: GameOutcome[];
}

export interface ProgressReport {
  level: number;
  maxLevel: number;
  currentVariant: string;
  nextVariant: string | null;
  xp: number;
  needed: number;
  wins: number;
  winsAtLevel: number;
  autoMode: boolean;
  cooldownActive: boolean;
  readyWhenCooldownEnds: boolean;
}

export interface ProgressionUpdate {
  report: ProgressReport;
  leveledUp: boolean;
  leveledDown: boolean;
  xpDelta: number;
  summary: string;
}

type ProgressStore = Record<string, GameProgress>;

function readStore(): ProgressStore {
  return load<ProgressStore>(STORAGE_KEY) ?? {};
}

function writeStore(store: ProgressStore): void {
  save(STORAGE_KEY, store);
}

export interface ProgressOptions {
  /** Lock adaptive progression strictly inside one size option (e.g. '4', '6', '9' for Sudoku). */
  sizeId?: string;
}

function storeKeyFor(game: Pick<GameModule, 'id'>, opts?: ProgressOptions): string {
  return opts?.sizeId ? `${game.id}:size:${opts.sizeId}` : game.id;
}

/**
 * Builds an ordered easiest → hardest variant ladder for any game using its `variantAxes`
 * (size × difficulty). If `opts.sizeId` is set, only difficulties of that exact size are included.
 */
export function ladderFor(
  game: Pick<GameModule, 'variants' | 'variantAxes' | 'defaultVariant'>,
  opts?: ProgressOptions,
): string[] {
  const axes = game.variantAxes;
  if (!axes || axes.length < 2) {
    return game.variants.map((v) => v.id);
  }
  const [sizeAxis, diffAxis] = axes;
  if (opts?.sizeId && sizeAxis.options.some((o) => o.id === opts.sizeId)) {
    const fixed = diffAxis.options
      .map((d) => opts.sizeId! + d.id)
      .filter((id) => game.variants.some((v) => v.id === id));
    if (fixed.length) return fixed;
  }
  const items: { id: string; score: number; order: number }[] = [];
  let order = 0;
  for (let si = 0; si < sizeAxis.options.length; si++) {
    for (let di = 0; di < diffAxis.options.length; di++) {
      const id = sizeAxis.options[si].id + diffAxis.options[di].id;
      if (!game.variants.some((v) => v.id === id)) continue;
      // Gentle interleave: smallest Easy -> smallest Medium -> next-size Easy -> smallest Hard -> next-size Medium...
      items.push({ id, score: si * 1.15 + di * 0.85, order: order++ });
    }
  }
  items.sort((a, b) => a.score - b.score || a.order - b.order);
  return items.length ? items.map((i) => i.id) : [game.defaultVariant];
}

/** Required XP points before unlocking the next ladder step (intentionally gradual). */
export function xpNeededForLevel(level: number): number {
  if (level <= 1) return 4; // Early levels: at least 4 clean wins (or ~6–7 with help)
  if (level <= 4) return 6; // Mid levels: ~6–10 wins
  return 8; // Higher/Hard levels: ~8–12+ wins
}

function defaultProgress(): GameProgress {
  return {
    level: 0,
    xp: 0,
    wins: 0,
    winsAtLevel: 0,
    cleanStreak: 0,
    struggleStreak: 0,
    autoMode: true,
    recent: [],
  };
}

function getOrCreate(
  store: ProgressStore,
  game: Pick<GameModule, 'id' | 'variants' | 'variantAxes' | 'defaultVariant'>,
  opts?: ProgressOptions,
): GameProgress {
  const ladder = ladderFor(game, opts);
  const existing = store[storeKeyFor(game, opts)];
  const base = existing ? { ...defaultProgress(), ...existing, recent: [...(existing.recent ?? [])] } : defaultProgress();
  base.level = Math.max(0, Math.min(ladder.length - 1, base.level));
  return base;
}

export function getProgressReport(
  game: Pick<GameModule, 'id' | 'variants' | 'variantAxes' | 'defaultVariant'>,
  now = Date.now(),
  opts?: ProgressOptions,
): ProgressReport {
  const store = readStore();
  const p = getOrCreate(store, game, opts);
  const ladder = ladderFor(game, opts);
  const maxLevel = ladder.length - 1;
  const needed = xpNeededForLevel(p.level);
  const cooldownActive = p.lastLevelUpAt !== undefined && now - p.lastLevelUpAt < LEVEL_UP_COOLDOWN_MS;
  const readyWhenCooldownEnds = p.level < maxLevel && p.xp >= needed && cooldownActive;
  return {
    level: p.level,
    maxLevel,
    currentVariant: ladder[p.level],
    nextVariant: p.level < maxLevel ? ladder[p.level + 1] : null,
    xp: Number(p.xp.toFixed(2)),
    needed,
    wins: p.wins,
    winsAtLevel: p.winsAtLevel,
    autoMode: p.autoMode,
    cooldownActive,
    readyWhenCooldownEnds,
  };
}

/** Variant recommended by the player's adaptive level for this game. */
export function suggestedVariant(
  game: Pick<GameModule, 'id' | 'variants' | 'variantAxes' | 'defaultVariant'>,
  opts?: ProgressOptions,
): string {
  return getProgressReport(game, Date.now(), opts).currentVariant;
}

/** Enable or disable automatic difficulty adaptation for a specific game (or game size). */
export function setAutoMode(
  game: Pick<GameModule, 'id' | 'variants' | 'variantAxes' | 'defaultVariant'>,
  enabled: boolean,
  opts?: ProgressOptions,
): ProgressReport {
  const store = readStore();
  const p = getOrCreate(store, game, opts);
  p.autoMode = enabled;
  store[storeKeyFor(game, opts)] = p;
  writeStore(store);
  return getProgressReport(game, Date.now(), opts);
}

/**
 * Sync the player's saved level when they manually solve a harder puzzle or choose a different tier,
 * without jumping levels unexpectedly.
 */
function outcomePoints(outcome: GameOutcome, ladder: string[], currentLevel: number): number {
  const playedLevel = ladder.indexOf(outcome.variant);
  // Playing easier puzzles still helps build confidence slightly, but won't rocket you up.
  const difficultyFactor =
    playedLevel === -1
      ? 1
      : playedLevel < currentLevel
        ? 0.4
        : playedLevel > currentLevel
          ? 1.0
          : 1.0;

  if (outcome.daily) return 0.5;
  const clean = outcome.checks === 0 && outcome.restarts === 0 && !outcome.steppedBack;
  const heavyHelp = outcome.checks >= 2 || outcome.restarts >= 2 || outcome.steppedBack;
  const base = clean ? 1.0 : heavyHelp ? 0.35 : 0.6;
  return Number((base * difficultyFactor).toFixed(2));
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function formatRatio(xp: number, needed: number): string {
  const shown = Math.min(xp, needed);
  const str = Number.isInteger(shown) ? String(shown) : round1(shown).toFixed(1).replace('.', ',');
  return `${str}/${needed}`;
}

export function recordWin(
  game: Pick<GameModule, 'id' | 'variants' | 'variantAxes' | 'defaultVariant'>,
  input: { variant: string; elapsed: number; checks: number; restarts: number; steppedBack: boolean; daily: boolean },
  now = Date.now(),
  opts?: ProgressOptions,
): ProgressionUpdate {
  const store = readStore();
  const p = getOrCreate(store, game, opts);
  const ladder = ladderFor(game, opts);
  const outcome: GameOutcome = { ...input, won: true, at: now };
  const xpDelta = outcomePoints(outcome, ladder, p.level);

  p.wins += 1;
  p.winsAtLevel += 1;
  p.recent.push(outcome);
  if (p.recent.length > MAX_RECENT) p.recent.shift();

  const clean = input.checks === 0 && input.restarts === 0 && !input.steppedBack;
  const heavyStruggle = input.checks >= 3 || input.restarts >= 3;

  if (clean) {
    p.cleanStreak += 1;
    p.struggleStreak = 0;
  } else if (heavyStruggle) {
    p.cleanStreak = 0;
    p.struggleStreak += 1;
  } else {
    p.cleanStreak = 0;
    p.struggleStreak = 0;
  }

  let leveledUp = false;
  let leveledDown = false;
  const maxLevel = ladder.length - 1;
  const needed = xpNeededForLevel(p.level);
  const cooldownActive = p.lastLevelUpAt !== undefined && now - p.lastLevelUpAt < LEVEL_UP_COOLDOWN_MS;

  if (p.autoMode && !input.daily) {
    if (p.struggleStreak >= 2 && p.level > 0) {
      p.level -= 1;
      p.xp = 0;
      p.winsAtLevel = 0;
      p.struggleStreak = 0;
      p.lastLevelUpAt = now;
      leveledDown = true;
    } else {
      p.xp = Number(Math.min(needed, p.xp + xpDelta).toFixed(2));
      if (p.level < maxLevel && p.xp >= needed && !cooldownActive) {
        p.level += 1;
        p.xp = 0;
        p.winsAtLevel = 0;
        p.cleanStreak = 0;
        p.struggleStreak = 0;
        p.lastLevelUpAt = now;
        leveledUp = true;
      }
    }
  } else {
    p.xp = Number(Math.min(needed, p.xp + xpDelta).toFixed(2));
  }

  store[storeKeyFor(game, opts)] = p;
  writeStore(store);
  const report = getProgressReport(game, now, opts);

  let summary = '';
  if (leveledUp) {
    summary = `📈 ¡Subiste al nivel ${report.level + 1}/${report.maxLevel + 1}! Próximo reto: ${variantLabel(game, report.currentVariant)}.`;
  } else if (leveledDown) {
    summary = `Ajustamos un punto la dificultad a ${variantLabel(game, report.currentVariant)} para ir a mejor ritmo.`;
  } else if (!p.autoMode) {
    summary = `Dificultad manual activa (${variantLabel(game, input.variant)}).`;
  } else if (report.level >= report.maxLevel) {
    summary = `Nivel máximo alcanzado (${variantLabel(game, report.currentVariant)}).`;
  } else if (report.readyWhenCooldownEnds) {
    summary = `Progreso listo (${formatRatio(report.xp, report.needed)}). Subirá al nivel ${report.level + 2} mañana para ir sin prisas.`;
  } else {
    summary = `Progreso: ${formatRatio(report.xp, report.needed)} hacia ${variantLabel(game, report.nextVariant!)}.`;
  }

  return { report, leveledUp, leveledDown, xpDelta, summary };
}

export function recordLoss(
  game: Pick<GameModule, 'id' | 'variants' | 'variantAxes' | 'defaultVariant'>,
  input: { variant: string; elapsed: number; checks: number; restarts: number; daily: boolean },
  now = Date.now(),
  opts?: ProgressOptions,
): ProgressionUpdate {
  const store = readStore();
  const p = getOrCreate(store, game, opts);
  p.recent.push({ ...input, steppedBack: false, won: false, at: now });
  if (p.recent.length > MAX_RECENT) p.recent.shift();
  p.cleanStreak = 0;
  p.struggleStreak += 1;

  let leveledDown = false;
  if (p.autoMode && !input.daily && p.struggleStreak >= 2 && p.level > 0) {
    p.level -= 1;
    p.xp = 0;
    p.winsAtLevel = 0;
    p.struggleStreak = 0;
    p.lastLevelUpAt = now;
    leveledDown = true;
  }

  store[storeKeyFor(game, opts)] = p;
  writeStore(store);
  const report = getProgressReport(game, now, opts);
  const summary = leveledDown
    ? `Te bajamos un punto a ${variantLabel(game, report.currentVariant)} para que sea más ameno.`
    : '';
  return { report, leveledUp: false, leveledDown, xpDelta: 0, summary };
}
