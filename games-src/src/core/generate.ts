import type { GenerateRequest, GenerateResponse } from './worker';

/** The worker itself broke (it failed to load, say), as opposed to a generator throwing inside it. */
class WorkerFailed extends Error {}

/** Longest a puzzle may take to make, many times what the slowest one needs on a slow phone. */
const TIME_LIMIT = 30_000;

let worker: Worker | null | undefined;
let nextId = 1;
const pending = new Map<number, { resolve: (p: unknown) => void; reject: (e: Error) => void }>();

function rejectAll(error: Error) {
  const jobs = [...pending.values()];
  pending.clear();
  jobs.forEach((job) => job.reject(error));
}

function getWorker(): Worker | null {
  if (worker !== undefined) return worker;
  try {
    const made = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    made.onmessage = (e: MessageEvent<GenerateResponse>) => {
      const job = pending.get(e.data.id);
      if (!job) return;
      pending.delete(e.data.id);
      if ('error' in e.data) job.reject(new Error(e.data.error));
      else job.resolve(e.data.puzzle);
    };
    made.onerror = () => {
      // The worker failed to load: fall back to the main thread for everything.
      if (worker === made) worker = null;
      rejectAll(new WorkerFailed('worker failed'));
    };
    worker = made;
  } catch {
    worker = null;
  }
  return worker;
}

async function generateHere(game: string, variant: string, seed: number, extra?: unknown): Promise<unknown> {
  const { GENERATORS } = await import('../games/generators');
  // Let the loading indicator paint before blocking the main thread.
  await new Promise((r) => setTimeout(r, 30));
  return GENERATORS[game](variant, seed, extra);
}

/** Generates a puzzle off the main thread (falls back to the main thread if workers fail). */
export async function generatePuzzle<P>(game: string, variant: string, seed: number, extra?: unknown): Promise<P> {
  const w = getWorker();
  if (!w) return (await generateHere(game, variant, seed, extra)) as P;
  const id = nextId++;
  const request: GenerateRequest = { id, game, variant, seed, extra };
  try {
    return (await new Promise<unknown>((resolve, reject) => {
      // A generator that never finds its puzzle would otherwise leave "Creating puzzle…" up for good.
      const timer = setTimeout(() => pending.has(id) && cancelGeneration(), TIME_LIMIT);
      const settle = <T>(done: (value: T) => void) => (value: T) => {
        clearTimeout(timer);
        done(value);
      };
      pending.set(id, { resolve: settle(resolve), reject: settle(reject) });
      w.postMessage(request);
    })) as P;
  } catch (err) {
    // A generator that threw, or a cancelled job, would do the same here: only a broken worker is worth a retry.
    if (!(err instanceof WorkerFailed)) throw err;
    return (await generateHere(game, variant, seed, extra)) as P;
  }
}

/** A puzzle made ahead of time, so the player's next one is there when they ask. One is kept at a time. */
let spare: { key: string; puzzle: Promise<unknown> } | null = null;

/**
 * Starts making a puzzle of this kind in the background, unless one is ready or on its way. Does nothing while
 * the worker is busy with a puzzle someone is waiting for, or when there is no worker: making one on the main
 * thread would freeze the game being played.
 */
export function preparePuzzle(game: string, variant: string, seed: number) {
  const key = `${game}:${variant}`;
  if (spare?.key === key || pending.size > 0 || !getWorker()) return;
  const mine = { key, puzzle: generatePuzzle<unknown>(game, variant, seed) };
  spare = mine;
  // One that fails or is cancelled is forgotten, and asked for the usual way when it is wanted.
  mine.puzzle.catch(() => {
    if (spare === mine) spare = null;
  });
}

/** Hands over the puzzle prepared for this kind of game, if there is one; it may still be on its way. */
export function takePrepared<P>(game: string, variant: string): Promise<P> | null {
  if (spare?.key !== `${game}:${variant}`) return null;
  const { puzzle } = spare;
  spare = null;
  return puzzle as Promise<P>;
}

/**
 * Drops the puzzles still being generated, a prepared one included: their promises reject. A worker runs one generation at a time and
 * can't be interrupted, so the only way to stop a slow one that is no longer wanted, and not make the next puzzle
 * wait behind it, is to end the worker; the next request starts a new one.
 */
export function cancelGeneration() {
  if (pending.size === 0) return;
  worker?.terminate();
  if (worker) worker = undefined;
  rejectAll(new Error('cancelled'));
}
