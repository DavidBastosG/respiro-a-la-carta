import { ex, type RawGuide } from '../../core/guideKit';

/** The rules sheet for this game, in English and Spanish. */
export const guide: RawGuide = {
  aim: { en: 'One tent beside each tree, not diagonally. Tents never touch.', es: 'Una tienda junto a cada árbol, no en diagonal. Las tiendas no se tocan.' },
  goal: {
    en: 'Pitch a tent next to every tree without any two tents touching.',
    es: 'Planta una tienda junto a cada árbol sin que dos tiendas se toquen.',
  },
  rules: {
    en: [
      'Every tree has its own tent in a square next to it: above, below, left or right, not diagonal.',
      'There are exactly as many tents as trees, and each tent belongs to one tree only. A tree may also have another tree’s tent beside it.',
      'Tents never touch each other, not even diagonally.',
      'The numbers outside the grid tell how many tents are in each row and column.',
    ],
    es: [
      'Cada árbol tiene su propia tienda en una casilla contigua: arriba, abajo, a la izquierda o a la derecha, no en diagonal.',
      'Hay exactamente tantas tiendas como árboles, y cada tienda pertenece a un solo árbol. Un árbol puede tener al lado también la tienda de otro.',
      'Las tiendas nunca se tocan, ni siquiera en diagonal.',
      'Los números fuera de la cuadrícula indican cuántas tiendas hay en cada fila y columna.',
    ],
  },
  controls: {
    en: [
      'Tap a square to cycle: tent → grass → empty. Grass (a dot) is your own mark for a square you know has no tent.',
      'Drag to put grass on several squares. Only empty squares change, so what you have already put stays.',
      'When you pitch a tent, the app adds fainter grass on every empty square around it, diagonals included. Tapping one of those pitches a tent straight away. You can switch this off in New → Settings (“Auto-grass the squares around a tent”).',
      'Numbers turn grey when satisfied and red when exceeded. Tents that touch are tinted red. So are a tent with no tree beside it, and a tree surrounded by grass with no room for its tent.',
    ],
    es: [
      'Toca una casilla para alternar: tienda → hierba → vacía. La hierba (un punto) es tu propia marca para una casilla que sabes que no tiene tienda.',
      'Arrastra para poner hierba en varias casillas. Solo cambian las vacías, así que no se borra lo que ya has puesto.',
      'Al plantar una tienda, la app pone hierba más tenue en cada casilla vacía que la rodea, diagonales incluidas. Si tocas una de esas, planta una tienda directamente. Puedes desactivarlo en Nuevo → Ajustes («Poner hierba automática alrededor de las tiendas»).',
      'Los números se ponen grises al cumplirse y rojos si se superan. Las tiendas que se tocan se tiñen de rojo. También una tienda sin árbol al lado y un árbol rodeado de hierba, sin sitio para su tienda.',
    ],
  },
  examples: [
    ex(
      { grid: ['^ ^1 ^0 ^1', '^1 ⛺ 🌲 :dot', '^0 :dot :dot :dot', '^1 :dot 🌲 ⛺'], mark: 'ok' },
      'A solved 3×3. Each tree has a tent beside it, the two tents don’t touch, and every number matches the tents in its row or column.',
      'Un 3×3 resuelto. Cada árbol tiene una tienda al lado, las dos tiendas no se tocan, y cada número coincide con las tiendas de su fila o columna.',
    ),
    ex(
      { grid: ['⛺ 🌲 ⛺ 🌲'], mark: 'ok' },
      'Allowed: the first tree has two tents beside it, but each tent belongs to a different tree.',
      'Permitido: el primer árbol tiene dos tiendas al lado, pero cada tienda es de un árbol distinto.',
    ),
    ex(
      { grid: ['🌲 !⛺ .', '. 🌲 !⛺'], mark: 'bad' },
      'Not allowed: each tent is beside its tree, but the two tents touch at a corner.',
      'No permitido: cada tienda está junto a su árbol, pero las dos tiendas se tocan por una esquina.',
    ),
  ],
  tips: {
    en: [
      'A square with no tree beside it can never hold a tent: mark it as grass.',
      'Once a row or column has all its tents, the rest is grass (with a 0, all of it). If the tents it still needs equal its free squares, they are all tents.',
      'A tree with only one free neighbour gets its tent there.',
      'Once a tent is placed, the squares around it are ruled out: see if a nearby tree has only one spot left.',
      'Easy puzzles give away most squares at the start and need only the tips above. Medium ones need one more idea once, and Hard ones more than once: when a tree has two squares left for its tent, a square that touches both of them can’t hold a tent.',
    ],
    es: [
      'Una casilla sin árbol al lado nunca puede tener tienda: márcala como hierba.',
      'Cuando una fila o columna ya tiene todas sus tiendas, el resto es hierba (con un 0, toda entera). Si las tiendas que le faltan son tantas como sus casillas libres, todas son tiendas.',
      'Un árbol con una sola vecina libre pone su tienda ahí.',
      'Al plantar una tienda, las casillas que la rodean quedan descartadas: mira si a algún árbol cercano le queda un solo sitio.',
      'Los puzzles fáciles regalan casi todas las casillas al principio y solo necesitan los consejos anteriores. Los medios piden una idea más una vez, y los difíciles más de una vez: cuando a un árbol le quedan dos casillas para su tienda, una casilla que toque a las dos no puede tener tienda.',
    ],
  },
};
