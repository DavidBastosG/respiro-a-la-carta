import { ex, type RawGuide } from '../../core/guideKit';

/** The rules sheet for this game, in English and Spanish. */
export const guide: RawGuide = {
  aim: { en: 'As many 0s as 1s in every line, never three together, no two lines alike.', es: 'Tantos 0 como 1 por línea, nunca tres seguidos ni dos líneas iguales.' },
  goal: {
    en: 'Fill the grid with 0s and 1s following three simple rules.',
    es: 'Llena la cuadrícula con 0 y 1 siguiendo tres reglas sencillas.',
  },
  rules: {
    en: [
      'Never three equal digits in a row, across or down. Two side by side is fine.',
      'Every row and every column has as many 0s as 1s.',
      'No two rows are identical, and no two columns are identical.',
      'Tiles drawn as squares on a grey background are given and can’t be changed.',
    ],
    es: [
      'Nunca tres dígitos iguales seguidos, ni en horizontal ni en vertical. Dos juntos sí se puede.',
      'Cada fila y cada columna tiene tantos 0 como 1.',
      'No hay dos filas idénticas ni dos columnas idénticas.',
      'Las fichas cuadradas sobre fondo gris vienen dadas y no se pueden cambiar.',
    ],
  },
  controls: {
    en: ['Tap a cell to cycle: empty → 0 → 1 → empty.', 'Drag to fill several squares: from an empty one it puts what a tap would, and from a marked one it copies its mark. A drag only fills empty squares, so what you have already put stays.', 'A dashed red outline marks a broken rule: three in a row, too many of one digit in a line, or two identical lines.'],
    es: ['Toca una casilla para alternar: vacía → 0 → 1 → vacía.', 'Arrastra para rellenar varias casillas: desde una vacía pone lo mismo que un toque, y desde una marcada copia su marca. Al arrastrar solo cambian las casillas vacías, así que no se borra lo que ya has puesto.', 'Un contorno rojo discontinuo señala una regla rota: tres seguidos, demasiados dígitos iguales en una línea o dos líneas idénticas.'],
  },
  examples: [
    ex(['0 0 *1 . . .'], 'Two 0s side by side: the next cell can’t be another 0, so it must be 1.', 'Dos 0 juntos: la siguiente casilla no puede ser otro 0, así que debe ser 1.'),
    ex(['1 *0 1 . . .'], 'A gap between two equal digits must hold the other digit, otherwise there would be three in a row.', 'Un hueco entre dos dígitos iguales debe llevar el otro dígito; si no, habría tres seguidos.'),
    ex(['1 0 1 1 *0 *0'], 'A row of 6 holds three 1s and three 0s. Once the three 1s are placed, every remaining cell is a 0 (and vice versa).', 'Una fila de 6 tiene tres 1 y tres 0. Cuando ya están los tres 1, todas las casillas restantes son 0 (y viceversa).'),
    ex(
      ['0 0 1 . . *1'],
      'One 0 and two 1s are missing. With the 0 at the end there would be three 1s in a row, so the last cell is a 1.',
      'Faltan un 0 y dos 1. Si el 0 fuera al final, quedarían tres 1 seguidos, así que la última casilla es 1.',
    ),
    ex(
      ['0 1 1 0 0 1', '0 1 1 0 *1 *0'],
      'The bottom row still needs one 0 and one 1. Ending in “0 1” would copy the row above, so it has to end in “1 0”.',
      'A la fila de abajo le faltan un 0 y un 1. Si terminara en «0 1» copiaría la fila de arriba, así que debe terminar en «1 0».',
    ),
  ],
  tips: {
    en: [
      'Scan for pairs and for “0 _ 0” gaps first.',
      'Count the 0s and 1s in each line: once half the line is one digit, all the other cells take the other digit.',
      'Keep the “no identical lines” rule for the end, on lines that are nearly complete.',
      'Easy puzzles need only the first two tips. On Medium and Hard they run dry: then find a line with few digits missing and go through the ways to complete it, ruling out any that leave three in a row or copy another line.',
    ],
    es: [
      'Busca primero parejas y huecos del tipo «0 _ 0».',
      'Cuenta los 0 y 1 de cada línea: cuando media línea ya es de un dígito, las demás casillas llevan el otro.',
      'Deja la regla de «sin líneas idénticas» para el final, con líneas casi completas.',
      'En los puzzles fáciles bastan los dos primeros consejos. En los medios y difíciles se agotan: busca entonces una línea a la que le falten pocos dígitos y prueba mentalmente las formas de completarla; descarta las que dejen tres seguidos o copien otra línea.',
    ],
  },
};
