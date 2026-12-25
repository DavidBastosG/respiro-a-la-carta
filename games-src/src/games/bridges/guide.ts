import { ex, type RawGuide } from '../../core/guideKit';

/** The rules sheet for this game, in English and Spanish. */
export const guide: RawGuide = {
  aim: { en: 'Give each island its bridges, with all of them connected.', es: 'Pon a cada isla sus puentes, con todas unidas entre sí.' },
  goal: {
    en: 'Connect all the islands into one network with bridges.',
    es: 'Conecta todas las islas en una única red con puentes.',
  },
  rules: {
    en: [
      'Each island’s number is how many bridges end on it.',
      'Bridges run in straight horizontal or vertical lines between two islands.',
      'Two islands can be joined by one bridge or by two, never more.',
      'Bridges never cross each other or pass over an island.',
      'In the end you must be able to walk from any island to any other.',
    ],
    es: [
      'El número de cada isla indica cuántos puentes terminan en ella.',
      'Los puentes van en línea recta, horizontal o vertical, entre dos islas.',
      'Dos islas pueden unirse con un puente o con dos, nunca más.',
      'Los puentes nunca se cruzan ni pasan por encima de una isla.',
      'Al final debe poder irse caminando de cualquier isla a cualquier otra.',
    ],
  },
  controls: {
    en: [
      'Tap the dotted line between two islands to cycle: one bridge → two bridges → none.',
      'Or drag from one island to a neighbouring one, or tap one and then the other. Drag back to take the bridge back.',
      'Islands turn blue when complete and red when they have too many bridges. Bridges that cross turn red.',
    ],
    es: [
      'Toca la línea de puntos entre dos islas para alternar: un puente → dos puentes → ninguno.',
      'O arrastra de una isla a otra vecina, o toca una y luego la otra. Arrastra hacia atrás para quitar ese puente.',
      'Las islas se ponen azules al completarse y rojas si tienen demasiados puentes. Los puentes que se cruzan se ponen rojos.',
    ],
  },
  examples: [
    ex(
      { grid: ['(3) _ (4)', '_ _ _', '(1) _ (2)'], board: 'bare', lines: [['bridge2', '0,0 2,0'], ['bridge', '0,0 0,2'], ['bridge2', '2,0 2,2']], mark: 'ok' },
      'A solved puzzle. The 3 has a double bridge to the 4 and a single one to the 1; the 4 gets its other two bridges from the 2. All four islands are linked.',
      'Un puzzle resuelto. El 3 tiene un puente doble al 4 y uno simple al 1; el 4 recibe sus otros dos puentes del 2. Las cuatro islas quedan unidas.',
    ),
    ex(
      { grid: ['(1) _ (1) _ (2) _ (2)'], board: 'bare', lines: [['bridge', '0,0 2,0'], ['bridge2', '4,0 6,0']], mark: 'bad' },
      'Not allowed: every island has the right number of bridges, but they form two separate groups.',
      'No permitido: cada isla tiene su número de puentes, pero forman dos grupos separados.',
    ),
  ],
  tips: {
    en: [
      'An island that needs two bridges to every neighbour is settled at once: a 4 in a corner, a 6 on an edge, an 8 anywhere.',
      'One less than that (a 3 in a corner, a 5 on an edge, a 7) needs at least one bridge to every neighbour.',
      'An island with a single neighbour sends all its bridges there.',
      'Don’t close off a group: two 1s can’t be joined to each other, and neither can two 2s with a double bridge, unless they are the only islands.',
      'Easy puzzles have fewer islands, and there is always one whose bridges can go only one way. In Medium ones, at some point you will only know that there is at least one bridge in a direction. Hard ones have more islands, need that often and can’t be finished without watching for closed groups.',
    ],
    es: [
      'Una isla que necesita dos puentes hacia cada vecina queda resuelta al instante: un 4 en una esquina, un 6 en un borde, un 8 en cualquier sitio.',
      'Una menos que eso (un 3 en una esquina, un 5 en un borde, un 7) necesita al menos un puente hacia cada vecina.',
      'Una isla con una sola vecina le envía todos sus puentes.',
      'No cierres un grupo: dos 1 no pueden unirse entre sí, ni dos 2 con un puente doble, salvo que sean las únicas islas.',
      'Los puzzles fáciles tienen menos islas, y siempre hay alguna cuyos puentes solo pueden ir de una manera. En los medios, en algún momento solo sabrás que hay al menos un puente en una dirección. Los difíciles tienen más islas, lo piden a menudo y no se pueden terminar sin fijarse en no cerrar grupos.',
    ],
  },
};
