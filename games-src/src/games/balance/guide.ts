import { ex, type RawGuide } from '../../core/guideKit';

/** The rules sheet for this game, in English and Spanish. */
export const guide: RawGuide = {
  aim: { en: 'As many circles as diamonds per line, never three together.', es: 'Tantos círculos como rombos por línea, nunca tres seguidos.' },
  goal: {
    en: 'Fill the grid with circles and diamonds so that every row and column is half and half, following the signs.',
    es: 'Rellena la cuadrícula con círculos y rombos de modo que cada fila y columna quede mitad y mitad, respetando los signos.',
  },
  rules: {
    en: [
      'Every row and every column holds as many circles as diamonds.',
      'Never three equal shapes in a row, across or down.',
      'Two rows, or two columns, may be identical.',
      'An = between two squares means they hold the same shape.',
      'A × between two squares means they hold different shapes.',
    ],
    es: [
      'Cada fila y cada columna contiene tantos círculos como rombos.',
      'Nunca tres formas iguales seguidas, ni en horizontal ni en vertical.',
      'Dos filas o dos columnas sí pueden ser iguales.',
      'Un = entre dos casillas significa que llevan la misma forma.',
      'Un × entre dos casillas significa que llevan formas distintas.',
    ],
  },
  controls: {
    en: [
      'Tap a square to cycle: circle → diamond → empty. Drag to fill several squares: from an empty one it puts what a tap would, and from a marked one it copies its mark. A drag only fills empty squares, so what you have already put stays.',
      'Squares on a grey background are given and can’t be changed.',
      'Shapes get a red outline when three are in a row or a line has too many of one kind. A sign turns red when its two squares break it.',
    ],
    es: [
      'Toca una casilla para alternar: círculo → rombo → vacía. Arrastra para rellenar varias casillas: desde una vacía pone lo mismo que un toque, y desde una marcada copia su marca. Al arrastrar solo cambian las casillas vacías, así que no se borra lo que ya has puesto.',
      'Las casillas con fondo gris vienen dadas y no se pueden cambiar.',
      'Las formas se rodean de rojo cuando hay tres seguidas o una línea tiene demasiadas de un tipo. Un signo se pone rojo cuando sus dos casillas lo incumplen.',
    ],
  },
  examples: [
    ex(
      [':circle :circle *:diamond'],
      'Two circles side by side: the next square must be a diamond, or there would be three in a row.',
      'Dos círculos juntos: la casilla siguiente debe ser un rombo, o habría tres seguidos.',
    ),
    ex(
      { grid: [':circle *:circle', ':circle *:diamond'], lines: [['same', '1,0.5'], ['diff', '1,1.5']] },
      'The signs sit on the line between two squares. In the top row the = copies the circle across; in the bottom row the × asks for the other shape.',
      'Los signos van sobre la línea entre dos casillas. En la fila de arriba el = copia el círculo; en la de abajo el × pide la otra forma.',
    ),
    ex(
      [':circle :diamond :circle :circle *:diamond *:diamond'],
      'This row of six already has its three circles, so the two squares left are diamonds.',
      'Esta fila de seis ya tiene sus tres círculos, así que las dos casillas que quedan son rombos.',
    ),
    ex(
      { grid: [':circle *:diamond *:diamond'], lines: [['same', '2,0.5']] },
      'The two squares joined by = hold the same shape. Two circles would make three in a row with the one before them, so both are diamonds.',
      'Las dos casillas unidas por = llevan la misma forma. Dos círculos harían tres seguidos con el anterior, así que ambas son rombos.',
    ),
    ex(
      [':circle *:diamond . . *:diamond :circle'],
      'With a circle at each end, only one circle is left to place. Next to either end it would leave three diamonds in a row, so both of those squares are diamonds.',
      'Con un círculo en cada extremo solo falta un círculo. Si fuera junto a uno de ellos, quedarían tres rombos seguidos, así que esas dos casillas son rombos.',
    ),
    ex(
      { grid: ['!:diamond !:diamond !:diamond'], mark: 'bad' },
      'Not allowed: three diamonds in a row.',
      'No permitido: tres rombos seguidos.',
    ),
  ],
  tips: {
    en: [
      'Two equal shapes side by side get the other shape on both ends. Two equal shapes with a gap between them get the other shape in the gap.',
      'Once a row or column has half its squares of one shape, the rest are the other shape.',
      'A sign with one side known gives you the other side straight away.',
      'An = with both sides empty still helps: the pair can’t sit next to a third equal shape, and it takes two of that line’s places for one shape.',
      'Easy puzzles need only the first three tips. Medium and Hard ones make you look at a whole row or column: go through the ways left to fill it and keep what they all agree on. Hard ones ask for that again and again.',
    ],
    es: [
      'Dos formas iguales juntas llevan la otra forma en los dos extremos. Dos formas iguales con un hueco en medio llevan la otra forma en el hueco.',
      'Cuando una fila o columna ya tiene la mitad de sus casillas de una forma, el resto son de la otra.',
      'Un signo con un lado conocido te da el otro lado enseguida.',
      'Un = con los dos lados vacíos también ayuda: la pareja no puede quedar junto a una tercera forma igual, y ocupa dos de los sitios de esa línea para una misma forma.',
      'Los fáciles solo piden los tres primeros consejos. Los medios y difíciles te hacen mirar una fila o columna entera: repasa las maneras que quedan de rellenarla y quédate con lo que tienen todas en común. Los difíciles lo piden una y otra vez.',
    ],
  },
};
