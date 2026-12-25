/** One thing a player would notice, in both languages. */
export interface Change {
  /** The day it shipped, as YYYY-MM-DD. */
  date: string;
  en: string;
  es: string;
}

/**
 * What's new, newest first: one short, plain sentence per change that a player would notice.
 * Fixes nobody would miss and work under the hood stay out. A newer date than the last one a
 * player has seen puts a dot on the menu's "What's new" link.
 */
export const CHANGES: Change[] = [
  {
    date: '2026-12-24',
    en: 'Sharing the app or your daily challenge result now shows a QR code, for friends who are right beside you.',
    es: 'Al compartir la app o el resultado del reto diario sale un código QR, para los amigos que tienes al lado.',
  },
  {
    date: '2026-12-24',
    en: 'The big Minesweeper board is now 9×12 instead of 9×16, with squares that are easier to tap on a small phone.',
    es: 'El tablero grande de Buscaminas es ahora de 9×12 en vez de 9×16, con casillas más fáciles de tocar en un móvil pequeño.',
  },
  {
    date: '2026-12-24',
    en: 'More broken rules turn red as you play, going back takes back a drag in more games, and the goals, rules and tips are clearer. Medium puzzles in Bridges, Fillomino, Kakuro and Kuromasu now sit better between Easy and Hard.',
    es: 'Más fallos se ponen rojos mientras juegas, volver atrás deshace el arrastre en más juegos, y los objetivos, normas y consejos son más claros. En Puentes, Fillomino, Kakuro y Kuromasu, Media queda mejor situada entre Fácil y Difícil.',
  },
  {
    date: '2026-12-24',
    en: 'Easier to play: a 5×5 Nonogram to start with, combinations in Killer Sudoku, bridges and dominoes by tapping, paths drawn as lines in Numberlink, and a step back in Minesweeper. The rules have more examples too.',
    es: 'Más cómodo de jugar: Nonograma de 5×5 para empezar, combinaciones en Sudoku Killer, puentes y dominós tocando, caminos dibujados con línea en Numberlink y volver un paso atrás en Buscaminas. Las normas traen además más ejemplos.',
  },
  {
    date: '2026-12-24',
    en: 'Clearer warnings: cages that don’t add up, broken Masyu pearls and squares that don’t fit a revealed ship turn red. Hint in Take Ten no longer leads you to a dead end when it can find a way out.',
    es: 'Avisos más claros: se ponen rojas las jaulas que no cuadran, las perlas de Masyu mal resueltas y las casillas que no encajan con un barco revelado. En Suma 10, Pista ya no te lleva a un atasco si encuentra salida.',
  },
  {
    date: '2026-12-24',
    en: 'Easier to learn: your first puzzle of each game is an Easy one, the goal is always on screen, and you are told when a full board is wrong.',
    es: 'Más fácil de aprender: tu primer puzzle de cada juego es fácil, el objetivo está siempre en pantalla y se te avisa si un tablero completo está mal.',
  },
  {
    date: '2026-12-24',
    en: 'Dragging only fills empty squares, so it no longer wipes what you had already put.',
    es: 'Al arrastrar solo se rellenan casillas vacías: ya no se borra lo que habías puesto.',
  },
  {
    date: '2026-12-19',
    en: 'Tents puts grass around every tent you pitch, like the ✕s in Queens. Settings can switch it off.',
    es: 'Tiendas pone hierba alrededor de cada tienda que plantas, como las ✕ de Reinas. Puedes desactivarlo en Ajustes.',
  },
  {
    date: '2026-12-15',
    en: 'Binairo marks broken rules as you play, including two identical rows or columns.',
    es: 'Binairo marca las reglas incumplidas mientras juegas, también dos filas o columnas iguales.',
  },
  {
    date: '2026-12-14',
    en: 'Daily challenge: every day a different game, the same puzzle for everyone, and a result to share with friends.',
    es: 'Reto diario: cada día un juego distinto, el mismo puzzle para todo el mundo y un resultado para compartir con tus amigos.',
  },
  {
    date: '2026-12-14',
    en: 'Every game has its own web page with its rules, good for sharing: find them all at the bottom of the menu.',
    es: 'Cada juego tiene su propia página web con sus reglas, ideal para compartir: están todas al final del menú.',
  },
  {
    date: '2026-12-11',
    en: 'Medium and Hard are told apart properly in 14 games: Medium always needs one idea more than Easy, and Hard is always hard.',
    es: 'Medio y Difícil se distinguen de verdad en 14 juegos: Medio siempre pide una idea más que Fácil, y Difícil siempre es difícil.',
  },
  {
    date: '2026-12-11',
    en: 'Norinori: dominoes can now lie across the border between two regions.',
    es: 'Norinori: las fichas ahora pueden quedar a caballo entre dos regiones.',
  },
  {
    date: '2026-12-11',
    en: 'Bigger boards on small phones: the notes button now sits beside the number pad.',
    es: 'Tableros más grandes en móviles pequeños: el botón de notas ahora está junto al teclado numérico.',
  },
  {
    date: '2026-12-11',
    en: 'The next puzzle is made while you play, so there is less waiting between puzzles.',
    es: 'El siguiente puzzle se prepara mientras juegas, así que se espera menos entre uno y otro.',
  },
  {
    date: '2026-12-11',
    en: 'Minesweeper: with a mouse, the right button places a flag.',
    es: 'Buscaminas: con ratón, el botón derecho pone una bandera.',
  },
  {
    date: '2026-12-10',
    en: 'Four new games: Shikaku, Suguru, Trail and Balance.',
    es: 'Cuatro juegos nuevos: Shikaku, Suguru, Sendero y Equilibrio.',
  },
  {
    date: '2026-12-10',
    en: 'A shorter menu: just icons and names, with the games you have in progress at the top.',
    es: 'Un menú más corto: solo iconos y nombres, con las partidas que tienes en curso arriba.',
  },
  {
    date: '2026-12-10',
    en: 'This list of what’s new, so you can see what has changed since your last visit.',
    es: 'Esta lista de novedades, para que veas qué ha cambiado desde tu última visita.',
  },
  {
    date: '2026-12-10',
    en: 'KenKen is now called Calcudoku. The game is the same.',
    es: 'KenKen ahora se llama Calcudoku. El juego es el mismo.',
  },
  {
    date: '2026-12-08',
    en: 'Every game now has Easy, Medium and Hard levels.',
    es: 'Todos los juegos tienen ahora niveles Fácil, Media y Difícil.',
  },
  {
    date: '2026-12-05',
    en: 'Alibi: the rooms are named on the board and the victim has a name.',
    es: 'Coartada: las habitaciones tienen su nombre en el tablero y la víctima tiene nombre.',
  },
  {
    date: '2026-12-03',
    en: 'Times under a minute show tenths of a second.',
    es: 'Los tiempos de menos de un minuto muestran décimas de segundo.',
  },
  {
    date: '2026-11-18',
    en: 'New game: Logic Grid, a clue puzzle of who has what.',
    es: 'Nuevo juego: Cuadro lógico, un puzzle de pistas sobre quién tiene qué.',
  },
  {
    date: '2026-11-18',
    en: 'Number games can be played with a keyboard.',
    es: 'Los juegos de números se pueden jugar con teclado.',
  },
  {
    date: '2026-11-17',
    en: 'New game: Alibi, a deduction game where you find the culprit.',
    es: 'Nuevo juego: Coartada, un juego de deducción en el que encuentras al culpable.',
  },
  {
    date: '2026-11-14',
    en: 'New game: Take Ten, a number-pairing game.',
    es: 'Nuevo juego: Suma 10, un juego de emparejar números.',
  },
];

/** The date of the newest change. */
export const latestChange = (): string => CHANGES[0].date;
