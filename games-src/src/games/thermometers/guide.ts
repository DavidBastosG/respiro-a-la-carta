import { ex, type RawGuide } from '../../core/guideKit';

/** The rules sheet for this game, in English and Spanish. */
export const guide: RawGuide = {
  aim: { en: 'Fill from the bulb up until every count fits.', es: 'Llena desde el bulbo hasta que cuadren los números.' },
  goal: {
    en: 'Fill the thermometers with mercury so that every row and column has the right number of filled squares.',
    es: 'Llena los termómetros de mercurio para que cada fila y columna tenga la cantidad correcta de casillas llenas.',
  },
  rules: {
    en: [
      'Each thermometer fills from its round bulb towards its tip, without gaps. It can be empty, partly filled or full.',
      'The numbers beside the grid tell how many squares are filled in each row and column.',
      'Every square is part of a thermometer. Thermometers can bend.',
    ],
    es: [
      'Cada termómetro se llena desde su bulbo redondo hacia la punta, sin huecos. Puede estar vacío, lleno en parte o lleno del todo.',
      'Los números junto a la cuadrícula indican cuántas casillas están llenas en cada fila y columna.',
      'Cada casilla es parte de un termómetro. Los termómetros pueden doblarse.',
    ],
  },
  controls: {
    en: [
      'Tap a square to cycle: filled → ✕ → empty. A ✕ is your own mark for a square you know stays empty.',
      'Drag to fill several squares: from an empty one it puts what a tap would, and from a marked one it copies its mark. A drag only fills empty squares, so what you have already put stays.',
      'Numbers turn grey when satisfied and red when exceeded. A filled square beyond a ✕ on the same thermometer is tinted red.',
    ],
    es: [
      'Toca una casilla para alternar: llena → ✕ → vacía. La ✕ es tu propia marca para una casilla que sabes que queda vacía.',
      'Arrastra para rellenar varias casillas: desde una vacía pone lo mismo que un toque, y desde una marcada copia su marca. Al arrastrar solo cambian las casillas vacías, así que no se borra lo que ya has puesto.',
      'Los números se ponen grises al cumplirse y rojos si se superan. Una casilla llena más allá de una ✕ en el mismo termómetro se tiñe de rojo.',
    ],
  },
  examples: [
    ex(
      {
        grid: ['^ ^2 ^1 ^1', '^3 . . .', '^1 . . .'],
        lines: [['thermo', '1,1 3,1'], ['mercury', '1,1 3,1'], ['thermo', '1,2 3,2'], ['mercury', '1,2 1,2']],
        mark: 'ok',
      },
      'Two thermometers with their bulbs on the left. The top one is full, which gives its row 3 filled squares. The bottom one has only its bulb filled. The columns then count 2, 1 and 1.',
      'Dos termómetros con el bulbo a la izquierda. El de arriba está lleno, lo que da 3 casillas llenas en su fila. El de abajo solo tiene lleno el bulbo. Las columnas cuentan entonces 2, 1 y 1.',
    ),
    ex(
      { grid: ['. . . .'], lines: [['thermo', '0,0 3,0'], ['mercury-gap', '2,0 3,0']], mark: 'bad' },
      'Not allowed: the tip is filled but the bulb is empty. Mercury always starts at the bulb.',
      'No permitido: la punta está llena pero el bulbo está vacío. El mercurio siempre empieza en el bulbo.',
    ),
  ],
  tips: {
    en: [
      'A filled square fills everything between it and the bulb. An empty square empties everything between it and the tip.',
      'A row or column with a 0 is all empty; one whose number equals its length is all filled. Once a line has all its filled squares, put a ✕ in the rest; when the squares still open are exactly the ones it needs, fill them all.',
      'A tip can only be filled if its whole thermometer is, and a bulb can only be empty if its whole thermometer is.',
      'When a line needs only a few filled squares, look at its bulbs first; when it needs nearly all of them, look at which tips can stay empty.',
      'Easy puzzles have longer thermometers and never need more than these tips. Medium ones may now and then need you to try a square both ways and keep the one that doesn’t break a row or column count. Hard ones give almost nothing to start from and ask for that again and again.',
    ],
    es: [
      'Una casilla llena obliga a llenar todo lo que hay entre ella y el bulbo. Una vacía obliga a vaciar todo lo que hay entre ella y la punta.',
      'Una fila o columna con un 0 está toda vacía; si su número iguala su longitud, está toda llena. Cuando una línea ya tiene todas sus casillas llenas, pon ✕ en las demás; cuando las que quedan libres son justo las que faltan, llénalas todas.',
      'Una punta solo puede estar llena si lo está todo su termómetro, y un bulbo solo puede estar vacío si lo está todo su termómetro.',
      'Cuando una línea necesita pocas casillas llenas, mira primero sus bulbos; cuando las necesita casi todas, mira qué puntas pueden quedar vacías.',
      'Los fáciles tienen termómetros más largos y nunca piden más que estos consejos. Los medios pueden pedirte alguna vez que pruebes una casilla de las dos maneras y te quedes con la que no rompe la cuenta de ninguna fila o columna. Los difíciles casi no dan por dónde empezar y lo piden una y otra vez.',
    ],
  },
};
