import { ex, type RawGuide } from '../../core/guideKit';

/** The rules sheet for this game, in English and Spanish. */
export const guide: RawGuide = {
  aim: { en: 'Open every square without a mine.', es: 'Abre todas las casillas sin mina.' },
  goal: {
    en: 'Open every square that has no mine, using the numbers as clues.',
    es: 'Abre todas las casillas sin mina, usando los números como pistas.',
  },
  rules: {
    en: [
      'A number tells how many of the squares around it (up to 8, diagonals included) hide a mine. An open square with no number has none.',
      'The first square you open is always safe and opens an area. From there, every board can be solved by logic alone: you never have to guess.',
      'Opening a mine ends the game. You can take back that last tap and go on, or retry the same board from the area your first tap opened. Either way, the time doesn’t count as a best time.',
      'You win when all the safe squares are open. Flags are optional.',
    ],
    es: [
      'Un número indica cuántas de las casillas que lo rodean (hasta 8, diagonales incluidas) esconden una mina. Una casilla abierta sin número no tiene ninguna.',
      'La primera casilla que abres siempre es segura y abre una zona. A partir de ahí, todo tablero se resuelve solo con lógica: nunca hay que adivinar.',
      'Abrir una mina termina la partida. Puedes deshacer ese último toque y seguir, o reintentar el mismo tablero desde la zona que abrió tu primer toque. Si haces cualquiera de las dos cosas, el tiempo no cuenta como récord.',
      'Ganas cuando todas las casillas seguras están abiertas. Las banderas son opcionales.',
    ],
  },
  controls: {
    en: [
      'Pick Open or Flag at the bottom, then tap a square. A long-press uses the other tool, and so does the right mouse button, so you rarely need to switch. A flagged square doesn’t open when tapped; take the flag off the same way you put it on.',
      'When a number has as many flags around it as it says, tap it to open its other neighbours at once. Careful: if a flag is wrong, you may open a mine.',
      'The counter under the board shows how many mines are not flagged yet.',
    ],
    es: [
      'Elige Abrir o Bandera abajo y toca una casilla. Una pulsación larga usa la otra herramienta, igual que el botón derecho del ratón, así que casi nunca hace falta cambiar. Una casilla con bandera no se abre al tocarla; quita la bandera igual que la pusiste.',
      'Cuando un número ya tiene a su alrededor tantas banderas como indica, tócalo para abrir de golpe las demás vecinas. Ojo: si alguna bandera está mal puesta, puedes abrir una mina.',
      'El contador bajo el tablero muestra cuántas minas quedan por marcar.',
    ],
  },
  examples: [
    ex(
      ['. . .', '. 1 1', '. 1 ~🚩'],
      'The 1 in the middle touches a single unopened square, so that square is its mine and gets the flag.',
      'El 1 del centro toca una sola casilla sin abrir, así que esa casilla es su mina y lleva bandera.',
    ),
    ex(
      ['~🚩 *', '1 1'],
      'Both 1s already have their mine flagged, so the highlighted square is safe to open. Tapping either 1 opens it for you.',
      'Los dos 1 ya tienen su mina marcada, así que la casilla resaltada es segura. Si tocas cualquiera de los 1, se abre sola.',
    ),
  ],
  tips: {
    en: [
      'If a number has as many unopened neighbours as mines left to find, they are all mines.',
      'If a number’s mines are all flagged, every other neighbour is safe.',
      'Compare two numbers side by side: the difference between them tells you about the squares that only one of them touches.',
      'Easy boards have few mines and need only the first two tips. Medium ones often call for the third too, above all on 9×12, and now and then for weighing several numbers together or counting the mines left. Hard ones pack in more mines and always have a spot like that.',
    ],
    es: [
      'Si un número tiene tantas vecinas sin abrir como minas le faltan, todas son minas.',
      'Si todas las minas de un número están marcadas, las demás vecinas son seguras.',
      'Compara dos números contiguos: la diferencia entre ellos te informa sobre las casillas que solo toca uno de los dos.',
      'Los tableros fáciles tienen pocas minas y solo necesitan los dos primeros consejos. Los medios suelen pedir también el tercero, sobre todo en 9×12, y alguna vez combinar varios números o contar las minas que quedan. Los difíciles llevan más minas y siempre tienen algún punto así.',
    ],
  },
  // No Undo or Check buttons here, so the usual line about them is left out.
  common: null,
};
