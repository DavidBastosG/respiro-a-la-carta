import { ex, type RawGuide } from '../../core/guideKit';

/** The rules sheet for this game, in English and Spanish. */
export const guide: RawGuide = {
  aim: { en: 'Each number counts the shaded squares in its 3×3 block, its own included if shaded.', es: 'Cada número cuenta las sombreadas de su bloque de 3×3, y la suya si lo está.' },
  goal: {
    en: 'Shade squares so that every number matches the shaded squares around it.',
    es: 'Sombrea casillas para que cada número coincida con las casillas sombreadas a su alrededor.',
  },
  rules: {
    en: [
      'A number counts the shaded squares in the 3×3 block centred on it: its eight neighbours and its own square.',
      'On an edge the block only has 6 squares, and in a corner only 4.',
      'A numbered square can be shaded or not, just like any other.',
      'Squares without a number can be either. The puzzle is solved when every number is right.',
    ],
    es: [
      'Un número cuenta las casillas sombreadas del bloque de 3×3 centrado en él: sus ocho vecinas y su propia casilla.',
      'En un borde el bloque solo tiene 6 casillas, y en una esquina solo 4.',
      'Una casilla con número puede sombrearse o no, como cualquier otra.',
      'Las casillas sin número pueden ser de cualquier tipo. El puzzle está resuelto cuando todos los números se cumplen.',
    ],
  },
  controls: {
    en: [
      'Tap to cycle: shaded → dot → empty. A dot is your own mark for a square you know is not shaded.',
      'Drag to fill several squares: from an empty one it puts what a tap would, and from a marked one it copies its mark. A drag only fills empty squares, so what you have already put stays.',
      'A number turns grey when it is right and every square in its block is shaded or dotted. It turns red when it can no longer be met.',
    ],
    es: [
      'Toca para alternar: sombreada → punto → vacía. El punto es tu propia marca para una casilla que sabes que no se sombrea.',
      'Arrastra para rellenar varias casillas: desde una vacía pone lo mismo que un toque, y desde una marcada copia su marca. Al arrastrar solo cambian las casillas vacías, así que no se borra lo que ya has puesto.',
      'Un número se pone gris cuando es correcto y todas las casillas de su bloque están sombreadas o tienen punto. Se pone rojo cuando ya no puede cumplirse.',
    ],
  },
  examples: [
    ex(
      { grid: ['#3 # :dot', '# 4 :dot', ':dot :dot #'], mark: 'ok' },
      'The 4 in the middle counts all nine squares: four of them are shaded. The 3 in the corner only counts the four squares of its corner, and three are shaded, including its own.',
      'El 4 del centro cuenta las nueve casillas: cuatro están sombreadas. El 3 de la esquina solo cuenta las cuatro casillas de su esquina, y tres están sombreadas, incluida la suya.',
    ),
    ex(
      ['#4 # .', '# # .', '. . .'],
      'A 4 in a corner fills its whole block, and so does a 6 on an edge or a 9 anywhere. A 0 does the opposite: dot its whole block, its own square included.',
      'Un 4 en una esquina llena todo su bloque, igual que un 6 en un borde o un 9 en cualquier sitio. Un 0 hace lo contrario: pon punto en todo su bloque, incluida su propia casilla.',
    ),
  ],
  tips: {
    en: [
      'Start with the numbers that decide a whole block: 0 and 9, 6 on an edge, 4 in a corner.',
      'When a number already has all its shaded squares, dot the rest of its block. When it needs every remaining square, shade them all.',
      'Compare two numbers side by side. Their blocks overlap, so the difference between them comes from the squares only one of them covers.',
      'Easy puzzles need only the first two tips. Medium ones sometimes need more, and Hard ones get stuck again and again: compare neighbouring numbers, or picture a square shaded and see whether some number can no longer come out right.',
    ],
    es: [
      'Empieza por los números que deciden un bloque entero: 0 y 9, 6 en un borde, 4 en una esquina.',
      'Cuando un número ya tiene todas sus casillas sombreadas, pon punto en el resto de su bloque. Cuando necesita todas las que quedan, sombréalas todas.',
      'Compara dos números contiguos. Sus bloques se solapan, así que la diferencia entre ellos viene de las casillas que solo cubre uno de los dos.',
      'Los puzzles fáciles solo necesitan los dos primeros consejos. Los medios a veces piden algo más, y los difíciles se atascan una y otra vez: compara números vecinos, o imagina una casilla sombreada y mira si algún número deja de cuadrar.',
    ],
  },
};
