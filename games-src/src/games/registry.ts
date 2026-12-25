import type { GameModule } from '../core/types';
import { trail } from './trail';
import { queens } from './queens';
import { balance } from './balance';
import { sudoku } from './sudoku';
import { numberlink } from './numberlink';
import { shikaku } from './shikaku';
import { jigsaw } from './jigsaw';
import { futoshiki } from './futoshiki';
import { suguru } from './suguru';
import { skyscrapers } from './skyscrapers';
import { hitori } from './hitori';
import { fillomino } from './fillomino';
import { dominosa } from './dominosa';
import { binairo } from './binairo';
import { nonogram } from './nonogram';
import { slitherlink } from './slitherlink';
import { masyu } from './masyu';
import { bridges } from './bridges';
import { tents } from './tents';
import { lightup } from './lightup';
import { minesweeper } from './minesweeper';
import { battleships } from './battleships';
import { nurikabe } from './nurikabe';
import { norinori } from './norinori';
import { thermometers } from './thermometers';
import { mosaic } from './mosaic';
import { kuromasu } from './kuromasu';

export interface GameGroup {
  id: string;
  title: string;
  subtitle: string;
  emoji: string;
  ids: string[];
}

/** Curated menu categories (no word games, no memory games, no arithmetic sums). */
export const GAME_GROUPS: GameGroup[] = [
  {
    id: 'linkedin',
    title: 'Estilo LinkedIn y Unir puntos',
    subtitle: 'Partidas rápidas tipo Zip, Queens, Tango, Sudoku, Patches y Flow',
    emoji: '⭐',
    ids: ['trail', 'queens', 'balance', 'sudoku', 'numberlink', 'shikaku'],
  },
  {
    id: 'sudoku-style',
    title: 'Tipo Sudoku y colocación',
    subtitle: 'Lógica numérica pura sin cuentas ni sumas',
    emoji: '🔢',
    ids: ['jigsaw', 'futoshiki', 'suguru', 'skyscrapers', 'hitori', 'fillomino', 'dominosa'],
  },
  {
    id: 'logic',
    title: 'Lógica visual y caminos',
    subtitle: 'Deducción pura, bucles, islas y sombreado sin adivinar',
    emoji: '🧩',
    ids: [
      'binairo',
      'nonogram',
      'slitherlink',
      'masyu',
      'bridges',
      'tents',
      'lightup',
      'minesweeper',
      'battleships',
      'nurikabe',
      'norinori',
      'thermometers',
      'mosaic',
      'kuromasu',
    ],
  },
];

/** Curated games in menu order (27 games total). */
export const GAMES: GameModule[] = [
  trail,
  queens,
  balance,
  sudoku,
  numberlink,
  shikaku,
  jigsaw,
  futoshiki,
  suguru,
  skyscrapers,
  hitori,
  fillomino,
  dominosa,
  binairo,
  nonogram,
  slitherlink,
  masyu,
  bridges,
  tents,
  lightup,
  minesweeper,
  battleships,
  nurikabe,
  norinori,
  thermometers,
  mosaic,
  kuromasu,
];

/** Friendly Spanish subtitles highlighting LinkedIn equivalents & dot-connecting games. */
export const GAME_BADGES: Record<string, string> = {
  trail: 'Estilo Zip',
  queens: 'Estilo Queens',
  balance: 'Estilo Tango',
  sudoku: '4×4 · 6×6 · 9×9',
  numberlink: 'Unir puntos',
  shikaku: 'Estilo Patches',
};
