import { ex, type RawGuide } from '../../core/guideKit';

/** The rules sheet for this game, in English and Spanish. */
export const guide: RawGuide = {
  aim: { en: 'Split the board into dominoes, each pair used once.', es: 'Divide el tablero en dominós, sin repetir ninguna pareja.' },
  goal: {
    en: 'Split the grid into dominoes so that every domino of the set appears exactly once.',
    es: 'Divide la cuadrícula en dominós para que cada ficha del juego aparezca exactamente una vez.',
  },
  rules: {
    en: [
      'The grid shows the numbers of a full set of dominoes with the lines between them erased. A double-6 set has 28 dominoes, from 0-0 to 6-6.',
      'Every square belongs to exactly one domino, which covers two neighbouring squares.',
      'Each pair of numbers (0-0, 0-1, 2-5…) is used exactly once. The list under the board shows which ones are still free. Order doesn’t matter: 2-5 and 5-2 are the same domino. Dominoes that touch don’t need matching numbers.',
    ],
    es: [
      'La cuadrícula muestra los números de un juego completo de dominó sin las líneas que separan las fichas. Un juego doble 6 tiene 28 fichas, de 0-0 a 6-6.',
      'Cada casilla pertenece exactamente a un dominó, que cubre dos casillas vecinas.',
      'Cada pareja de números (0-0, 0-1, 2-5…) se usa exactamente una vez. La lista bajo el tablero muestra cuáles siguen libres. El orden no importa: 2-5 y 5-2 son la misma ficha. Los dominós que se tocan no tienen que coincidir en número.',
    ],
  },
  controls: {
    en: [
      'Drag from a square onto a neighbouring one to place a domino. A domino that was in the way is removed.',
      'Or tap a square and then its neighbour. Tap a domino to remove it.',
      'Tap the line between two squares to mark that they are not a domino. Tap it again to take the mark away.',
      'Tap a pair in the list to see every place where its numbers touch.',
      'Dominoes are colored by their number pair. A pair used twice gets a red outline, and used pairs fade in the list.',
    ],
    es: [
      'Arrastra de una casilla a una vecina para colocar un dominó. Si alguna de las dos ya estaba en un dominó, ese dominó se quita.',
      'O toca una casilla y luego su vecina. Toca un dominó para quitarlo.',
      'Toca la línea entre dos casillas para marcar que no forman dominó. Tócala otra vez para quitar la marca.',
      'Toca una pareja de la lista para ver todos los sitios donde se tocan sus números.',
      'Los dominós se colorean según su pareja de números. Una pareja usada dos veces se rodea de rojo, y las usadas se atenúan en la lista.',
    ],
  },
  examples: [
    ex(
      { grid: ['0 0 1', '1 1 0'], lines: [['domino', '0,0 1,0'], ['domino', '0,1 1,1'], ['domino', '2,0 2,1']], mark: 'ok' },
      'A tiny set with three dominoes: 0-0, 0-1 and 1-1. The only two 0s that touch are in the top row, so the 0-0 goes there. The only two 1s that touch are below them, and the last two squares make the 0-1.',
      'Un juego diminuto con tres fichas: 0-0, 0-1 y 1-1. Los únicos dos 0 que se tocan están en la fila de arriba, así que el 0-0 va ahí. Los únicos dos 1 que se tocan están debajo, y las dos últimas casillas forman el 0-1.',
    ),
  ],
  tips: {
    en: [
      'Look for a pair of numbers that appears side by side in only one place: that place is a domino.',
      'Doubles are a good place to start: two equal numbers touch in few places.',
      'Once a pair is placed, every other spot where the same two numbers touch is not a domino: those squares pair up with another neighbour.',
      'A square with only one free neighbour forms a domino with it. Corners and edges get there first.',
      'Easy boards have many pairs that touch in only one place, and the tips above are enough for them. Medium ones have a few and leave you stuck at least once; Hard ones have next to none and leave you stuck again and again. When you are stuck, suppose two squares are a domino and, if that leaves some square without a partner or some pair without a place, rule it out.',
    ],
    es: [
      'Busca una pareja de números que aparezca junta en un solo sitio: ese sitio es un dominó.',
      'Los dobles son un buen comienzo: dos números iguales se tocan en pocos sitios.',
      'Cuando una pareja ya está colocada, cualquier otro sitio donde se toquen esos dos números no es un dominó: esas casillas se emparejan con otra vecina.',
      'Una casilla con una sola vecina libre forma un dominó con ella. Las esquinas y los bordes llegan antes a eso.',
      'Los tableros fáciles tienen muchas parejas que solo se tocan en un sitio, y les bastan los consejos anteriores. Los medios tienen unas pocas y te dejan atascado al menos una vez; los difíciles casi ninguna, y te dejan atascado una y otra vez. Cuando te atasques, supón que dos casillas forman un dominó y, si eso deja alguna casilla sin compañera o alguna pareja sin sitio, descártalo.',
    ],
  },
};
