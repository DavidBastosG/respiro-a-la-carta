type Generator = (variant: string, seed: number, extra?: any) => unknown;

/** Every game's `generate`, found by its folder. */
const FILES = import.meta.glob<Generator>('./*/logic.ts', { eager: true, import: 'generate' });

/** Puzzle generators by game id. Imported by the generation worker, so keep this free of DOM code. */
export const GENERATORS: Record<string, Generator> = Object.fromEntries(
  Object.entries(FILES).map(([path, generate]) => [path.split('/').at(-2)!, generate]),
);
