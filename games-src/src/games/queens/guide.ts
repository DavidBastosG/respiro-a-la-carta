import { ex, type RawGuide } from '../../core/guideKit';

/** The rules sheet for this game, in English and Spanish. */
export const guide: RawGuide = {
  aim: { en: 'One queen per row, column and color. They can’t touch.', es: 'Una reina por fila, columna y color. No pueden tocarse.' },
  goal: {
    en: 'Place queens so that every row, column and colored region has exactly one.',
    es: 'Coloca reinas de modo que cada fila, columna y región de color tenga exactamente una.',
  },
  rules: {
    en: ['Exactly one queen in each row.', 'Exactly one queen in each column.', 'Exactly one queen in each colored region.', 'Queens can’t touch each other, not even diagonally. Further apart on a diagonal is fine.'],
    es: ['Exactamente una reina en cada fila.', 'Exactamente una reina en cada columna.', 'Exactamente una reina en cada región de color.', 'Las reinas no pueden tocarse, ni siquiera en diagonal. Más separadas en una diagonal sí se puede.'],
  },
  controls: {
    en: [
      'Tap a square to cycle: ✕ (no queen here) → queen → empty.',
      'Drag to put ✕ on several squares; a drag that starts on a ✕ of your own erases them instead. A drag stays in the row or column where it starts.',
      'When you place a queen, the app adds a fainter ✕ on every square it rules out. Tapping one of those places a queen straight away. You can switch this off in New → Settings (“Auto-✕ cells ruled out by queens”).',
      'Queens that break a rule turn red.',
      'If the colors are hard to tell apart, turn on “Region patterns” in New → Settings.',
    ],
    es: [
      'Toca una casilla para alternar: ✕ (aquí no hay reina) → reina → vacía.',
      'Arrastra para poner ✕ en varias casillas; si empiezas sobre una ✕ tuya, las borra. El arrastre se queda en la fila o columna donde empieza.',
      'Al colocar una reina, la app pone una ✕ más tenue en cada casilla que descarta. Si tocas una de esas, pone una reina directamente. Puedes desactivarlo en Nuevo → Ajustes («Poner ✕ automático en casillas descartadas por reinas»).',
      'Las reinas que incumplen una regla se ponen rojas.',
      'Si te cuesta distinguir los colores, activa «Patrones de región» en Nuevo → Ajustes.',
    ],
  },
  examples: [
    ex(
      { grid: ['. ♛ . .', '. . . ♛', '♛ . . .', '. . ♛ .'], regions: ['a a a b', 'a c b b', 'c c c d', 'c d d d'], mark: 'ok' },
      'A solved 4×4: one queen in every row, every column and every colored region, and no two queens touch.',
      'Un 4×4 resuelto: una reina en cada fila, cada columna y cada región de color, y ninguna toca a otra.',
    ),
    ex(
      { grid: ['!♛ . .', '. !♛ .'], regions: ['a a b', 'a b b'], mark: 'bad' },
      'Not allowed: these queens are in different rows, columns and regions, but they touch at a corner.',
      'No permitido: estas reinas están en filas, columnas y regiones distintas, pero se tocan por una esquina.',
    ),
    ex(
      { grid: ['. . :x :x', '. . . .'], regions: ['a a b b', 'c c c b'] },
      'The region at the top left lies entirely in the top row, so that row’s queen is somewhere inside it. Every other square of the row gets a ✕.',
      'La región de arriba a la izquierda está entera en la fila superior, así que la reina de esa fila está dentro de ella. Las demás casillas de la fila llevan ✕.',
    ),
  ],
  tips: {
    en: [
      'If a region’s free squares all lie in one row or column, that line’s queen is there: ✕ the rest of the line.',
      'It works the other way too: if a line’s free squares are all one color, that color’s queen is there: ✕ the rest of the region.',
      'If two regions together fit inside the same two rows (or columns), they use up the queens of both lines: ✕ every other square in them.',
      'The same goes for three regions in three lines, or four in four. It works the other way too: if the free squares of two rows (or columns) are of only two colors, those colors’ queens are there: ✕ the rest of both regions.',
      'The smallest regions have the fewest options: start there.',
      'A square can’t hold a queen if a queen there would leave some row, column or region with no free square.',
      'Easy puzzles need only the first two tips. Medium ones call for the others now and then. Hard ones have no tiny regions to start from and need them again and again.',
    ],
    es: [
      'Si las casillas libres de una región están todas en una fila o columna, la reina de esa línea está ahí: pon ✕ en el resto de la línea.',
      'También al revés: si las casillas libres de una fila o columna son todas del mismo color, la reina de ese color está ahí: pon ✕ en el resto de la región.',
      'Si dos regiones caben juntas en las mismas dos filas (o columnas), se quedan con las reinas de ambas líneas: pon ✕ en todas las demás casillas de ellas.',
      'Lo mismo vale con tres regiones en tres líneas, o cuatro en cuatro. Y al revés: si las casillas libres de dos filas (o columnas) son solo de dos colores, las reinas de esos colores están ahí: pon ✕ en el resto de esas dos regiones.',
      'Las regiones más pequeñas tienen menos opciones: empieza por ahí.',
      'Una casilla no puede tener reina si una reina ahí dejara alguna fila, columna o región sin casillas libres.',
      'Los puzzles fáciles solo necesitan los dos primeros consejos. Los medios piden los demás de vez en cuando. Los difíciles no tienen regiones diminutas por donde empezar y los necesitan una y otra vez.',
    ],
  },
};
