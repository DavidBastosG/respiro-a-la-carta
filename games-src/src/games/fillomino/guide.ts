import { ex, type RawGuide } from '../../core/guideKit';

/** The rules sheet for this game, in English and Spanish. */
export const guide: RawGuide = {
  aim: { en: 'Each number tells how many squares its group has.', es: 'Cada número dice cuántas casillas tiene su grupo.' },
  goal: {
    en: 'Write a number in every square so that each group of touching equal numbers contains exactly that many squares.',
    es: 'Escribe un número en cada casilla para que cada grupo de números iguales conectados tenga exactamente esa cantidad de casillas.',
  },
  rules: {
    en: [
      'Every square gets a number, no higher than the highest on the pad.',
      'Equal numbers that touch side by side form a group, and the size of a group must be the number written in it.',
      'So a 1 is alone, a 2 is part of a pair, a 3 belongs to a group of three, and so on.',
      'Two different groups of the same size can’t touch side by side: they would merge into one group that is too big.',
      'A group can contain several given numbers, or none at all.',
    ],
    es: [
      'Cada casilla lleva un número, como mucho el más alto del teclado.',
      'Los números iguales que se tocan por los lados forman un grupo, y el tamaño de un grupo debe ser el número escrito en él.',
      'Así, un 1 está solo, un 2 forma pareja, un 3 pertenece a un grupo de tres, y así sucesivamente.',
      'Dos grupos distintos del mismo tamaño no pueden tocarse por los lados: se fundirían en un grupo demasiado grande.',
      'Un grupo puede contener varios números dados, o ninguno.',
    ],
  },
  controls: {
    en: [
      'Tap a square, then a number on the pad. Tap the same number again (or ⌫) to clear it.',
      'Turn on Notes (✎) to jot down a square’s possible digits in small.',
      'Equal neighbours join up, and a thick line separates different numbers, so groups show up as shapes. A complete group turns green; one that is too big, or closed in before reaching its size, turns red.',
    ],
    es: [
      'Toca una casilla y luego un número del teclado. Toca el mismo número otra vez (o ⌫) para borrarlo.',
      'Activa Notas (✎) para apuntar en pequeño los dígitos posibles de una casilla.',
      'Las vecinas iguales se unen y una línea gruesa separa los números distintos, así que los grupos se ven como formas. Un grupo completo se pone verde; uno demasiado grande, o encerrado sin llegar a su tamaño, rojo.',
    ],
  },
  examples: [
    ex(
      { grid: ['2 2 3', '1 3 3'], regions: ['a a b', 'c b b'], regionStyle: 'outline', mark: 'ok' },
      'The two 2s form a group of two, the three 3s a group of three, and the 1 stands alone.',
      'Los dos 2 forman un grupo de dos, los tres 3 un grupo de tres y el 1 está solo.',
    ),
    ex(
      { grid: ['!2 !2 !2 !2'], mark: 'bad' },
      'Not allowed: two pairs of 2s side by side merge into a single group of four 2s.',
      'No permitido: dos parejas de 2 juntas se funden en un único grupo de cuatro 2.',
    ),
  ],
  tips: {
    en: [
      'Finish the groups that already have the right size: every square around them takes a different number.',
      'A group that still has to grow and has only one free neighbour must grow through that neighbour.',
      'A single empty square closed in by finished groups is a 1.',
      'Not every group has a given number: when no given can reach a square, start a new group there.',
      'Count the room: a number only fits in a square if there is space for its whole group. A closed-off gap of two squares can’t hold a 3.',
      'Easy puzzles need only these tips. Medium and Hard ones give fewer numbers and get stuck: try a number in a square and, if some group ends up too big or with no room to grow, rule it out. Hard ones ask for that far more often.',
    ],
    es: [
      'Termina los grupos que ya tienen el tamaño correcto: todas las casillas a su alrededor llevan un número distinto.',
      'Un grupo que aún debe crecer y solo tiene una vecina libre debe crecer por ella.',
      'Una sola casilla vacía encerrada entre grupos terminados es un 1.',
      'No todos los grupos tienen un número dado: cuando ningún número dado puede llegar a una casilla, empieza ahí un grupo nuevo.',
      'Cuenta el hueco: un número solo cabe en una casilla si hay sitio para todo su grupo. En un hueco cerrado de dos casillas no puede ir un 3.',
      'Los puzzles fáciles solo necesitan estos consejos. Los medios y difíciles dan menos números y se atascan: prueba un número en una casilla y, si algún grupo queda demasiado grande o sin sitio para crecer, descártalo. Los difíciles lo piden muchas más veces.',
    ],
  },
};
