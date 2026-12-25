import { ex, type RawGuide } from '../../core/guideKit';

/** The rules sheet for this game, in English and Spanish. */
export const guide: RawGuide = {
  aim: { en: 'Two shaded squares per region, each touching just one other.', es: 'Dos sombreadas por región; cada una toca solo a otra.' },
  goal: {
    en: 'Shade squares in pairs (dominoes) so that every region ends up with exactly two shaded squares.',
    es: 'Sombrea casillas por parejas (dominós) para que cada región acabe con exactamente dos casillas sombreadas.',
  },
  rules: {
    en: [
      'Every colored region contains exactly two shaded squares.',
      'Every shaded square touches exactly one other shaded square side by side: together they form a domino.',
      'Dominoes never touch each other side by side (diagonally is fine).',
      'A domino may lie across the border between two regions. It then counts as one shaded square for each of them.',
    ],
    es: [
      'Cada región de color contiene exactamente dos casillas sombreadas.',
      'Cada casilla sombreada toca por un lado exactamente a otra casilla sombreada: juntas forman un dominó.',
      'Los dominós nunca se tocan por los lados (en diagonal sí).',
      'Un dominó puede quedar sobre la frontera entre dos regiones. Entonces cuenta como una casilla sombreada para cada una.',
    ],
  },
  controls: {
    en: [
      'Tap to cycle: shaded → dot → empty. A dot is your own mark for a square you know is not shaded.',
      'Drag to put dots on several squares. Only empty squares change, so what you have already put stays.',
      'Shaded squares that break a rule turn red.',
    ],
    es: [
      'Toca para alternar: sombreada → punto → vacía. El punto es tu propia marca para una casilla que sabes que no se sombrea.',
      'Arrastra para poner puntos en varias casillas. Solo cambian las vacías, así que no se borra lo que ya has puesto.',
      'Las casillas sombreadas que incumplen una regla se ponen rojas.',
    ],
  },
  examples: [
    ex(
      { grid: ['# # . .', '. . . #', '# # . #'], regions: ['a b b c', 'a b b c', 'a b c c'], mark: 'ok' },
      'A solved grid with three regions. Each region has two shaded squares, and the shaded squares pair up into three dominoes that don’t touch. The two dominoes on the left each lie across a region border.',
      'Una cuadrícula resuelta con tres regiones. Cada región tiene dos casillas sombreadas, y estas se emparejan en tres dominós que no se tocan. Los dos dominós de la izquierda quedan cada uno sobre una frontera entre regiones.',
    ),
    ex(
      { grid: ['#! #! #!', '. . .'], regions: ['a a b', 'a b b'], mark: 'bad' },
      'Not allowed: three shaded squares in a line. The middle one touches two others, so this is not a domino.',
      'No permitido: tres casillas sombreadas en línea. La del medio toca a otras dos, así que esto no es un dominó.',
    ),
    ex(
      { grid: ['#! #! .', '#! #! .'], regions: ['a a a', 'b b b'], mark: 'bad' },
      'Not allowed: two dominoes touching side by side. Each region has its two squares, but dominoes can’t sit against each other.',
      'No permitido: dos dominós que se tocan por un lado. Cada región tiene sus dos casillas, pero los dominós no pueden ir pegados.',
    ),
  ],
  tips: {
    en: [
      'If a region has only two possible squares left, shade both. Two-square regions are the best place to start.',
      'Once a region has its two shaded squares, dot the rest of it. Dot the squares around every finished domino too.',
      'A square whose neighbours are all dotted can never be shaded: it would have no partner.',
      'A square that already touches two shaded squares can never be shaded: dot it.',
      'If a shaded square without a partner has a single free neighbour, that neighbour is its partner.',
      'Easy puzzles need only these tips. Medium ones will leave you stuck once or twice, Hard ones often: imagine a square is shaded (or dotted) and follow the tips. If a region can’t reach two or goes over two, or a shaded square has no partner or touches two, it must be the other way.',
    ],
    es: [
      'Si en una región solo quedan dos casillas posibles, se sombrean las dos. Las regiones de dos casillas son el mejor comienzo.',
      'Cuando una región ya tiene sus dos casillas sombreadas, pon puntos en el resto. Pon puntos también alrededor de cada dominó terminado.',
      'Una casilla con todas sus vecinas con punto nunca puede sombrearse: no tendría pareja.',
      'Una casilla que ya toca dos sombreadas nunca puede sombrearse: ponle un punto.',
      'Si una casilla sombreada sin pareja solo tiene una vecina libre, esa vecina es su pareja.',
      'Los fáciles salen solo con estos consejos. En los medios te atascarás alguna vez y en los difíciles, a menudo: imagina que una casilla va sombreada (o con punto) y sigue los consejos. Si una región no puede llegar a dos o pasa de dos, o una sombreada se queda sin pareja o toca a dos, es al revés.',
    ],
  },
};
