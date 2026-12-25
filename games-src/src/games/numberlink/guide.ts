import { ex, type RawGuide } from '../../core/guideKit';

/** The rules sheet for this game, in English and Spanish. */
export const guide: RawGuide = {
  aim: { en: 'Join each pair of numbers and fill every square.', es: 'Une cada pareja de números y llena todas las casillas.' },
  goal: {
    en: 'Connect every pair of equal numbers with a path, using every square of the grid.',
    es: 'Conecta cada pareja de números iguales con un camino, usando todas las casillas de la cuadrícula.',
  },
  rules: {
    en: [
      'Each number appears twice. A path joins the two and runs from square to square horizontally or vertically.',
      'Paths never cross, branch or share squares.',
      'Every square of the grid must be on a path, so the shortest route is often not the right one.',
    ],
    es: [
      'Cada número aparece dos veces. Un camino une los dos y avanza de casilla en casilla en horizontal o vertical.',
      'Los caminos nunca se cruzan, ramifican ni comparten casillas.',
      'Todas las casillas de la cuadrícula deben estar en un camino, así que la ruta más corta a menudo no es la correcta.',
    ],
  },
  controls: {
    en: [
      'Drag from a number, or from any square of its path, through other squares to paint them in its color.',
      'Dragging over another path replaces it. A drag that starts on an empty square erases, and a tap on a path square clears it.',
      'Drag back the way you came to take squares back. Tap a number to clear its whole path.',
      'A line joins the squares of each path in the order it was drawn.',
      'A number gets a glow ring once its color makes a single path between the two, with no branches or loose squares.',
    ],
    es: [
      'Arrastra desde un número, o desde cualquier casilla de su camino, por otras casillas para pintarlas de su color.',
      'Arrastrar sobre otro camino lo sustituye. Si empiezas en una casilla vacía, borra; y un toque en una casilla de un camino la limpia.',
      'Arrastra hacia atrás por donde has venido para despintar. Toca un número para borrar todo su camino.',
      'Una línea une las casillas de cada camino en el orden en que se dibujó.',
      'Un número se rodea de un halo cuando su color forma un solo camino entre los dos, sin ramas ni casillas sueltas.',
    ],
  },
  examples: [
    ex(
      { grid: ['(1:a) (2:b) .', '. (2:b) .', '. . (1:a)'], lines: [['path-a', '0,0 0,2 2,2'], ['path-b', '1,0 2,0 2,1 1,1']], mark: 'ok' },
      'A solved 3×3. The two 2s are right next to each other, but joining them directly would leave two squares empty, so their path goes the long way round.',
      'Un 3×3 resuelto. Los dos 2 están pegados, pero unirlos directamente dejaría dos casillas vacías, así que su camino da la vuelta larga.',
    ),
  ],
  tips: {
    en: [
      'An empty square with only two open neighbours is a corridor: the path enters through one and leaves through the other. Empty corners of the grid are always like that.',
      'A number with a single open neighbour starts its path there.',
      'Two equal numbers side by side don’t always join directly: sometimes their path goes the long way round to fill squares.',
      'Don’t wall off an area with no numbers in it: no path could fill it.',
      'Easy puzzles have more pairs, so shorter paths, and the tips above are enough. Medium ones have fewer pairs, and Hard ones fewer still, with long winding paths: when you get stuck, try a step and take it back if it leaves a square that no path can reach.',
    ],
    es: [
      'Una casilla vacía con solo dos vecinas abiertas es un pasillo: el camino entra por una y sale por la otra. Las esquinas vacías de la cuadrícula siempre son así.',
      'Un número con una sola vecina abierta empieza su camino por ella.',
      'Que dos números iguales estén pegados no significa que se unan directamente: a veces su camino da un rodeo para llenar casillas.',
      'No dejes encerrada una zona sin números: ningún camino podría llenarla.',
      'Los fáciles tienen más parejas y por tanto caminos más cortos, y bastan los consejos anteriores. Los medios tienen menos parejas y los difíciles aún menos, con caminos largos y sinuosos: cuando te atasques, prueba un paso y deshazlo si deja alguna casilla a la que ningún camino puede llegar.',
    ],
  },
};
