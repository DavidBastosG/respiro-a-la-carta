/** Each game's own Spanish text lives beside it, in `src/games/<game>/es.ts`. */
const GAMES = import.meta.glob<Record<string, string>>('../games/*/es.ts', { eager: true, import: 'es' });

/** Spanish for the app itself and for text more than one game uses, keyed by the English source string. */
const SHARED: Record<string, string> = {
  // App shell
  'Logic Puzzles': 'Puzzles de lógica',
  'Endless puzzles, and every one of them can be solved.': 'Puzzles infinitos, y todos tienen solución.',
  'Logic puzzle games. Every puzzle can be solved without guessing.':
    'Juegos de puzzles de lógica. Todos se pueden resolver sin adivinar.',
  '{sum} in {n}': '{sum} en {n}',
  'This square only goes up to {n}.': 'Esta casilla solo llega hasta el {n}.',
  'Install app': 'Instalar app',
  'Share with friends': 'Comparte con amigos',
  'What’s new': 'Novedades',
  'Version {version}': 'Versión {version}',
  'Free and open source.': 'Gratis y de código abierto.',
  'View the code on GitHub': 'Ver el código en GitHub',
  'Contributions, bug reports and ideas are welcome.': 'Se agradecen contribuciones, reportes de errores e ideas.',
  'Every game and its rules, on the web': 'Todos los juegos y sus reglas, en la web',
  'Install Logic Puzzles': 'Instalar Puzzles de lógica',
  'Link copied!': '¡Enlace copiado!',
  'Play free logic puzzles with me!': '¡Juega conmigo a puzzles de lógica gratis!',
  'This page is open inside another app, which can’t install it. Open it in Safari first:':
    'Esta página está abierta dentro de otra app, que no puede instalarla. Ábrela primero en Safari:',
  'This page is open inside another app, which can’t install it. Open it in Chrome first:':
    'Esta página está abierta dentro de otra app, que no puede instalarla. Ábrela primero en Chrome:',
  'Tap the menu (⋯ or ⋮), usually in a top corner.':
    'Toca el menú (⋯ o ⋮), normalmente en una esquina superior.',
  'Choose “Open in Safari” or “Open in browser”.':
    'Elige «Abrir en Safari» o «Abrir en el navegador».',
  'Choose “Open in Chrome” or “Open in browser”.':
    'Elige «Abrir en Chrome» o «Abrir en el navegador».',
  'There, tap “Install app” again.':
    'Allí, vuelve a tocar «Instalar app».',
  'Scroll down the list and tap “Add to Home Screen”.':
    'Desliza la lista hacia abajo y toca «Añadir a pantalla de inicio».',
  'Tap “Add” in the top corner.':
    'Toca «Añadir» en la esquina superior.',
  'Tap “Install” or “Add” to confirm.':
    'Toca «Instalar» o «Añadir» para confirmar.',
  'Tap the Share button at the right end of the address bar (a square with an arrow pointing up).':
    'Toca el botón Compartir, a la derecha de la barra de direcciones (un cuadrado con una flecha hacia arriba).',
  'If your browser doesn’t show these options, open this page in Safari.':
    'Si tu navegador no muestra estas opciones, abre esta página en Safari.',
  'Open the browser menu (☰ or ⋯) and tap “Share”.':
    'Abre el menú del navegador (☰ o ⋯) y toca «Compartir».',
  'Tap the Share button (a square with an arrow pointing up). It’s in the bar at the bottom of the screen, or at the top on iPad. If you don’t see it, tap ⋯ first, then “Share”.':
    'Toca el botón Compartir (un cuadrado con una flecha hacia arriba). Está en la barra inferior de la pantalla, o arriba en el iPad. Si no lo ves, toca primero ⋯ y luego «Compartir».',
  'Tap the menu (☰) in the bottom corner.':
    'Toca el menú (☰) en la esquina inferior.',
  'Tap “Add to” (or “Add page to”), then “Home screen”.':
    'Toca «Añadir a» (o «Añadir página a») y luego «Pantalla de inicio».',
  'Tap the menu (⋮) next to the address bar.':
    'Toca el menú (⋮) junto a la barra de direcciones.',
  'Tap “Add app to Home screen” (or “Install”).':
    'Toca «Añadir aplicación a la pantalla de inicio» (o «Instalar»).',
  'Tap the menu (⋮) in the top corner of the browser.':
    'Toca el menú (⋮) en la esquina superior del navegador.',
  'Tap “Add to Home screen” (or “Install app”).':
    'Toca «Añadir a pantalla de inicio» (o «Instalar aplicación»).',
  'Firefox can’t install apps on most computers. Open this page in Chrome or Edge and press “Install app” there.':
    'Firefox no puede instalar apps en la mayoría de ordenadores. Abre esta página en Chrome o Edge y pulsa allí «Instalar app».',
  'In the menu bar at the top of the screen, open “File”.':
    'En la barra de menús, en la parte superior de la pantalla, abre «Archivo».',
  'Choose “Add to Dock”.':
    'Elige «Añadir al Dock».',
  'Click “Add”.':
    'Haz clic en «Añadir».',
  'Click the install icon at the right end of the address bar.':
    'Haz clic en el icono de instalar, a la derecha de la barra de direcciones.',
  'If it isn’t there, open the menu (⋯), then “Apps”, then “Install this site as an app”.':
    'Si no está, abre el menú (⋯), luego «Aplicaciones» y luego «Instalar este sitio como una aplicación».',
  'If it isn’t there, open the browser menu (⋮), then “Cast, save, and share”, then “Install page as app”.':
    'Si no está, abre el menú del navegador (⋮), luego «Enviar, guardar y compartir» y luego «Instalar página como aplicación».',
  'Click “Install”.':
    'Haz clic en «Instalar».',
  'The app then appears on your home screen, opens full-screen and works offline.':
    'La app aparecerá en tu pantalla de inicio, se abre a pantalla completa y funciona sin conexión.',
  'Copy link':
    'Copiar enlace',
  'Language': 'Idioma',
  'Rules': 'Reglas',
  'All games': 'Todos los juegos',
  'Continue': 'Continuar',
  'In progress': 'En curso',
  'Undo': 'Deshacer',
  'Check': 'Comprobar',
  'New': 'Nuevo',
  'Add {game} to favourites': 'Añadir {game} a favoritos',
  'Remove {game} from favourites': 'Quitar {game} de favoritos',
  'Creating puzzle…': 'Creando puzzle…',
  "Couldn't create a puzzle.": 'No se pudo crear el puzzle.',
  'Try again': 'Reintentar',
  '{n} mistake found': '{n} error encontrado',
  '{n} mistakes found': '{n} errores encontrados',
  'It’s complete, but something doesn’t fit. Try Check.': 'Está completo, pero algo no cuadra. Prueba Comprobar.',
  'The loop is closed, but something doesn’t fit. Try Check.': 'El bucle está cerrado, pero algo no cuadra. Prueba Comprobar.',
  'Tap a square first.': 'Toca primero una casilla.',
  'That number is given and can’t change.': 'Ese número viene dado y no se puede cambiar.',
  'This square has a number. Erase it to add notes.': 'Esta casilla ya tiene un número. Bórralo para anotar.',
  'No mistakes so far ✓': 'Sin errores por ahora ✓',
  'Solved in {time} 🎉': '¡Resuelto en {time}! 🎉',
  ' · New best!': ' · ¡Nuevo récord!',
  ' · Best {time}': ' · Mejor {time}',
  'Next puzzle': 'Siguiente puzzle',
  '💥 Boom!': '💥 ¡Boom!',
  'Step back': 'Volver un paso atrás',
  'Retry board': 'Reintentar tablero',
  'New puzzle': 'Nuevo puzzle',
  'Restart this puzzle': 'Reiniciar este puzzle',
  'Puzzle type': 'Tipo de puzzle',
  'Settings': 'Ajustes',
  'How to play': 'Cómo jugar',
  'Close': 'Cerrar',
  'Abandon this puzzle and start a new one?': '¿Abandonar este puzzle y empezar uno nuevo?',
  'Clear the board and start this puzzle over?': '¿Borrar el tablero y empezar este puzzle de nuevo?',
  'Rules & how to play': 'Reglas y cómo jugar',
  'Choose a game to learn how to play it.': 'Elige un juego para aprender a jugarlo.',
  'All rules': 'Todas las reglas',
  'Goal': 'Objetivo',
  'Rules of the game': 'Reglas del juego',
  'Controls': 'Controles',
  'Example': 'Ejemplo',
  'Examples': 'Ejemplos',
  'Tips': 'Consejos',
  'Easy': 'Fácil',
  'Medium': 'Media',
  'Hard': 'Difícil',
  'Size': 'Tamaño',
  'Difficulty': 'Dificultad',

  // Shared controls
  'Number pad': 'Teclado numérico',
  'Erase': 'Borrar',
  'Notes': 'Notas',
  'Tool': 'Herramienta',
  'Row {r}, column {c}': 'Fila {r}, columna {c}',

  // Words more than one game uses
  'empty': 'vacía',
  'filled': 'rellena',
  ', given': ', dada',
  'mark': 'marca',
  'sum': 'suma',
  'given': 'dada',
  'notes {list}': 'notas {list}',
  'left': 'la izquierda',
  'right': 'la derecha',
  'above': 'arriba',
  'below': 'abajo',
  'shaded': 'sombreada',
  'island': 'isla',
  'number {n}': 'número {n}',
  'bulb': 'bombilla',
  'lit': 'iluminada',
  'Tap: shade → dot → clear. Drag to paint.': 'Toca: sombrear → punto → borrar. Arrastra para pintar.',
  'Tap: shade → dot → clear. Drag to add dots.': 'Toca: sombrear → punto → borrar. Arrastra para poner puntos.',
  'unshaded': 'sin sombrear',
  ' and ': ' y ',
  'yes': 'sí',
  'no': 'no',
  'circle': 'círculo',
  'Daily challenge': 'Retaté',
  'Daily': 'Retaté',
  'Daily #{n}': 'Retaté #{n}',
  'Daily challenge #{n} · {game}': 'Retaté #{n} · {game}',
  'Can you beat me?': '¿Me ganas?',
  'Play': 'Jugar',
  'Options': 'Opciones',
  'no hints': 'sin pistas',
  '{n} check': '{n} comprobación',
  '{n} checks': '{n} comprobaciones',
  'A new one tomorrow.': 'Mañana, uno nuevo.',
  'More puzzles': 'Más puzzles',
  'Share result': 'Compartir resultado',
  'Copied!': '¡Copiado!',
  'Copy': 'Copiar',
  'Send…': 'Enviar…',
  'QR code': 'Código QR',
  'Scan the code with another phone’s camera to open the app.': 'Escanea el código con la cámara de otro móvil para abrir la app.',
  'Scan the code with another phone’s camera to play today’s challenge.':
    'Escanea el código con la cámara de otro móvil para jugar el reto de hoy.',
};

/** Every Spanish translation, keyed by the English source string. */
export const ES: Record<string, string> = Object.assign({}, ...Object.values(GAMES), SHARED);
