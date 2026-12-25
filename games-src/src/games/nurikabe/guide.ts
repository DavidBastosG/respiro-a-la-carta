import { ex, type RawGuide } from '../../core/guideKit';

/** The rules sheet for this game, in English and Spanish. */
export const guide: RawGuide = {
  aim: { en: 'Each number is the size of its island. The rest is one sea.', es: 'Cada número es el tamaño de su isla. El resto, un solo mar.' },
  goal: {
    en: 'Decide which squares are sea and which are island. Each number is the size of its island.',
    es: 'Decide qué casillas son mar y cuáles isla. Cada número es el tamaño de su isla.',
  },
  rules: {
    en: [
      'Each number belongs to an island of exactly that many squares, counting the numbered square itself.',
      'Every island has exactly one number.',
      'Islands can’t touch each other side by side (diagonally is fine).',
      'All the other squares are sea, and the sea forms a single connected area.',
      'The sea never fills a 2×2 block.',
    ],
    es: [
      'Cada número pertenece a una isla de exactamente esa cantidad de casillas, contando la del propio número.',
      'Cada isla tiene exactamente un número.',
      'Las islas no pueden tocarse por los lados (en diagonal sí).',
      'Todas las demás casillas son mar, y el mar forma una única zona conectada.',
      'El mar nunca llena un bloque de 2×2.',
    ],
  },
  controls: {
    en: ['Tap to cycle: empty → sea → dot (island) → empty.', 'Drag to fill several squares: from an empty one it puts what a tap would, and from a marked one it copies its mark. A drag only fills empty squares, so what you have already put stays. Starting from a number, it puts dots.', 'Dots are only an aid: painting all the sea is enough.', 'A 2×2 block of sea turns red, and so does a number whose island is too big or holds another number.'],
    es: ['Toca para alternar: vacía → mar → punto (isla) → vacía.', 'Arrastra para rellenar varias casillas: desde una vacía pone lo mismo que un toque, y desde una marcada copia su marca. Al arrastrar solo cambian las casillas vacías, así que no se borra lo que ya has puesto. Si empiezas en un número, pone puntos.', 'Los puntos son una ayuda: basta con pintar todo el mar.', 'Un bloque de 2×2 de mar se pone rojo, y también un número cuya isla es demasiado grande o tiene otro número.'],
  },
  examples: [
    ex(
      { grid: ['2 :dot #', '# # #', '1 # 1'], mark: 'ok' },
      'A solved 3×3. The 2 and the dotted square next to it make an island of two; each 1 is an island on its own. The sea (the filled squares) is in one piece and has no 2×2 block.',
      'Un 3×3 resuelto. El 2 y la casilla con punto de al lado forman una isla de dos; cada 1 es una isla por sí solo. El mar (las casillas rellenas) está en una sola pieza y no tiene ningún bloque de 2×2.',
    ),
    ex(
      { grid: ['2 :dot #! #!', '# # #! #!'], mark: 'bad' },
      'Not allowed: four sea squares form a 2×2 block. One of them has to be island.',
      'No permitido: cuatro casillas de mar forman un bloque de 2×2. Una de ellas tiene que ser isla.',
    ),
  ],
  tips: {
    en: [
      'The squares that share a side with a 1 are sea. So is a square with numbers on two of its sides, even if they are the same.',
      'When an island is complete, surround it with sea.',
      'If a 2×2 area has three sea squares, the fourth must be island.',
      'Every sea square needs a way out to the rest of the sea: a sea square with a single open neighbour continues through it.',
      'A square no number can reach is sea: a 3 only gets two steps away from its own square.',
      'If an unfinished island has only one square left to grow into, that square is island.',
      'These tips are nearly always enough for Easy puzzles. In Medium ones they run out now and then, and in Hard ones again and again: look for a square an island can’t reach its size without, or one without which the sea would be split.',
    ],
    es: [
      'Las casillas que tocan un 1 por un lado son mar. También lo es una casilla con números en dos de sus lados, aunque sean iguales.',
      'Cuando una isla esté completa, rodéala de mar.',
      'Si un área de 2×2 tiene tres casillas de mar, la cuarta debe ser isla.',
      'Cada casilla de mar necesita una salida hacia el resto del mar: una casilla de mar con una sola vecina abierta continúa por ella.',
      'Una casilla a la que ningún número puede llegar es mar: a un 3 solo le quedan dos pasos desde su casilla.',
      'Si a una isla incompleta solo le queda una casilla por donde crecer, esa casilla es isla.',
      'En los puzzles fáciles casi siempre basta con estos consejos. En los medios se quedan cortos alguna vez, y en los difíciles, muchas: busca entonces una casilla sin la que una isla no llega a su tamaño, o una sin la que el mar quedaría partido.',
    ],
  },
};
