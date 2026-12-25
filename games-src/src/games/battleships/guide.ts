import { ex, type RawGuide } from '../../core/guideKit';

/** The rules sheet for this game, in English and Spanish. */
export const guide: RawGuide = {
  aim: { en: 'Find the whole fleet. Ships never touch.', es: 'Encuentra la flota entera. Los barcos no se tocan.' },
  goal: {
    en: 'Work out where every ship of the fleet is. There is no shooting: you mark the water and the ships yourself.',
    es: 'Deduce dónde está cada barco de la flota. Aquí no se dispara: tú marcas el agua y los barcos.',
  },
  rules: {
    en: [
      'The fleet is shown under the board. Ships are straight lines of 1 to 4 squares (1 to 3 on the smallest grid), placed across or down.',
      'Ships never touch each other, not even diagonally.',
      'The numbers beside the grid tell how many squares of each row and column are part of a ship.',
      'Some squares are revealed from the start: a rounded end, a square middle piece, a round one-square boat or water. They never change: a rounded end is always an end. They have a grey background.',
    ],
    es: [
      'La flota se muestra bajo el tablero. Los barcos son líneas rectas de 1 a 4 casillas (de 1 a 3 en la cuadrícula más pequeña), en horizontal o en vertical.',
      'Los barcos nunca se tocan, ni siquiera en diagonal.',
      'Los números junto a la cuadrícula indican cuántas casillas de cada fila y columna son parte de un barco.',
      'Algunas casillas están reveladas desde el principio: un extremo redondeado, una pieza central cuadrada, un barco redondo de una casilla o agua. Nunca cambian: un extremo redondeado es siempre un extremo. Se distinguen por su fondo gris.',
    ],
  },
  controls: {
    en: [
      'Tap a square to cycle: water → ship → empty. Drag to fill several squares: from an empty one it puts what a tap would, and from a marked one it copies its mark. A drag only fills empty squares, so what you have already put stays.',
      'When you mark a ship square, the app fills in water on its four diagonals. You can switch this off in New → Settings (“Auto-fill water diagonal to ships”). Around revealed pieces, you add it yourself.',
      'When you remove a ship square, the water the app put for it goes too.',
      'A ship in the fleet list fades once you have drawn it and closed it in with water. Ships that touch or bend turn red, and so does a square that doesn’t fit a revealed piece, a ship longer than any in the fleet, and a size in the list that you have closed off too many times.',
    ],
    es: [
      'Toca una casilla para alternar: agua → barco → vacía. Arrastra para rellenar varias casillas: desde una vacía pone lo mismo que un toque, y desde una marcada copia su marca. Al arrastrar solo cambian las casillas vacías, así que no se borra lo que ya has puesto.',
      'Cuando marcas una casilla de barco, la app pone agua en sus cuatro diagonales. Puedes desactivarlo en Nuevo → Ajustes («Poner agua automáticamente en las diagonales de los barcos»). Alrededor de las piezas reveladas la pones tú.',
      'Al quitar una casilla de barco se va también el agua que la app puso por ella.',
      'Un barco de la lista de la flota se atenúa cuando lo has dibujado y rodeado de agua. Los barcos que se tocan o se doblan se ponen rojos, igual que una casilla que no encaja con una pieza revelada, un barco más largo que cualquiera de la flota y un tamaño de la lista que has cerrado demasiadas veces.',
    ],
  },
  examples: [
    ex(
      {
        grid: ['^ ^1 ^1 ^1 ^1', '^3 :shipl :ship :shipr :water', '^0 :water :water :water :water', '^1 :water :water :water :ship1', '^0 :water :water :water :water'],
        mark: 'ok',
      },
      'A solved 4×4 with a ship of three and a boat of one. Each number counts the ship squares in its row or column, and the two ships don’t touch, not even at a corner.',
      'Un 4×4 resuelto con un barco de tres y uno de una casilla. Cada número cuenta las casillas de barco de su fila o columna, y los dos barcos no se tocan, ni siquiera por una esquina.',
    ),
  ],
  tips: {
    en: [
      'A row or column with a 0 is all water. Fill the rest of a line with water as soon as it has all its ship squares.',
      'If a line needs as many ship squares as it has free squares, they are all ship.',
      'A rounded end tells you which way its ship continues: the next square that way is ship, and the squares around the end are water.',
      'Place the biggest ship first: there are few places with enough room for it.',
      'Easy puzzles reveal parts of ships, and the counts and shapes are enough. Medium ones reveal fewer squares and may make you check which ships are still missing. Hard ones reveal nothing but water, and you keep having to ask which ships of the fleet are still missing.',
    ],
    es: [
      'Una fila o columna con un 0 es toda agua. Llena de agua el resto de una línea en cuanto tenga todas sus casillas de barco.',
      'Si una línea necesita tantas casillas de barco como casillas libres tiene, todas son barco.',
      'Un extremo redondeado indica hacia dónde continúa su barco: la siguiente casilla en esa dirección es barco, y las que rodean el extremo son agua.',
      'Coloca primero el barco más grande: hay pocos sitios con espacio suficiente para él.',
      'Los puzzles fáciles muestran partes de barcos, y bastan los números y las formas. Los medios muestran menos casillas y a veces hay que mirar qué barcos faltan. Los difíciles solo muestran agua, y hay que preguntarse una y otra vez qué barcos de la flota faltan todavía.',
    ],
  },
};
