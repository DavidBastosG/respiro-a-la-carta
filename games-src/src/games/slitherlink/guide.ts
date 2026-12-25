import { ex, type RawGuide } from '../../core/guideKit';

/** The rules sheet for this game, in English and Spanish. */
export const guide: RawGuide = {
  aim: { en: 'One closed loop. Each number counts the sides it uses.', es: 'Un solo bucle cerrado. Cada número cuenta sus lados con línea.' },
  goal: {
    en: 'Draw a single closed loop along the grid lines that satisfies every number.',
    es: 'Dibuja un único bucle cerrado sobre las líneas de la cuadrícula que cumpla todos los números.',
  },
  rules: {
    en: [
      'The loop runs along the sides of the squares, from dot to neighbouring dot.',
      'Each number (0 to 3) tells how many of the four sides of its square belong to the loop.',
      'The loop never crosses itself or branches, and there is only one loop.',
      'Squares with no number can have any number of sides in the loop.',
    ],
    es: [
      'El bucle recorre los lados de las casillas, de un punto al punto vecino.',
      'Cada número (de 0 a 3) indica cuántos de los cuatro lados de su casilla pertenecen al bucle.',
      'El bucle nunca se cruza ni se ramifica, y solo hay un bucle.',
      'Las casillas sin número pueden tener cualquier cantidad de lados en el bucle.',
    ],
  },
  controls: {
    en: [
      'Tap the gap between two dots to cycle: line → ✕ → empty. A ✕ is your own mark for a side you know is not in the loop.',
      'Drag from dot to dot to draw several lines; a drag that starts on a line erases. Go back the way you came to take the last line away.',
      'A number turns grey once it has the right number of lines, and red if it has too many or can no longer get enough. A dot with more than two lines turns red.',
    ],
    es: [
      'Toca el hueco entre dos puntos para alternar: línea → ✕ → vacío. La ✕ es tu propia marca para un lado que sabes que no está en el bucle.',
      'Arrastra de punto a punto para dibujar varias líneas; si empiezas sobre una línea, borra. Vuelve por donde has venido para quitar la última línea.',
      'Un número se pone gris cuando tiene la cantidad correcta de líneas, y rojo si tiene demasiadas o ya no puede conseguir suficientes. Un punto con más de dos líneas se pone rojo.',
    ],
  },
  examples: [
    ex(
      { grid: ['3 2', '2 3'], board: 'dots', lines: [['edge', '0,0 2,0 2,2 1,2 1,1 0,1 0,0']], mark: 'ok' },
      'A solved 2×2. Count the sides of each square that the loop uses: three for each 3, two for each 2.',
      'Un 2×2 resuelto. Cuenta los lados de cada casilla que usa el bucle: tres para cada 3, dos para cada 2.',
    ),
    ex(
      { grid: ['3 . 3', '. . .'], board: 'dots', lines: [['edge', '0,0 1,0 1,2 0,2 0,0'], ['edge', '2,0 3,0 3,2 2,2 2,0']], mark: 'bad' },
      'Not allowed: every number is satisfied, but there are two loops. There must be only one.',
      'No permitido: cada número se cumple, pero hay dos bucles. Tiene que ser uno solo.',
    ),
    ex(
      { grid: ['3 0'], board: 'dots', lines: [['edge', '1,0 0,0 0,1 1,1'], ['cross', '1,0.5 1.5,0 2,0.5 1.5,1']] },
      'None of the sides of a 0 are in the loop, so they all get a ✕. That includes the side it shares with the 3, which must therefore use its other three sides.',
      'Ningún lado de un 0 está en el bucle, así que todos llevan ✕. Eso incluye el lado que comparte con el 3, que por tanto debe usar sus otros tres lados.',
    ),
  ],
  tips: {
    en: [
      'Every dot has either two lines or none. When a dot has two, put ✕ on its other sides.',
      'A line that reaches a dot with only one open side left must continue through it. A dot with no line and a single open side gets a ✕ there.',
      'Don’t close the loop too soon: if a line would join the two ends of a path while some numbers are still unmet or other lines are left out, that side gets a ✕.',
      'Two 3s side by side: the side between them and the two outer sides parallel to it are always lines.',
      'In a corner of the grid, a 3 uses both outer sides and a 1 uses neither.',
      'Two 3s touching diagonally: each uses the two sides farthest from the other.',
      'If a line reaches a corner of a 3 from outside, the two sides of the 3 that don’t touch that corner are lines.',
      'If you are stuck, imagine a line on one side and follow what it forces: if something breaks, that side gets a ✕. If leaving it without a line breaks something, draw the line.',
      'Easy puzzles need only counting and the first three tips. Medium and Hard ones call for the rest too, and sometimes for looking at several numbers at once. Hard ones have no 0s to start from and fewer numbers.',
    ],
    es: [
      'Cada punto tiene dos líneas o ninguna. Cuando un punto ya tiene dos, pon ✕ en sus otros lados.',
      'Una línea que llega a un punto al que solo le queda un lado abierto debe continuar por él. Un punto sin líneas y con un solo lado abierto lleva ✕ ahí.',
      'No cierres el bucle antes de tiempo: si una línea uniera los dos extremos de un trazo y aún quedaran números sin cumplir u otras líneas fuera, ese lado lleva ✕.',
      'Dos 3 juntos: el lado entre ellos y los dos lados exteriores paralelos a él siempre son líneas.',
      'En una esquina de la cuadrícula, un 3 usa los dos lados exteriores y un 1 no usa ninguno.',
      'Dos 3 en diagonal: cada uno usa los dos lados que quedan más lejos del otro.',
      'Si una línea llega desde fuera a una esquina de un 3, los dos lados del 3 que no tocan esa esquina son líneas.',
      'Si te atascas, imagina una línea en un lado y sigue lo que obliga: si algo falla, ese lado lleva ✕. Si lo que falla es dejarlo sin línea, ahí va una línea.',
      'Los puzzles fáciles solo necesitan contar y los tres primeros consejos. Los medios y los difíciles piden también los demás, y a veces mirar varios números a la vez. Los difíciles no tienen ceros por donde empezar y tienen menos números.',
    ],
  },
};
