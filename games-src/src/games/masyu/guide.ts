import { ex, type RawGuide } from '../../core/guideKit';

/** The rules sheet for this game, in English and Spanish. */
export const guide: RawGuide = {
  aim: { en: 'One loop through every pearl: turn on black, go straight on white.', es: 'Un solo bucle por todas las perlas: gira en negra, recto en blanca.' },
  goal: {
    en: 'Draw a single closed loop that passes through every pearl.',
    es: 'Dibuja un único bucle cerrado que pase por todas las perlas.',
  },
  rules: {
    en: [
      'The loop moves horizontally or vertically from the centre of a square to the centre of the next, never crossing itself or branching.',
      'Black pearl: the loop turns on the pearl, and then goes straight through the next square on both sides.',
      'White pearl: the loop goes straight through the pearl, and turns in the square just before it, just after it, or both.',
      'The loop can use squares without a pearl, but it doesn’t have to visit them all.',
    ],
    es: [
      'El bucle se mueve en horizontal o vertical del centro de una casilla al centro de la siguiente, sin cruzarse ni ramificarse.',
      'Perla negra: el bucle gira en la perla, y después sigue recto por la casilla siguiente en ambos lados.',
      'Perla blanca: el bucle pasa recto por la perla, y gira en la casilla justo anterior, en la justo posterior o en ambas.',
      'El bucle puede pasar por casillas sin perla, pero no hace falta que pase por todas.',
    ],
  },
  controls: {
    en: [
      'Drag from square to square to draw the loop or extend a line; drag along a line you drew earlier to erase it.',
      'Tap the gap between two squares to cycle: line → ✕ → empty. A ✕ is your own mark for a gap the loop doesn’t use.',
      'A pearl gets a red outline when the loop breaks its rule, and a dot with more than two lines turns red.',
    ],
    es: [
      'Arrastra de casilla en casilla para dibujar el bucle o alargar una línea; si repasas una línea ya dibujada, la borras.',
      'Toca el hueco entre dos casillas para alternar: línea → ✕ → vacío. La ✕ es tu propia marca para un hueco que el bucle no usa.',
      'Una perla recibe un contorno rojo cuando el bucle incumple su regla, y un punto con más de dos líneas se pone rojo.',
    ],
  },
  examples: [
    ex(
      { grid: [':black . .', '. . .', '. . :white', '. . .'], board: 'centres', lines: [['loop', '0,0 2,0 2,3 0,3 0,0']], mark: 'ok' },
      'The loop turns on the black pearl and leaves it straight in both directions. It runs straight through the white pearl and turns in the very next square.',
      'El bucle gira en la perla negra y sale de ella recto en ambas direcciones. Atraviesa recto la perla blanca y gira en la casilla siguiente.',
    ),
    ex(
      { grid: ['!:black .', '. .', '. .'], board: 'centres', lines: [['loop', '0,0 1,0 1,2 0,2 0,0']], mark: 'bad' },
      'Not allowed: to the right of the black pearl the loop turns in the very next square. It has to go straight through that square first.',
      'No permitido: a la derecha de la perla negra el bucle gira en la casilla siguiente. Antes tiene que atravesar recto esa casilla.',
    ),
    ex(
      { grid: ['. . !:white . .'], board: 'centres', lines: [['loop', '0,0 4,0']], mark: 'bad' },
      'Not allowed: the line runs straight on through the squares on both sides of the white pearl. It has to turn in at least one of them.',
      'No permitido: la línea sigue recta por las casillas de ambos lados de la perla blanca. Tiene que girar en al menos una de ellas.',
    ),
  ],
  tips: {
    en: [
      'A black pearl on the edge or one square away from it must send a line away from the edge: it needs two squares of room on each side it uses.',
      'A white pearl on the edge runs along the edge.',
      'Two black pearls side by side can’t be joined to each other: both send a line outward, away from the other.',
      'Three or more white pearls in a row can’t be threaded by one straight line: the loop crosses each of them the other way.',
      'Mark gaps you know are unused with ✕, and watch out for small closed loops that leave pearls outside.',
      'Easy puzzles can be solved pearl by pearl, applying each one’s rule directly. Medium ones make you ask now and then, and Hard ones again and again, ‘what if the line went this way?’ and follow it until it breaks a rule.',
    ],
    es: [
      'Una perla negra en el borde o a una casilla de él debe enviar una línea alejándose del borde: necesita dos casillas de espacio en cada lado que usa.',
      'Una perla blanca en el borde va a lo largo del borde.',
      'Dos perlas negras juntas no pueden unirse entre sí: ambas envían una línea hacia fuera, alejándose de la otra.',
      'Tres o más perlas blancas seguidas no pueden ensartarse con una sola línea recta: el bucle cruza cada una en la otra dirección.',
      'Marca con ✕ los huecos que sabes que no se usan, y vigila los bucles pequeños cerrados que dejan perlas fuera.',
      'Los puzzles fáciles se resuelven perla a perla, aplicando directamente la regla de cada una. Los medios te obligan alguna vez, y los difíciles una y otra vez, a preguntarte «¿y si la línea fuera por aquí?» y seguirla hasta que rompa una regla.',
    ],
  },
};
