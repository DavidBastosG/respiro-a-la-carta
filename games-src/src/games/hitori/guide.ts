import { ex, type RawGuide } from '../../core/guideKit';

/** The rules sheet for this game, in English and Spanish. */
export const guide: RawGuide = {
  aim: { en: 'Shade squares until no number repeats in a row or column.', es: 'Sombrea hasta que nada se repita en filas ni columnas.' },
  goal: {
    en: 'Shade some squares so that no number repeats in any row or column among the unshaded ones.',
    es: 'Sombrea algunas casillas para que ningún número se repita en ninguna fila o columna entre las que quedan sin sombrear.',
  },
  rules: {
    en: [
      'Among the unshaded squares, a number may appear only once per row and once per column.',
      'Shaded squares can’t touch each other side by side (diagonally is fine).',
      'All unshaded squares must stay connected side by side in a single area (diagonals don’t count).',
    ],
    es: [
      'Entre las casillas sin sombrear, un número solo puede aparecer una vez por fila y una vez por columna.',
      'Las casillas sombreadas no pueden tocarse por los lados (en diagonal sí).',
      'Todas las casillas sin sombrear deben seguir conectadas por los lados en una única zona (en diagonal no cuenta).',
    ],
  },
  controls: {
    en: [
      'Tap to cycle: plain → shaded → circled → plain. A circle is your own reminder that a square stays unshaded.',
      'Drag to circle several squares. Only empty squares change, so what you have already shaded stays.',
      'Shaded squares that touch turn red, and so do equal numbers circled in the same row or column. If shaded squares cut a group off, that group is tinted red.',
    ],
    es: [
      'Toca para alternar: normal → sombreada → rodeada → normal. El círculo es tu propio recordatorio de que una casilla no se sombrea.',
      'Arrastra para rodear varias casillas. Solo cambian las vacías, así que no se borra lo que ya has sombreado.',
      'Las casillas sombreadas que se tocan se ponen rojas, igual que los números iguales rodeados en la misma fila o columna. Si las sombreadas aíslan un grupo de casillas, ese grupo se tiñe de rojo.',
    ],
  },
  examples: [
    ex(['1 #2 2 3'], 'Two 2s in the same row: one of them has to be shaded. Which one depends on the rest of the grid.', 'Dos 2 en la misma fila: hay que sombrear uno. Cuál de ellos depende del resto de la cuadrícula.'),
    ex({ grid: ['1 #!2 #!2 3'], mark: 'bad' }, 'Not allowed: two shaded squares side by side.', 'No permitido: dos casillas sombreadas juntas.'),
    ex(
      { grid: ['!1 #1 3', '#1 3 2', '3 2 1'], mark: 'bad' },
      'Not allowed: the corner 1 is cut off from the other unshaded squares. Shading the corner instead fixes both pairs of 1s at once.',
      'No permitido: el 1 de la esquina queda aislado de las demás casillas sin sombrear. Sombrear la esquina en su lugar arregla las dos parejas de 1 a la vez.',
    ),
  ],
  tips: {
    en: [
      'A square between two equal numbers (like the 3 in 2 3 2) can never be shaded: circle it.',
      'Three equal numbers in a row: shade the two outer ones and keep the middle one.',
      'Two equal numbers side by side: one of them stays unshaded, so shade any other equal number in that row or column.',
      'When you shade a square, circle its four neighbours. When you circle a number, shade every equal number in its row and column.',
      'A number that appears only once in its row and column never needs shading.',
      'Easy puzzles fall to the tips above. In Medium and Hard ones, also look for a square that would cut the unshaded area in two if you shaded it, and circle it.',
    ],
    es: [
      'Una casilla entre dos números iguales (como el 3 en 2 3 2) nunca puede sombrearse: rodéala.',
      'Tres números iguales seguidos: sombrea los dos de los extremos y deja el del medio.',
      'Dos números iguales juntos: uno de los dos se queda sin sombrear, así que sombrea cualquier otro igual de esa fila o columna.',
      'Cuando sombrees una casilla, rodea sus cuatro vecinas. Cuando rodees un número, sombrea todos los números iguales de su fila y columna.',
      'Un número que aparece una sola vez en su fila y columna nunca necesita sombrearse.',
      'Los puzzles fáciles salen con los consejos anteriores. En los medios y difíciles, busca además una casilla que, sombreada, partiría en dos la zona sin sombrear, y rodéala.',
    ],
  },
};
