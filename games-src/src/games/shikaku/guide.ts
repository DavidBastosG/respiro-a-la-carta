import { ex, type RawGuide } from '../../core/guideKit';

/** The rules sheet for this game, in English and Spanish. */
export const guide: RawGuide = {
  aim: { en: 'Cut it into rectangles, each as big as its one number.', es: 'Divide en rectángulos, cada uno del tamaño de su número.' },
  goal: {
    en: 'Cut the grid into rectangles so that each one holds exactly one number, and that number is how many squares it covers.',
    es: 'Divide la cuadrícula en rectángulos de modo que cada uno contenga exactamente un número, y ese número sea la cantidad de casillas que ocupa.',
  },
  rules: {
    en: [
      'Every square belongs to exactly one rectangle. Rectangles never overlap, and a square shape counts as a rectangle too.',
      'Each rectangle contains exactly one number.',
      'The number is the area of its rectangle: a 6 can be 1×6, 2×3, 3×2 or 6×1, and a 1 is a single square.',
    ],
    es: [
      'Cada casilla pertenece exactamente a un rectángulo. Los rectángulos nunca se solapan, y un cuadrado también cuenta como rectángulo.',
      'Cada rectángulo contiene exactamente un número.',
      'El número es el área de su rectángulo: un 6 puede ser 1×6, 2×3, 3×2 o 6×1, y un 1 es una sola casilla.',
    ],
  },
  controls: {
    en: [
      'Drag from one corner of a rectangle to the opposite corner to draw it. While you drag, a badge shows how many squares it covers; it turns green when the rectangle fits its number.',
      'Tap a rectangle to remove it. Tap a free square to make a rectangle of one. Drawing over other rectangles replaces them.',
      'A rectangle takes a color when it holds one number equal to its area, and turns red when it doesn’t. Color doesn’t mean it belongs there: it can fit its number and still get in the way of others.',
    ],
    es: [
      'Arrastra desde una esquina del rectángulo hasta la opuesta para dibujarlo. Mientras arrastras, una etiqueta indica cuántas casillas ocupa; se pone verde cuando el rectángulo encaja con su número.',
      'Toca un rectángulo para quitarlo. Toca una casilla libre para hacer un rectángulo de una. Dibujar encima de otros rectángulos los sustituye.',
      'Un rectángulo toma color cuando contiene un solo número igual a su área, y se pone rojo cuando no. El color no garantiza que vaya ahí: puede encajar con su número y aun así estorbar a otros.',
    ],
  },
  examples: [
    ex(
      { grid: ['4 . 2', '. . .', '. 3 .'], regions: ['a a b', 'a a b', 'c c c'], mark: 'ok' },
      'A solved 3×3. The 4 has a 2×2 rectangle, the 2 a strip of two and the 3 a strip of three. Every square is used once.',
      'Un 3×3 resuelto. El 4 tiene un rectángulo de 2×2, el 2 una tira de dos y el 3 una tira de tres. Cada casilla se usa una vez.',
    ),
    ex(
      { grid: ['!3 !. !. !.'], regions: ['a a a a'], regionStyle: 'outline', mark: 'bad' },
      'Not allowed: this rectangle covers four squares, but its number is 3.',
      'No permitido: este rectángulo ocupa cuatro casillas, pero su número es 3.',
    ),
    ex(
      { grid: ['!2 !2', '!. !.'], regions: ['a a', 'a a'], regionStyle: 'outline', mark: 'bad' },
      'Not allowed: a rectangle with two numbers in it.',
      'No permitido: un rectángulo con dos números dentro.',
    ),
  ],
  tips: {
    en: [
      'Start with the numbers that fit only one way, boxed in by their neighbours or by the edge. Big numbers, and 5s and 7s, which can only be a straight strip, often have few options.',
      'Look for squares that only one number can reach. They belong to that number’s rectangle, and that often settles its shape.',
      'Look at every shape a number can still have. If they all include the same square, that square is already taken: no other rectangle can use it.',
      'Easy puzzles need only the first two tips, and Medium ones the third as well. Hard ones get stuck even then: try a shape for a number and, if it leaves a square that no rectangle can reach or another number with no room, rule that shape out.',
    ],
    es: [
      'Empieza por los números que solo caben de una forma, encajonados entre sus vecinos o el borde. Los grandes, y los 5 y los 7, que solo pueden ser una tira recta, suelen tener pocas opciones.',
      'Busca casillas a las que solo puede llegar un número. Pertenecen al rectángulo de ese número, y eso a menudo decide su forma.',
      'Mira todas las formas que aún caben para un número. Si todas pasan por una misma casilla, esa casilla ya es suya: ningún otro rectángulo puede usarla.',
      'Los fáciles solo piden los dos primeros consejos, y los medios también el tercero. Los difíciles se atascan incluso así: prueba una forma para un número y, si deja una casilla a la que nadie llega o a otro número sin sitio, descártala.',
    ],
  },
};
