import { ex, type RawGuide } from '../../core/guideKit';

/** The rules sheet for this game, in English and Spanish. */
export const guide: RawGuide = {
  aim: { en: 'Fill in heights, no repeats in a line. Each clue says how many buildings you see from it.', es: 'Pon alturas sin repetir por línea. Cada pista dice cuántos edificios se ven desde ahí.' },
  goal: {
    en: 'Put a building in every square, shown by its height, so that from each edge you see as many buildings as its clue says.',
    es: 'Pon en cada casilla un edificio, indicado por su altura, de modo que desde cada borde se vean tantos edificios como dice su pista.',
  },
  rules: {
    en: [
      'Each row and each column holds every height once, from 1 up to the size of the grid (N): 1 to 4 on a 4×4, 1 to 5 on a 5×5.',
      'A number outside the grid tells how many buildings you can see when you look along that row or column from that side.',
      'A taller building hides every shorter one behind it.',
      'An edge with no number tells you nothing about that view.',
    ],
    es: [
      'Cada fila y cada columna contiene una vez cada altura, desde 1 hasta el tamaño del tablero (N): de 1 a 4 en un 4×4, de 1 a 5 en un 5×5.',
      'Un número fuera de la cuadrícula indica cuántos edificios se ven al mirar a lo largo de esa fila o columna desde ese lado.',
      'Un edificio más alto oculta a todos los más bajos que tiene detrás.',
      'Un borde sin número no dice nada sobre esa vista.',
    ],
  },
  controls: {
    en: [
      'Tap a square, then a number on the pad. Tap the same number again (or ⌫) to clear it.',
      'Turn on Notes (✎) to jot down a square’s possible heights in small.',
      'Once a row or column is completely filled, its clues turn grey if they are right and red if they are wrong.',
    ],
    es: [
      'Toca una casilla y luego un número del teclado. Toca el mismo número otra vez (o ⌫) para borrarlo.',
      'Activa Notas (✎) para apuntar en pequeño las alturas posibles de una casilla.',
      'Cuando una fila o columna está completa, sus pistas se ponen grises si son correctas y rojas si no lo son.',
    ],
  },
  examples: [
    ex(
      ['^4 1 2 3 4 ^1'],
      'From the left every building is taller than the one before, so all 4 are visible. From the right the 4 comes first and hides the other three, so only 1 is visible.',
      'Desde la izquierda cada edificio es más alto que el anterior, así que se ven los 4. Desde la derecha el 4 va primero y oculta a los otros tres, así que solo se ve 1.',
    ),
    ex(
      ['^2 3 1 4 2 ^2'],
      'From the left you see the 3 and the 4; the 1 hides behind the 3 and the 2 behind the 4. From the right you see the 2 and the 4.',
      'Desde la izquierda ves el 3 y el 4; el 1 se esconde tras el 3 y el 2 tras el 4. Desde la derecha ves el 2 y el 4.',
    ),
  ],
  tips: {
    en: [
      'A clue of 1 means the tallest building (N) is right next to the clue.',
      'A clue of N means the heights rise 1, 2, … N from that side.',
      'The tallest building is always visible, and it hides everything behind it. With a clue of 3, it can’t be in the first two squares.',
      'The next tallest need room in front too: on a 5×5 with a clue of 4, the 5 can’t be in the first three squares, nor the 4 in the first two.',
      'With a clue of 2, the first building can’t be the tallest, otherwise you would see only one.',
      'Easy puzzles keep most of their clues, and on 4×4 and 5×5 reading them one by one is enough. Medium and Hard ones give fewer: come back to a clue every time its row or column changes and ask which arrangements still fit.',
    ],
    es: [
      'Una pista de 1 significa que el edificio más alto (N) está justo junto a la pista.',
      'Una pista de N significa que las alturas suben 1, 2, … N desde ese lado.',
      'El edificio más alto siempre se ve, y oculta todo lo que tiene detrás. Con una pista de 3, no puede estar en las dos primeras casillas.',
      'Los siguientes en altura también necesitan sitio delante: en un 5×5 con una pista de 4, el 5 no puede estar en las tres primeras casillas ni el 4 en las dos primeras.',
      'Con una pista de 2, el primer edificio no puede ser el más alto; si lo fuera solo verías uno.',
      'Los puzzles fáciles conservan casi todas sus pistas, y en 4×4 y 5×5 basta con leerlas una a una. Los medios y difíciles dan menos: vuelve a cada pista cada vez que cambie su fila o columna y pregúntate qué disposiciones siguen siendo posibles.',
    ],
  },
};
