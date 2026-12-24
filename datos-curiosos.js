/* =====================================================================
 * RESPIRO A LA CARTA — ¿Té sabías esta? (Banco de datos curiosos reales)
 * ---------------------------------------------------------------------
 * Muestra el `funFact` diario de la edición cuando existe y, como
 * respaldo o para el botón «Ver otro dato», rota por este banco curado
 * de cifras y curiosidades verificadas pensadas para despertar curiosidad
 * al primer sorbo de café.
 * ===================================================================== */
(function () {
  'use strict';

  const FALLBACK_FACTS = [
    {
      category: 'Mundo en directo',
      emoji: '👶',
      stat: '~4 bebés',
      headline: 'Cada segundo nacen unos 4 bebés en el planeta (y mueren unas 2 personas)',
      text: 'Según estimaciones demográficas de la ONU, cada día vienen al mundo alrededor de 360.000–380.000 personas y fallecen cerca de 165.000–175.000. Mientras has tardado tres segundos en leer este titular, el planeta ha sumado unas seis vidas nuevas netas.',
      analogy: 'Es como si cada día apareciera una ciudad nueva del tamaño de Córdoba o Valladolid.'
    },
    {
      category: 'Animales asombrosos',
      emoji: '🐕',
      stat: '×10.000 – ×100.000',
      headline: 'El olfato de un perro es entre 10.000 y 100.000 veces más sensible que el tuyo',
      text: 'Nosotros tenemos unos 5 o 6 millones de receptores olfativos; un perro puede superar los 200 o 300 millones, y además dedica una proporción mucho mayor de su cerebro a procesar olores.',
      analogy: 'Si tú notas una cucharadita de azúcar en un café, un perro podría detectar esa misma cucharadita disuelta en dos piscinas olímpicas.'
    },
    {
      category: 'Animales asombrosos',
      emoji: '🦇',
      stat: '120 dB',
      headline: 'Los murciélagos «gritan» tan fuerte como un avión al despegar, pero tú no lo oyes',
      text: 'Para guiarse en la oscuridad lanzan ultrasonidos altísimos que chocan contra insectos u obstáculos y vuelven como eco (ecolocalización). Emiten por encima de nuestra capacidad auditiva y, para no quedarse sordos con su propio eco, apagan brevemente un músculo del oído justo al emitir cada chasquido.',
      analogy: 'Es como si una moto llevara un altavoz a todo volumen en un idioma tan agudo que a ti solo te llegara el silencio.'
    },
    {
      category: 'Cuerpo humano',
      emoji: '❤️',
      stat: '100.000 veces',
      headline: 'Tu corazón late unas 100.000 veces al día sin pedirte ni una pausa',
      text: 'En cada jornada bombea cerca de 7.000–7.500 litros de sangre a través de tu cuerpo. A lo largo de una vida media de unos 80 años, supera fácilmente los 2.500 millones de latidos.',
      analogy: 'Es energía suficiente cada día para llenar unos 35–40 depósitos grandes de coche.'
    },
    {
      category: 'Animales asombrosos',
      emoji: '🐙',
      stat: '3 corazones',
      headline: 'Un pulpo tiene 3 corazones, sangre azul y un «minicerebro» en cada brazo',
      text: 'Dos corazones envían sangre a las branquias y el tercero al resto del cuerpo (y se detiene brevemente cuando nada, por eso prefieren caminar por el fondo). Su sangre es azul porque usa cobre en vez de hierro para transportar oxígeno.',
      analogy: 'Casi como llevar un pequeño sistema nervioso independiente en cada uno de sus ocho tentáculos.'
    },
    {
      category: 'Espacio y Tierra',
      emoji: '☀️',
      stat: '8 min 20 s',
      headline: 'Cuando miras la luz del Sol, en realidad estás mirando al pasado',
      text: 'El Sol está a unos 150 millones de kilómetros de nosotros. Aunque la luz viaja a casi 300.000 kilómetros por segundo, necesita 8 minutos y 20 segundos en llegar a tus ojos.',
      analogy: 'Si el Sol se apagara ahora mismo, tardaríamos más de ocho minutos en enterarnos aquí en la Tierra.'
    },
    {
      category: 'Historia insólita',
      emoji: '🏺',
      stat: '+3.000 años',
      headline: 'La miel natural prácticamente no caduca: se ha hallado miel comestible en tumbas egipcias',
      text: 'Gracias a su poquísima agua, su alta acidez y pequeñas cantidades de peróxido de hidrógeno, las bacterias y hongos no pueden multiplicarse dentro de un tarro de miel pura bien cerrado.',
      analogy: 'El único truco para conservarla casi eternamente es que no le entre humedad ni cucharas mojadas.'
    },
    {
      category: 'Espacio y Tierra',
      emoji: '🪐',
      stat: '1 día > 1 año',
      headline: 'En Venus, un solo día dura más que todo un año completo',
      text: 'Venus tarda unos 243 días terrestres en girar una vez sobre sí mismo, pero solo 225 días terrestres en dar la vuelta entera al Sol. Además, gira al revés que la mayoría de planetas: allí el Sol sale por el oeste.',
      analogy: 'Imagina celebrar tu cumpleaños antes de que haya terminado el martes.'
    },
    {
      category: 'Cuerpo humano',
      emoji: '🩸',
      stat: '~96.000 km',
      headline: 'Si pusieras todos tus vasos sanguíneos en fila, darían más de dos vueltas a la Tierra',
      text: 'Sumando arterias, venas y capilares microscópicos de una persona adulta se alcanzan casi 96.000 kilómetros de conductos internos (la circunferencia de la Tierra ronda los 40.000 km).',
      analogy: 'Una autopista invisible más larga que ir y volver de Madrid a Sídney casi tres veces.'
    },
    {
      category: 'Historia insólita',
      emoji: '⏳',
      stat: '~2.500 años',
      headline: 'Cleopatra vivió más cerca en el tiempo de tu móvil que de la Gran Pirámide de Giza',
      text: 'La Gran Pirámide se construyó hacia el 2560 a. C. y Cleopatra nació en el 69 a. C. (unos 2.490 años después). Entre Cleopatra y la llegada del primer iPhone en 2007 pasaron unos 2.075 años.',
      analogy: 'A veces «antiguo» nos parece todo junto, pero el antiguo Egipto duró tanto que tuvo su propia historia antigua.'
    },
    {
      category: 'Animales asombrosos',
      emoji: '🦈',
      stat: '400 millones',
      headline: 'Los tiburones existen desde antes de que aparecieran los primeros árboles',
      text: 'Hay fósiles de tiburones con más de 400 millones de años, mientras que los primeros árboles aparecieron hace unos 350 millones (y los dinosaurios mucho más tarde, hace unos 230 millones).',
      analogy: 'Son uno de los diseños evolutivos más eficaces que ha inventado la Tierra: llevan aquí antes que los bosques.'
    },
    {
      category: 'Espacio y Tierra',
      emoji: '⚡',
      stat: '×5 veces',
      headline: 'Un rayo calienta el aire unas 5 veces más que la superficie del Sol',
      text: 'En una fracción de segundo, el canal de un rayo puede superar los 25.000–30.000 °C, mientras que la superficie visible del Sol ronda los 5.500 °C. Esa expansión violentísima del aire es precisamente lo que escuchamos como trueno.',
      analogy: 'El trueno es literalmente el «portazo» que da el aire al calentarse de golpe.'
    },
    {
      category: 'Animales asombrosos',
      emoji: '🐦',
      stat: '50–80 / seg',
      headline: 'El colibrí bate las alas hasta 80 veces por segundo y es la única ave capaz de volar hacia atrás',
      text: 'Sus articulaciones le permiten dibujar un ocho en el aire con las alas, sosteniendo el vuelo como un helicóptero en miniatura. Para mantener ese ritmo, su corazón supera los 1.000 latidos por minuto en pleno vuelo.',
      analogy: 'Si fuera un humano, tendría que comer el equivalente a decenas de pizzas diarias solo para no quedarse sin gasolina.'
    },
    {
      category: 'Mundo en directo',
      emoji: '🌍',
      stat: '16 amaneceres',
      headline: 'Los astronautas de la Estación Espacial ven 16 amaneceres y 16 atardeceres cada día',
      text: 'La Estación Espacial Internacional orbita la Tierra a unos 28.000 km/h, completando una vuelta entera aproximadamente cada 90 minutos.',
      analogy: 'Casi como darle la vuelta al mundo durante lo que dura un partido de tenis o una película corta.'
    },
    {
      category: 'Animales asombrosos',
      emoji: '🐬',
      stat: '½ cerebro',
      headline: 'Los delfines duermen con la mitad del cerebro despierta y un ojo abierto',
      text: 'Como son mamíferos y necesitan subir a respirar de forma consciente, no pueden apagarse del todo bajo el agua. Así que alternan: descansa un hemisferio mientras el otro vigila depredadores y recuerda salir a tomar aire.',
      analogy: 'Un sistema de turnos literal dentro de su propia cabeza.'
    },
    {
      category: 'Ciencia cotidiana',
      emoji: '🌧️',
      stat: 'Petricor',
      headline: 'El olor a tierra mojada antes o después de llover tiene nombre y se produce al estallar microburbujas',
      text: 'Cuando una gota golpea suelo seco, atrapa diminutas burbujas de aire que suben y liberan aceites vegetales y una sustancia llamada geosmina producida por bacterias del suelo. Nuestra nariz es extraordinariamente sensible a ella.',
      analogy: 'Es como si el suelo destapara millones de frascos microscópicos de perfume natural con la primera tormenta.'
    },
    {
      category: 'Cuerpo humano',
      emoji: '🦴',
      stat: '×4 veces',
      headline: 'Tus huesos, a igualdad de peso, son más resistentes que el hormigón',
      text: 'El hueso humano combina una estructura mineral dura con fibras flexibles de colágeno, lo que lo hace ligerísimo y muy difícil de romper comparado con materiales rígidos de construcción.',
      analogy: 'No es una piedra maciza: se parece más a un puente moderno con vigas huecas diseñadas para ahorrar peso.'
    },
    {
      category: 'Espacio y Tierra',
      emoji: '🌌',
      stat: '1.300 Tierras',
      headline: 'Dentro de Júpiter cabrían más de 1.300 planetas Tierra',
      text: 'Júpiter es el gigante del sistema solar: tiene más del doble de masa que todos los demás planetas juntos. Sin embargo, gira rapidísimo sobre sí mismo y un día allí dura menos de 10 horas.',
      analogy: 'Si la Tierra fuera una uva, Júpiter sería más grande que una pelota de playa.'
    },
    {
      category: 'Animales asombrosos',
      emoji: '🐘',
      stat: '0 saltos',
      headline: 'Los elefantes son los únicos mamíferos terrestres que no pueden saltar, pero «escuchan» con las patas',
      text: 'Su peso y la anatomía de sus huesos y articulaciones les impiden despegar las cuatro patas del suelo a la vez. A cambio, captan vibraciones muy graves a través de las almohadillas de los pies para comunicarse a kilómetros de distancia.',
      analogy: 'Como sentir un mensaje de texto en forma de vibración directamente en el suelo.'
    },
    {
      category: 'Ciencia cotidiana',
      emoji: '🍌',
      stat: '0,1 µSv',
      headline: 'Los plátanos son ligeramente radiactivos (pero tendrías que comer millones para notar daño)',
      text: 'Contienen potasio, un mineral esencial para tus músculos y corazón, y una fracción minúscula de ese potasio es un isótopo natural llamado potasio-40. La dosis es tan diminuta que los científicos la usan en broma como unidad para explicar lo inofensivas que son ciertas radiaciones.',
      analogy: 'Un solo vuelo largo en avión te expone a mucha más radiación cósmica que comer cientos de plátanos.'
    },
    {
      category: 'Cuerpo humano',
      emoji: '👁️',
      stat: '15–20 / min',
      headline: 'Pestañeas unas 15.000 a 20.000 veces al día (y frente a una pantalla lo haces casi la mitad)',
      text: 'Cada parpadeo dura apenas una décima de segundo, pero mantiene la córnea limpia e hidratada. Cuando fijamos la vista en el móvil o el ordenador, la frecuencia cae mucho y por eso notamos los ojos secos o cansados.',
      analogy: 'Son los limpiaparabrisas más rápidos y silenciosos que existen.'
    },
    {
      category: 'Animales asombrosos',
      emoji: '🐋',
      stat: '180 kg',
      headline: 'El corazón de una ballena azul pesa tanto como un ciclomotor y late solo 4–8 veces al minuto bajo el agua',
      text: 'Cuando se sumerge a gran profundidad, su pulso baja todavía más para ahorrar oxígeno. La ballena azul es el animal más grande que ha existido jamás en la Tierra, incluso más grande que los mayores dinosaurios.',
      analogy: 'Sus arterias principales son tan anchas que un niño pequeño podría arrastrarse por dentro.'
    },
    {
      category: 'Espacio y Tierra',
      emoji: '🌊',
      stat: '11 km',
      headline: 'La Fosa de las Marianas es más profunda que la altura del Everest',
      text: 'En el punto más hondo del océano Pacífico (el abismo Challenger), la profundidad ronda los 10.900 metros. Si hundieras allí el Everest (8.849 m), todavía quedarían más de dos kilómetros de agua por encima de su cima.',
      analogy: 'Y aun con esa presión aplastante y oscuridad total, viven allí peces y pequeños crustáceos.'
    },
    {
      category: 'Cuerpo humano',
      emoji: '🧠',
      stat: '20 % energía',
      headline: 'Tu cerebro pesa solo el 2 % de tu cuerpo, pero consume cerca del 20 % de toda tu energía',
      text: 'Incluso cuando estás en el sofá descansando o durmiendo, mantiene activas miles de millones de conexiones eléctricas regulando respiración, memoria y pensamientos.',
      analogy: 'Es el aparato que menos espacio ocupa en la casa y el que más sube la factura de la luz.'
    },
    {
      category: 'Animales asombrosos',
      emoji: '🐆',
      stat: '3 segundos',
      headline: 'El guepardo acelera de 0 a 100 km/h más rápido que la mayoría de deportivos',
      text: 'En apenas unos 3 segundos alcanza esa velocidad gracias a su columna ultra flexible (funciona como un muelle) y garras semirretráctiles que hacen de tacos de atletismo. Eso sí, solo aguanta ese esprint unos 20–30 segundos.',
      analogy: 'Es un velocista nato, no un corredor de maratón.'
    },
    {
      category: 'Ciencia cotidiana',
      emoji: '🧊',
      stat: 'Flota',
      headline: 'El hielo flota en el agua (casi ningún otro sólido hace eso) y gracias a ello existe vida en los lagos',
      text: 'Casi todos los líquidos se encogen y se hunden al congelarse, pero las moléculas de agua se ordenan formando huecos hexagonales y ocupan más espacio. Así, el hielo se queda arriba como una manta aislante y evita que mares y ríos se congelen por completo desde el fondo.',
      analogy: 'Una «rareza» química del agua que salvó la evolución de los peces y de toda la vida terrestre.'
    },
    {
      category: 'Historia insólita',
      emoji: '🖨️',
      stat: '400 años',
      headline: 'La imprenta, el telégrafo o internet cambiaron el mundo, pero el «emoji» moderno nació en Japón en 1999',
      text: 'Shigetaka Kurita diseñó los primeros 176 iconos pixelados de apenas 12×12 píxeles para una operadora móvil japonesa, inspirándose en el manga y los pictogramas del tiempo. Hoy existen más de 3.700.',
      analogy: 'Un puñado de 12×12 puntitos acabó convirtiéndose en el primer idioma visual universal del planeta.'
    },
    {
      category: 'Espacio y Tierra',
      emoji: '🌕',
      stat: 'Millones de años',
      headline: 'Las huellas que dejaron los astronautas en la Luna siguen prácticamente intactas',
      text: 'En la Luna no hay viento, lluvia ni atmósfera que erosione el polvo lunar. A menos que caiga un micrometeorito exactamente encima, una pisada allí dura millones de años.',
      analogy: 'Como si la arena de la playa no tuviera nunca mareas ni brisa.'
    },
    {
      category: 'Mundo en directo',
      emoji: '🐝',
      stat: '1 / 12 cucharadita',
      headline: 'Una sola abeja obrera fabrica apenas una duodécima parte de una cucharadita de miel en toda su vida',
      text: 'Para conseguir un bote de medio kilo, las abejas de una colmena visitan alrededor de dos millones de flores y recorren una distancia equivalente a dar dos vueltas a la Tierra.',
      analogy: 'La próxima vez que eches miel a la tostada, recuerda que estás probando el trabajo de cientos de vidas.'
    },
    {
      category: 'Cuerpo humano',
      emoji: '😋',
      stat: 'Cada 3–5 días',
      headline: 'El revestimiento de tu estómago se renueva entero cada pocos días para no digerirse a sí mismo',
      text: 'El ácido del estómago es tan fuerte que disolvería muchos metales finos. Por eso las células de la pared interna producen una capa protectora constante y se reemplazan continuamente.',
      analogy: 'Es como cambiar el forro de un horno mientras sigue encendido a toda potencia.'
    },
    {
      category: 'Animales asombrosos',
      emoji: '🦒',
      stat: '7 vértebras',
      headline: 'Una jirafa y tú tenéis exactamente el mismo número de vértebras en el cuello: siete',
      text: 'La diferencia no es la cantidad, sino el tamaño: cada vértebra cervical de una jirafa puede medir alrededor de 25 centímetros.',
      analogy: 'Exactamente las mismas piezas de Lego, pero versión gigante.'
    },
    {
      category: 'Ciencia cotidiana',
      emoji: '🎵',
      stat: '50 % +',
      headline: 'Cuando escuchas una canción que te pone los pelos de punta, tu cerebro libera dopamina como con algo delicioso',
      text: 'El escalofrío musical (llamado «frisson») ocurre sobre todo ante giros inesperados de armonía o voz que rompen suavemente lo que el cerebro esperaba oír. No todas las personas lo sienten igual de a menudo.',
      analogy: 'Tu mente aplaude en silencio cuando una melodía le sorprende bien.'
    },
    {
      category: 'Espacio y Tierra',
      emoji: '🌲',
      stat: '3 billones',
      headline: 'En la Tierra hay más árboles que estrellas en toda la Vía Láctea',
      text: 'Un estudio publicado en Nature estimó alrededor de 3 billones de árboles en el planeta (unos 370 por cada ser humano), mientras que las estimaciones habituales de estrellas en nuestra galaxia van de 100.000 a 400.000 millones.',
      analogy: 'Hay casi diez árboles por cada estrella que existe en toda la Vía Láctea.'
    },
    {
      category: 'Cuerpo humano',
      emoji: '🧬',
      stat: '99,9 %',
      headline: 'Compartes el 99,9 % de tu ADN con cualquier persona desconocida que te cruces por la calle',
      text: 'Toda la variedad de rostros, alturas, voces y personalidades humanas cabe dentro de ese diminuto 0,1 % restante del genoma.',
      analogy: 'Somos casi la misma receta con un puñado minúsculo de especias distintas.'
    },
    {
      category: 'Animales asombrosos',
      emoji: '🐧',
      stat: 'Pie a pie',
      headline: 'Los pingüinos emperador se abrazan en turnos rotativos para aguantar -40 °C en la Antártida',
      text: 'Se juntan miles en una piña compacta donde los que están fuera pasan frío extremo y, poco a poco, se mueven hacia el centro calentito para que los de dentro salgan a proteger a los demás.',
      analogy: 'La coreografía de equipo más inteligente del polo sur.'
    },
    {
      category: 'Mundo en directo',
      emoji: '☕',
      stat: '+2.000 millones',
      headline: 'Cada día se beben más de 2.000 millones de tazas de café en todo el mundo',
      text: 'Solo el agua (y en algunos países el té) superan al café en volumen diario. La planta del café se descubrió, según la leyenda, en Etiopía hace más de mil años cuando un pastor vio a sus cabras saltar sin parar tras mordisquear sus frutos rojos.',
      analogy: 'Es el botón global de «encendido» de cada mañana.'
    }
  ];

  let currentIdx = 0;
  let activeFact = null;
  let containerEl = null;
  let onBackFn = null;
  let dailyEditionFact = null;

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function hashDateSeed(dateIso) {
    const s = String(dateIso || new Date().toISOString().slice(0, 10));
    let h = 0;
    for (let i = 0; i < s.length; i++) {
      h = (h * 31 + s.charCodeAt(i)) >>> 0;
    }
    return h;
  }

  function getInitialFact(dateIso, editionFact) {
    if (editionFact && typeof editionFact === 'object' && editionFact.headline && editionFact.text) {
      return {
        category: editionFact.category || 'Dato del día',
        emoji: editionFact.emoji || '💡',
        stat: editionFact.stat || '¿Té sabías esta?',
        headline: editionFact.headline,
        text: editionFact.text,
        analogy: editionFact.analogy || '',
        isDaily: true
      };
    }
    currentIdx = hashDateSeed(dateIso) % FALLBACK_FACTS.length;
    return Object.assign({}, FALLBACK_FACTS[currentIdx], { isDaily: true });
  }

  function nextFact() {
    currentIdx = (currentIdx + 1) % FALLBACK_FACTS.length;
    activeFact = Object.assign({}, FALLBACK_FACTS[currentIdx], { isDaily: false });
    render();
  }

  function prevFact() {
    currentIdx = (currentIdx - 1 + FALLBACK_FACTS.length) % FALLBACK_FACTS.length;
    activeFact = Object.assign({}, FALLBACK_FACTS[currentIdx], { isDaily: false });
    render();
  }

  function backToDaily() {
    activeFact = getInitialFact(window.__RESPIRO_EDITION_DATE_ISO || '', dailyEditionFact);
    render();
  }

  function render() {
    if (!containerEl || !activeFact) return;
    containerEl.innerHTML = `
      <div class="facts-shell rounded-3xl border p-5 sm:p-8 shadow-sm space-y-6 fade-in">
        <header class="text-center pb-5 border-b" style="border-color: var(--fact-border);">
          <div class="flex items-center justify-center gap-2 text-[11px] font-bold uppercase tracking-[0.22em] mb-2" style="color: var(--fact-muted);">
            <span>💡</span>
            <span>Píldora de curiosidad matinal</span>
            <span>✨</span>
          </div>
          <h2 class="font-display text-3xl sm:text-4xl font-black tracking-tight" style="color: var(--fact-ink);">
            ¿<em class="facts-te" style="color: var(--fact-accent);">Té</em> sabías esta?
          </h2>
          <p class="mt-2 text-xs sm:text-sm max-w-xl mx-auto" style="color: var(--fact-muted);">
            Una cifra o curiosidad real cada día para hacer «clic» con el primer café.
          </p>
        </header>

        <article class="facts-card max-w-2xl mx-auto rounded-2xl border p-6 sm:p-8 space-y-5 text-center shadow-sm">
          <div class="flex flex-wrap items-center justify-center gap-2">
            <span class="px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider facts-pill">
              ${escapeHtml(activeFact.emoji)} ${escapeHtml(activeFact.category)}
            </span>
            ${activeFact.isDaily ? `
              <span class="px-3 py-1 rounded-full text-[11px] font-bold facts-pill-solid">
                ★ Dato de hoy
              </span>
            ` : `
              <span class="px-3 py-1 rounded-full text-[11px] font-semibold border" style="border-color: var(--fact-border); color: var(--fact-muted);">
                Curiosidad #${currentIdx + 1} de ${FALLBACK_FACTS.length}
              </span>
            `}
          </div>

          <div class="py-3">
            <div class="font-display text-4xl sm:text-6xl font-black tracking-tight leading-none" style="color: var(--fact-accent);">
              ${escapeHtml(activeFact.stat)}
            </div>
          </div>

          <h3 class="font-display text-xl sm:text-2xl font-bold leading-snug" style="color: var(--fact-ink);">
            ${escapeHtml(activeFact.headline)}
          </h3>

          <p class="text-sm sm:text-[15.5px] leading-[1.78] text-left sm:text-center opacity-95" style="color: var(--fact-ink);">
            ${escapeHtml(activeFact.text)}
          </p>

          ${activeFact.analogy ? `
            <div class="facts-soft rounded-xl border p-4 text-left text-xs sm:text-sm leading-relaxed" style="border-color: var(--fact-border); color: var(--fact-ink);">
              <strong style="color: var(--fact-accent);">Para imaginártelo:</strong> ${escapeHtml(activeFact.analogy)}
            </div>
          ` : ''}

          <div class="pt-3 flex flex-wrap items-center justify-center gap-2.5">
            <button type="button" id="facts-prev-btn" class="px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold cursor-pointer hover:opacity-85 transition-all" style="border-color: var(--fact-border); color: var(--fact-ink);">
              ← Anterior
            </button>
            <button type="button" id="facts-next-btn" class="facts-primary-btn px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold cursor-pointer transition-all shadow-sm">
              ↻ Ver otro dato
            </button>
            ${!activeFact.isDaily ? `
              <button type="button" id="facts-daily-btn" class="px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold cursor-pointer hover:opacity-85 transition-all" style="border-color: var(--fact-border); color: var(--fact-accent);">
                ★ Volver al de hoy
              </button>
            ` : ''}
          </div>
        </article>

        <div class="max-w-2xl mx-auto flex justify-center">
          ${typeof onBackFn === 'function'
            ? `<button type="button" id="facts-back-paper-btn" class="px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold cursor-pointer hover:opacity-85 transition-all theme-card">← Volver al periódico</button>`
            : ''}
        </div>
      </div>
    `;

    const nextBtn = containerEl.querySelector('#facts-next-btn');
    if (nextBtn) nextBtn.addEventListener('click', nextFact);
    const prevBtn = containerEl.querySelector('#facts-prev-btn');
    if (prevBtn) prevBtn.addEventListener('click', prevFact);
    const dailyBtn = containerEl.querySelector('#facts-daily-btn');
    if (dailyBtn) dailyBtn.addEventListener('click', backToDaily);
    const backBtn = containerEl.querySelector('#facts-back-paper-btn');
    if (backBtn && typeof onBackFn === 'function') backBtn.addEventListener('click', onBackFn);
  }

  window.RespiroDatosCuriosos = {
    mount(container, onBack, dateIso, editionFact) {
      containerEl = container;
      onBackFn = typeof onBack === 'function' ? onBack : null;
      dailyEditionFact = editionFact || null;
      window.__RESPIRO_EDITION_DATE_ISO = dateIso || '';
      activeFact = getInitialFact(dateIso, editionFact);
      render();
    },
    open(dateIso, editionFact) {
      if (!containerEl) return;
      if (editionFact !== undefined) dailyEditionFact = editionFact || null;
      if (dateIso) window.__RESPIRO_EDITION_DATE_ISO = dateIso;
      if (!activeFact) activeFact = getInitialFact(window.__RESPIRO_EDITION_DATE_ISO, dailyEditionFact);
      render();
    },
    getCount() {
      return FALLBACK_FACTS.length;
    }
  };
})();
