import { ex, type RawGuide } from '../../core/guideKit';

/** The rules sheet for this game, in English and Spanish. */
export const guide: RawGuide = {
  aim: { en: 'Join the numbers in order, going through every square.', es: 'Une los números en orden, pasando por todas las casillas.' },
  goal: {
    en: 'Draw a single path that visits every square once and passes the numbers in order.',
    es: 'Dibuja un único camino que pase una vez por cada casilla y recorra los números en orden.',
  },
  rules: {
    en: [
      'The path starts on 1 and ends on the highest number.',
      'It runs from square to square horizontally or vertically, never diagonally.',
      'It visits every square exactly once, so it never crosses itself or branches.',
      'It reaches the numbers in increasing order: 1, then 2, then 3, and so on.',
    ],
    es: [
      'El camino empieza en el 1 y termina en el número más alto.',
      'Avanza de casilla en casilla en horizontal o vertical, nunca en diagonal.',
      'Pasa exactamente una vez por cada casilla, así que nunca se cruza ni se ramifica.',
      'Llega a los números en orden creciente: 1, luego 2, luego 3, y así sucesivamente.',
    ],
  },
  controls: {
    en: [
      'Drag from square to square to draw. You can start anywhere, not only on 1, and draw the pieces you are sure of in any order.',
      'Drag back the way you came to take a line away. A drag that starts in the middle of a line erases it; one that starts at the end of a line and goes back can turn off and draw again. A tap on a square clears its lines.',
      'The part of the path joined to 1 is drawn stronger. A square turns red when it has too many lines, its number comes out of order or it is on a closed loop. Loose pieces can run either way: 5, 4, 3 is fine, but a 3 joined to a 10 is not.',
    ],
    es: [
      'Arrastra de casilla en casilla para dibujar. Puedes empezar en cualquier sitio, no solo en el 1, y dibujar en cualquier orden los tramos de los que estés seguro.',
      'Arrastra hacia atrás por donde has venido para quitar una línea. Si empiezas a arrastrar en medio de una línea, la borras; si empiezas en su punta y retrocedes, puedes girar y seguir dibujando. Un toque en una casilla quita sus líneas.',
      'El tramo unido al 1 se dibuja más fuerte. Una casilla se pone roja cuando tiene demasiadas líneas, su número llega fuera de orden o está en un bucle cerrado. Los tramos sueltos pueden ir en los dos sentidos: 5, 4, 3 vale, pero un 3 unido a un 10, no.',
    ],
  },
  examples: [
    ex(
      { grid: ['(1:t) . (2:t)', '. (3:t) .', '. . (4:t)'], lines: [['trail', '0,0 2,0 2,1 0,1 0,2 2,2']], mark: 'ok' },
      'A solved 3×3. The path starts on 1, passes 2 and 3 in order, ends on 4 and uses every square.',
      'Un 3×3 resuelto. El camino empieza en el 1, pasa por el 2 y el 3 en orden, termina en el 4 y usa todas las casillas.',
    ),
    ex(
      { grid: ['(1:t) !(3:t) (2:t)'], lines: [['trail', '0,0 2,0']], mark: 'bad' },
      'Not allowed: the path reaches 3 before 2.',
      'No permitido: el camino llega al 3 antes que al 2.',
    ),
  ],
  tips: {
    en: [
      'A square with only two ways in must use both. The corners of the grid are always like that, unless the path starts or ends there.',
      'The path stops only on 1 and on the highest number, so any other dead end is a mistake.',
      'Don’t cut the grid in two: the path could never come back for the squares left behind.',
      'The stretch between two numbers in a row, like 4 and 5, has no other number on it. Work out which squares only that stretch can pick up, and its route is often settled.',
      'Easy puzzles have more numbers, so most stretches are short. Medium ones have fewer, and Hard ones few, with long stretches: when you get stuck, try a step and take it back if it strands a square or closes a loop.',
    ],
    es: [
      'Una casilla con solo dos entradas debe usar las dos. Las esquinas de la cuadrícula siempre son así, salvo que el camino empiece o termine en ellas.',
      'El camino solo se detiene en el 1 y en el número más alto, así que cualquier otro callejón sin salida es un error.',
      'No partas la cuadrícula en dos: el camino no podría volver a por las casillas que quedan atrás.',
      'El tramo entre dos números seguidos, como el 4 y el 5, no pasa por ningún otro número. Mira qué casillas solo puede recoger ese tramo, y su ruta suele quedar decidida.',
      'Los fáciles tienen más números y casi todos los tramos son cortos. Los medios tienen menos, y los difíciles pocos y con tramos largos: cuando te atasques, prueba un paso y deshazlo si deja una casilla aislada o cierra un bucle.',
    ],
  },
};
