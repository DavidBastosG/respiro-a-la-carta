(function () {
  'use strict';

  const STORAGE_KEY = 'respiro_horroscopo_variations_v1';

  const BATTERY_TIERS = [
    {
      id: 'tier0',
      min: 0,
      max: 22,
      label: '0 % – 22 %',
      message: 'Alerta roja: hoy necesitas una taza de café bien cargado en vena y que el mundo baje el volumen.',
      options: [
        { signId: 'pis-crisis', text: 'Ganas de llorar o desborde emocional' },
        { signId: 'ge-minimos', text: 'Mente en blanco, bloqueo o cero fuerzas para hablar' },
        { signId: 'taur-menta', text: 'Me molestan las luces, los ruidos y cualquier estímulo' }
      ]
    },
    {
      id: 'tier1',
      min: 23,
      max: 46,
      label: '23 % – 46 %',
      message: 'Reserva crítica: te hace falta un café doble de supervivencia y cero interrupciones innecesarias.',
      options: [
        { signId: 'cance-lado', text: 'Agobio por mensajes pendientes, compromisos o planes' },
        { signId: 'escor-puas', text: 'Enfado, irritabilidad y paciencia bajo mínimos' },
        { signId: 'aries-gado', text: 'Estrés, prisa mental y sensación de mil frentes abiertos' }
      ]
    },
    {
      id: 'tier2',
      min: 47,
      max: 70,
      label: '47 % – 70 %',
      message: 'Modo ahorro: con un café corto vas tirando, pero racionando la energía.',
      options: [
        { signId: 'libra-me', text: 'Harta de sonreír, actuar y poner buena cara' },
        { signId: 'a-cuarto', text: 'Piloto automático: funciono, pero voy justa' },
        { signId: 'vir-go-home', text: 'Aguanto el tipo, pero solo pienso en llegar a casa' }
      ]
    },
    {
      id: 'tier3',
      min: 71,
      max: 100,
      label: '71 % – 100 %',
      message: 'En verde: hoy no necesitas cafeína extra, solo cuidado con no gastar todo el depósito de golpe.',
      options: [
        { signId: 'capri-calma', text: 'Paz absoluta y disfrute de estar a mi bola' },
        { signId: 'sagi-foco', text: 'Hiperfoco total enganchada a un tema o proyecto' },
        { signId: 'leo-foria', text: 'Subidón de energía y ganas de hacer mil cosas' }
      ]
    }
  ];

  const SENSORY_OPTIONS = [
    {
      id: 'high',
      text: 'Todo me retumba y me satura',
      title: 'Escudo sensorial prioritario',
      advice: 'Tu filtro sensorial está al límite: baja el brillo de pantallas al mínimo, ponte auriculares con cancelación o música neutra sin letra, evita luces cenitales directas y huye de sitios con eco o varias conversaciones cruzadas.'
    },
    {
      id: 'medium',
      text: 'Lo tolero un rato, pero me agota rápido',
      title: 'Exposición por turnos cortos',
      advice: 'Puedes aguantar bloques breves de ruido o gente, pero la factura llega de golpe. Intercala pausas de 3 a 5 minutos en un lugar silencioso (baño, pasillo tranquilo, coche o rincón sin gente) antes de notar el bajón.'
    },
    {
      id: 'low',
      text: 'Hoy llevo buen escudo y apenas me afecta',
      title: 'Buen blindaje, sin confiarse',
      advice: 'Hoy el entorno no te pincha tanto, así que aprovéchalo sin gastar el escudo en cosas innecesarias. Que hoy toleres mejor el ruido no significa que tengas que aceptar planes extra de última hora.'
    }
  ];

  const NEED_OPTIONS = [
    {
      id: 'isolate',
      text: 'Aislarme y que nadie me pida nada',
      title: 'Cierre de ventanilla temporal',
      advice: 'Hoy el mejor favor que puedes hacerte es declarar silencio administrativo. Silencia notificaciones no urgentes y no contestes mensajes que no arden.',
      script: '«Hoy voy con la batería bajo cero y necesito desconectar un rato; te respondo mañana con calma.»'
    },
    {
      id: 'release',
      text: 'Descargar tensión antes de explotar',
      title: 'Válvula de escape física',
      advice: 'Tu cuerpo lleva demasiada electricidad acumulada. Sacude manos y hombros con fuerza 15 segundos, camina 5 minutos a buen ritmo sin mirar el móvil o suelta la presión apretando y soltando los puños tres veces seguidas.',
      script: null
    },
    {
      id: 'minimum',
      text: 'Cumplir con lo mínimo sin sentir culpa',
      title: 'Modo servicios mínimos',
      advice: 'Elige hoy 1 o 2 tareas realmente imprescindibles y aparca todo lo accesorio para otro día. Cumplir con lo básico en un día bajo no es rendirse: es gestión inteligente de recursos.',
      script: '«Hoy solo llego a lo urgente; el resto lo dejo encarrilado para mañana.»'
    },
    {
      id: 'pace',
      text: 'Aprovechar el día sin pasarme de frenada',
      title: 'Ritmo sostenible sin resaca mañana',
      advice: 'Pon una hora de cierre real en el reloj antes de empezar. Disfruta la energía disponible dejando un 20 % de reserva para no despertarte mañana con resaca social o sensorial.',
      script: null
    }
  ];

  const SIGNS = [
    {
      id: 'pis-crisis',
      name: 'Pis-crisis',
      batteryRange: '0 % – 5 %',
      stateSummary: 'Llanto y desborde emocional.',
      coffeeVerdict: 'Receta recomendada: taza extra de café bien cargado y manta encima',
      element: 'Agua desbordada',
      regent: 'Neptuno en la glándula lacrimal',
      symbolSvg: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 10c4 5 4 23 0 28"/><path d="M34 10c-4 5-4 23 0 28"/><line x1="10" y1="24" x2="38" y2="24"/><path d="M24 12c-2.5 3.6-4 5.9-4 7.8a4 4 0 0 0 8 0c0-1.9-1.5-4.2-4-7.8Z"/></svg>',
      whatIsHappening: 'Cuando el depósito cae por debajo del 5 %, tu sistema nervioso ya no tiene margen para amortiguar ni el roce de una etiqueta de ropa ni una frase mal dicha. No es exageración ni debilidad: es la válvula de seguridad saltando después de haber aguantado demasiado tiempo haciendo malabares invisibles. En una mente neurodivergente, el llanto o el nudo en la garganta aparecen cuando la suma de estímulos, demandas sociales y cansancio supera toda la capacidad de procesamiento del día.',
      tipsSets: [
        [
          'Pospón cualquier conversación importante para mañana: hoy tu corteza prefrontal está cerrada por inventario.',
          'Reduce la entrada sensorial de golpe: luz cálida o apagada, ropa cómoda sin costuras molestas y cero audios de WhatsApp.',
          'Hidrátate con algo templado o agua fría a sorbos lentos; llorar deshidrata y empeora el dolor de cabeza.',
          'Si tienes que responder algo inevitable, usa mensajes de máximo una línea sin justificarte.'
        ],
        [
          'Cancela o aplaza todo lo que no sea estrictamente vital sin dar explicaciones de tres párrafos.',
          'Cambia el ruido ambiental por silencio total o un sonido constante y predecible que no pida atención.',
          'Aplica peso suave sobre piernas o pecho (una manta doblada o cojín) para ayudar al sistema nervioso a bajar revoluciones.',
          'No intentes analizar hoy por qué te sientes así: primero descansa el cuerpo, mañana ya pensarás.'
        ]
      ],
      forecasts: [
        'Las próximas horas traen riesgo alto de que alguien pregunte «¿estás bien?» con tono de pena y active el grifo automático. Refúgiate en respuestas monosilábicas y recuerda que a última hora de la tarde la presión empezará a ceder en cuanto cierres la puerta por dentro.',
        'Cuidado con abrir redes sociales o mensajes antiguos buscando distracciones: hoy cualquier notificación inocente puede parecer un ataque personal. La jornada mejora drásticamente en cuanto te quites los zapatos y dejes de rendir cuentas a nadie.',
        'Tu radar astral detecta posible emboscada de charla ligera en pasillos o ascensores. Esquívala mirando el móvil con cara de trámite urgente; esta noche la única obligación válida es existir en horizontal.'
      ],
      compatibility: 'Silencio absoluto, mascotas que no hablan o una serie ya vista mil veces.',
      enemy: 'El típico «pero si no es para tanto, anímate un poco».',
      permissions: [
        'Permiso oficial para llorar sin tener que redactar una tesis explicando el motivo.',
        'Permiso oficial para dejar todos los mensajes en «no leído» hasta que vuelva la cobertura humana.',
        'Permiso oficial para cenar lo más fácil que haya en la nevera sin ningún valor gourmet.'
      ]
    },
    {
      id: 'ge-minimos',
      name: 'Gé-mínimos',
      batteryRange: '6 % – 14 %',
      stateSummary: 'Apatía, bloqueo mental y shutdown.',
      coffeeVerdict: 'Receta recomendada: taza extra de café solo, doble y en silencio',
      element: 'Aire congelado',
      regent: 'Mercurio en huelga indefinida',
      symbolSvg: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 12h24"/><path d="M12 36h24"/><line x1="19" y1="12" x2="19" y2="36"/><line x1="29" y1="12" x2="29" y2="36"/><circle cx="24" cy="24" r="2.2"/></svg>',
      whatIsHappening: 'Lo que sientes no es pereza: es un shutdown en toda regla. Cuando el cerebro recibe demasiadas microdecisiones seguidas, activa el modo avión interno para evitar quemarse del todo. Por eso cuesta articular frases completas, elegir qué comer o recordar qué ibas a hacer hace diez segundos. La batería no está rota; simplemente ha entrado en modo protección de hardware.',
      tipsSets: [
        [
          'Elimina decisiones pequeñas: ponte la primera ropa cómoda que veas y repite comida conocida sin pensar menús.',
          'Si necesitas comunicarte y no te salen las palabras, manda un texto corto o un emoticono en lugar de forzar llamadas.',
          'Divide cualquier obligación pendiente en un único micro-paso de dos minutos (abrir el archivo, dejar la taza en el fregadero) y para.',
          'No luches contra la mente en blanco mirando fijamente una pantalla: cambia de postura y deja la vista descansar en un punto fijo.'
        ],
        [
          'Usa la regla del mínimo absoluto: qué única cosa necesita quedar hecha hoy para no complicarte mañana, y olvida el resto.',
          'Evita la multitarea a toda costa: una sola pestaña abierta y cero podcasts de fondo mientras intentas concentrarte.',
          'Date permiso para hablar despacio o responder «luego te digo» cuando te pidan opinión sobre algo complejo.',
          'Prioriza diez minutos de oscuridad o penumbra sin estímulos antes de retomar cualquier recado.'
        ]
      ],
      forecasts: [
        'Alguien intentará pedirte que elijas restaurante, fecha o plan entre cinco opciones diferentes, y tu cerebro responderá con pantalla azul. Di directamente «elige tú, hoy me da igual» y ahorra RAM mental hasta que llegue la hora de desconectar.',
        'Se prevén ráfagas de «¿qué te pasa, estás enfadada?» simplemente porque hoy tienes la cara en modo ahorro de energía. No gastes fuerzas actuando simpatía: la tregua llega en cuanto termines tu tramo obligatorio del día.',
        'Durante las próximas horas notarás la tentación de comprometerte a algo futuro solo para cerrar rápido una conversación. No prometas nada hoy: usa «lo miro mañana en el calendario» y sigue a lo tuyo.'
      ],
      compatibility: 'Personas que no exigen conversación ni esperan respuesta en menos de 24 horas.',
      enemy: 'Las preguntas abiertas tipo «¿y tú qué opinas de todo esto?».',
      permissions: [
        'Permiso oficial para funcionar al 10 % y contestar con monosílabos claros y educados.',
        'Permiso oficial para no ser ocurrente, rápida ni resolutiva durante el resto del día.',
        'Permiso oficial para quedarte mirando al techo diez minutos sin llamarlo «procrastinación».'
      ]
    },
    {
      id: 'taur-menta',
      name: 'Taur-menta',
      batteryRange: '15 % – 22 %',
      stateSummary: 'Sobrecarga sensorial por ruidos, luces y estímulos.',
      coffeeVerdict: 'Receta recomendada: taza extra de café largo con luz muy tenue',
      element: 'Tierra electrificada',
      regent: 'Urano en el fluorescente de la oficina',
      symbolSvg: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="24" cy="28" r="10"/><path d="M13 11c1.5 6 5.5 9 11 9s9.5-3 11-9"/><path d="M22 25l3-4-1 4h3l-3 4"/></svg>',
      whatIsHappening: 'Tu sistema sensorial tiene hoy todos los amplificadores al máximo y el filtro de ruido apagado. El zumbido de una nevera, un tono de notificación, la luz blanca del techo o alguien masticando cerca no te molestan por manía: tu cerebro está procesando cada detalle con la misma prioridad que una alarma de incendios. Esa saturación física consume la energía a velocidad récord.',
      tipsSets: [
        [
          'Ponte auriculares o tapones aunque no estés escuchando nada: bajar 15 decibelios el entorno devuelve media vida.',
          'Cambia luces blancas y pantallas brillantes por luz indirecta y modo oscuro en todos los dispositivos.',
          'Aléjate de zonas con corrientes de aire, olores intensos de comida o colonias y sitios donde hablen varias personas a la vez.',
          'Quítate cualquier prenda, reloj, pulsera o goma del pelo que te esté apretando más de la cuenta.'
        ],
        [
          'Si estás fuera de casa, busca cinco minutos de tregua en un espacio cerrado y tranquilo para resetear el oído y la vista.',
          'Pide que te escriban por texto lo importante en lugar de recibir audios largos o llamadas improvisadas.',
          'Evita lugares con pantallas parpadeantes o música de fondo alta aunque sea «solo un momento».',
          'Al llegar a casa, prioriza silencio, ducha templada y cero luces cenitales antes de hacer nada más.'
        ]
      ],
      forecasts: [
        'Los astros avisan de un alta probabilidad de toparte con alguien poniendo vídeos sin auriculares en transporte público o salas de espera. Lleva tus cascos a mano como amuleto sagrado; al cruzar tu puerta te espera el paraíso de la penumbra.',
        'Posible emboscada de foco LED apuntando directo a los ojos y conversación en estéreo a tu alrededor. Protégete sin pedir disculpas: en cuestión de horas estarás en tu territorio controlado y sin decibelios invasivos.',
        'Cuidado con intentar «aguantar un poco más» en un sitio ruidoso por compromiso: tu batería caerá en picado. Retírate a tiempo y la tarde volverá a ser respirable.'
      ],
      compatibility: 'Luz cálida de lámpara baja, auriculares puestos y silencio confortable.',
      enemy: 'Los fluorescentes que parpadean y las notas de voz de cuatro minutos.',
      permissions: [
        'Permiso oficial para llevar gafas de sol en interiores si la luz te está taladrando la cabeza.',
        'Permiso oficial para usar auriculares en modo burbuja sin tener que dar explicaciones.',
        'Permiso oficial para rechazar planes en sitios ruidosos aunque te digan «si es muy tranquilo».'
      ]
    },
    {
      id: 'cance-lado',
      name: 'Cance-lado',
      batteryRange: '23 % – 30 %',
      stateSummary: 'Agobio social por mensajes, planes o compromisos.',
      coffeeVerdict: 'Receta recomendada: café doble de supervivencia y modo avión selectivo',
      element: 'Agua en caparazón cerrado',
      regent: 'La Luna huyendo del doble check azul',
      symbolSvg: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="17" cy="20" r="5"/><path d="M17 15h17"/><circle cx="31" cy="28" r="5"/><path d="M31 33H14"/></svg>',
      whatIsHappening: 'Cada mensaje sin responder y cada «a ver cuándo nos vemos» pesan hoy como si fueran facturas atrasadas. Para un cerebro neurodivergente, mantener varios hilos sociales abiertos a la vez genera una deuda invisible constante: no es que no quieras a tu gente, es que cada interacción exige preparar tono, contexto y respuesta cuando ahora mismo no tienes saldo emocional para repartir.',
      tipsSets: [
        [
          'Elige solo un chat que sea realmente urgente y silencia o archiva temporalmente los grupos ruidosos.',
          'Aplica la regla de los 30 segundos: responde con claridad y sin excusas largas («Esta semana voy liada, lo vemos la próxima»).',
          'Di que no a cualquier plan espontáneo de última hora; proteger tu descanso también es cuidar tus relaciones.',
          'Saca de la vista la lista interminable de pendientes sociales y deja visible solo lo de hoy.'
        ],
        [
          'Desactiva previsualizaciones en pantalla bloqueada para que cada vibración no te saque de tu sitio.',
          'Recuerda que un mensaje recibido no es una citación judicial: tienes derecho a responder al día siguiente.',
          'Si ya tienes un compromiso cerrado y no puedes moverlo, recorta todo lo demás antes y después para llegar entera.',
          'Delega o agrupa respuestas en una franja concreta de diez minutos y luego cierra la app sin remordimientos.'
        ]
      ],
      forecasts: [
        'Se aproxima una oleada de «¿hacemos algo luego?» o mensajes de grupo intentando organizar un plan con dieciocho variantes. Contesta con un firme «hoy no me da la vida, pasadlo bien» y siente cómo se te destensan los hombros al instante.',
        'Tentación astral de decir que sí a un café la semana que viene solo por quitarte la culpa de encima hoy. Resiste: tu yo del futuro te agradecerá haber dejado la agenda en blanco hasta recuperar batería.',
        'Las próximas horas traen riesgo de abrir un mensaje por error y sentir la presión de responder al segundo. Respira, cierra el chat y contesta cuando tengas cabeza; la noche viene con tregua garantizada.'
      ],
      compatibility: 'Planes cancelados por la otra persona y mensajes que empiezan por «sin prisa, contesta cuando puedas».',
      enemy: 'Los «¿estás libre esta tarde?» enviados a las cinco de la tarde.',
      permissions: [
        'Permiso oficial para cancelar o mover un plan no esencial diciendo la verdad: «hoy necesito descansar».',
        'Permiso oficial para silenciar todos los grupos de WhatsApp durante 24 horas.',
        'Permiso oficial para no responder hoy a quien solo te escribe «hola» sin decir qué necesita.'
      ]
    },
    {
      id: 'escor-puas',
      name: 'Escor-púas',
      batteryRange: '31 % – 38 %',
      stateSummary: 'Enfado, irritabilidad y tolerancia bajo mínimos.',
      coffeeVerdict: 'Receta recomendada: café doble bien oscuro (y mantener distancia de seguridad)',
      element: 'Fuego bajo presión',
      regent: 'Plutón mirando mal al prójimo',
      symbolSvg: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 16v14"/><path d="M11 21c0-5 6-5 6 0v9"/><path d="M17 21c0-5 6-5 6 0v9c0 4 3 6 7 6h5"/><polyline points="31 32 36 36 31 40"/></svg>',
      whatIsHappening: 'Hoy tienes las púas fuera y la mecha a dos milímetros, y lo cierto es que suele haber una razón física detrás: cuando acumulas demasiada sobrecarga sin poder descargarla, el sistema nervioso convierte el agotamiento en rabia defensiva para apartar a la gente y recuperar espacio. No eres mala persona ni estás amargada; estás saturada y defendiendo tus fronteras como puedes.',
      tipsSets: [
        [
          'No redactes ni envíes ningún mensaje en caliente: escríbelo en notas si necesitas soltarlo y déjalo ahí hasta mañana.',
          'Crea distancia física inmediata respecto a quien te está sacando de quicio aunque sea saliendo cinco minutos a dar la vuelta.',
          'Libera la tensión muscular antes de hablar: suelta los dientes apretados, baja los hombros y exhala largo tres veces.',
          'Evita debates inútiles o intentar hacer entrar en razón a gente que hoy no va a escuchar.'
        ],
        [
          'Si notas que vas a contestar borde por agotamiento, avisa claro: «Hoy voy muy justa y prefiero hablarlo mañana».',
          'Descarga adrenalina con algo físico rápido: caminata a paso ligero, ordenar un cajón con energía o agua fría en las muñecas.',
          'Aléjate de noticias indignantes o comentarios absurdos en redes sociales que solo echan gasolina al enfado.',
          'No tomes decisiones drásticas hoy: espera a que baje la marea hormonal y sensorial.'
        ]
      ],
      forecasts: [
        'Los astros predicen que alguien te dará un consejo obvio que no has pedido o repetirá tres veces algo que ya habías entendido a la primera. Muerde la lengua mentalmente, cuenta hasta cuatro y recuerda que en unas horas podrás estar a solas sin aguantar a nadie.',
        'Alta probabilidad de que una puerta que chirría, una web lenta o una persona caminando en zigzag por mitad de la acera te parezcan un crimen internacional. No te pelees con el tráfico humano: pon música y ve directo a tu refugio.',
        'Cuidado con los mensajes pasivo-agresivos disfrazados de «era solo una broma». Hoy no estás para ironías ajenas; protege tu humor seco para ti y cierra el chiringuito en cuanto acabe la jornada.'
      ],
      compatibility: 'Personas directas que van al grano en diez segundos y no dan rodeos.',
      enemy: 'La gente que habla lento para no decir nada o camina en fila ocupando toda la acera.',
      permissions: [
        'Permiso oficial para estar de mal humor sin tener que disfrazarlo de amabilidad falsa.',
        'Permiso oficial para cortar una conversación innecesaria con un «ahora mismo no puedo atenderte».',
        'Permiso oficial para bufarte por dentro todo lo que haga falta hasta llegar a casa.'
      ]
    },
    {
      id: 'aries-gado',
      name: 'Aries-gado',
      batteryRange: '39 % – 46 %',
      stateSummary: 'Estrés, mente acelerada y mecha corta.',
      coffeeVerdict: 'Receta recomendada: café doble templado (baja dos marchas antes de beberlo)',
      element: 'Fuego disperso',
      regent: 'Marte con diecisiete pestañas abiertas',
      symbolSvg: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M24 38V20"/><path d="M24 20c0-7-10-9-12-3-1.5 4.5 3 8 6 8"/><path d="M24 20c0-7 10-9 12-3 1.5 4.5-3 8-6 8"/></svg>',
      whatIsHappening: 'Tu cabeza corre hoy a 180 por hora por una autopista llena de obras: sientes que todo es urgente, que llevas diez frentes abiertos a la vez y que cualquier pequeño imprevisto desbarata la torre entera. Ese estado de hipervigilancia hace que el cerebro trate un correo normal con la misma prisa que una emergencia real, quemando glucosa y paciencia a partes iguales.',
      tipsSets: [
        [
          'Vuelca todo lo que te da vueltas en una lista de papel de máximo 3 puntos reales para hoy; saca el ruido de la cabeza.',
          'Cierra pestañas, notificaciones y chats secundarios mientras haces una sola cosa durante bloques de 15 minutos.',
          'Baja físicamente la velocidad al caminar o teclear durante treinta segundos para avisar al sistema nervioso de que no hay incendio.',
          'Di «no entra hoy» a cualquier tarea nueva que alguien intente colarte sobre la marcha.'
        ],
        [
          'Ordena tus pendientes en dos montones: «Arde hoy» y «Puede esperar al jueves», sin término medio.',
          'Haz una pausa obligatoria de agua y respiración cada hora aunque creas que «pierdes tiempo».',
          'Evita hacer dos cosas importantes a la vez (como responder mensajes mientras escuchas a alguien): solo multiplica errores y estrés.',
          'Marca una hora fija de corte por la tarde para cerrar frentes y no llevarte la lista a la almohada.'
        ]
      ],
      forecasts: [
        'En las próximas horas alguien entrará con un «¿tienes un minutito?» que en realidad dura veinticinco. Corta de raíz diciendo que estás cerrando algo urgente y fija hora exacta; al caer la tarde la sensación de persecución irá remitiendo.',
        'Riesgo de querer resolver en diez minutos diez cosas distintas y terminar atascada en la más tonta. Elige una sola, táchala y date el respiro de ver bajar la pila antes de desconectar del todo.',
        'Cuidado con las promesas de «luego lo miro con calma» si sabes que tienes la agenda apretada. Di directamente cuándo podrás hacerlo y regálate una noche sin relojes.'
      ],
      compatibility: 'Listas claras, plazos concretos y gente que no cambia las reglas a mitad del partido.',
      enemy: 'El «esto es para ayer» enviado por alguien que lo lleva guardando tres semanas.',
      permissions: [
        'Permiso oficial para no llegar a todo hoy y elegir qué se queda fuera sin drama.',
        'Permiso oficial para apagar el modo urgencia en cuanto termine tu horario real.',
        'Permiso oficial para dejar tres cosas a medias si el cuerpo te pide frenar.'
      ]
    },
    {
      id: 'libra-me',
      name: 'Líbra-me',
      batteryRange: '47 % – 54 %',
      stateSummary: 'Fatiga de masking (cansancio de actuar en público).',
      coffeeVerdict: 'Receta recomendada: café corto para aguantar el tipo lo justo',
      element: 'Aire diplomático agotado',
      regent: 'Venus pidiendo la baja por sonrisa forzada',
      symbolSvg: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="10" y1="34" x2="38" y2="34"/><path d="M10 26h8a6 6 0 0 1 12 0h8"/><path d="M24 14v-3"/><path d="M18 16l-2-2"/><path d="M30 16l2-2"/></svg>',
      whatIsHappening: 'Llevas horas midiendo el tono de voz, calculando expresiones faciales, manteniendo contacto visual artificial y traduciendo lo que quieres decir para que suene «agradable». El masking funciona hacia fuera —nadie nota nada—, pero por dentro consume una barbaridad de procesador. A mitad del día la máscara empieza a pesar como si fuera de plomo.',
      tipsSets: [
        [
          'Relaja la cara cuando nadie te mire: deja caer la sonrisa automática, suelta la mandíbula y descansa la mirada.',
          'Sustituye la simpatía de escaparate por amabilidad neutra y eficiente: ser educada no exige estar encantadora todo el rato.',
          'Busca al menos diez minutos en solitario real para dejar de actuar y volver a tu postura y ritmo natural.',
          'Evita comidas o descansos en grupo si necesitas ese rato precisamente para quitarte el disfraz.'
        ],
        [
          'Reduce las reuniones o llamadas con cámara siempre que sea posible: solo voz o texto ahorran la mitad del esfuerzo.',
          'Permítete gestos naturales que te regulen (mover un pie, jugar con un anillo o boli) sin reprimirte tanto.',
          'No intentes caer bien a todo el mundo hoy; céntrate en cumplir con tu parte y conservar energía para ti.',
          'Al llegar a casa, date media hora de descompresión total antes de empezar a hablar con nadie.'
        ]
      ],
      forecasts: [
        'Las próximas horas amenazan con el clásico encuentro casual de ascensor o máquina de café donde toca comentar el tiempo con entusiasmo fingido. Sálvate con un «qué tal, con prisa hoy» amable pero rápido; al final del día llega el alivio bendito de quitarte la máscara.',
        'Cuidado con decir «sí, claro, sin problema» por pura inercia diplomática cuando por dentro estás pensando lo contrario. Entrena la pausa de dos segundos antes de contestar y guarda fuerzas para tu noche tranquila.',
        'Tu horóscopo señala riesgo de agotamiento silencioso al caer la tarde si sigues modulando cada palabra. Deja de sobreactuar empatía por hoy y reserva el resto de tu batería para disfrutar de tu propio espacio.'
      ],
      compatibility: 'Gente de confianza con la que puedes estar callada sin que nadie piense que pasa algo.',
      enemy: 'El «¿por qué estás tan seria hoy?» cuando simplemente tienes la cara relajada.',
      permissions: [
        'Permiso oficial para no sonreír si no te apetece y tener cara neutra de reposo.',
        'Permiso oficial para comer sola con cascos en lugar de hacer vida social forzada.',
        'Permiso oficial para quitarte el personaje amable en cuanto pongas un pie en casa.'
      ]
    },
    {
      id: 'a-cuarto',
      name: 'A-cuarto',
      batteryRange: '55 % – 62 %',
      stateSummary: 'Piloto automático: funcional, pero racionando energía.',
      coffeeVerdict: 'Receta recomendada: café corto de mantenimiento y cero extras',
      element: 'Agua en modo crucero',
      regent: 'Saturno haciendo lo justo con dignidad',
      symbolSvg: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16c4-4 8-4 12 0s8 4 12 0"/><path d="M12 24c4-4 8-4 12 0s8 4 12 0"/><path d="M12 32c4-4 8-4 12 0s8 4 12 0"/></svg>',
      whatIsHappening: 'Vas en piloto automático: cumples, respondes, sacas las cosas adelante y por fuera pareces tenerlo todo bajo control, aunque por dentro notas perfectamente que estás tirando de reserva medida. Es un estado estable y útil para sacar el día sin destrozarte, siempre que no cometas el error de gastar ese equilibrio en recados o favores que no te corresponden.',
      tipsSets: [
        [
          'Mantén las tareas mecánicas y previsibles; deja para otro día con más chispa las decisiones creativas o difíciles.',
          'Protege este equilibrio con descansos cortos antes de cansarte de verdad: es más fácil sostener el 58 % que remontar desde el 15 %.',
          'No añadas «ya que estoy hago también esto otro» al terminar algo; respeta el plan original.',
          'Asegura agua y algo de comida decente a su hora: en piloto automático es fácil saltarse señales del cuerpo.'
        ],
        [
          'Agrupa recados y conversaciones en un solo tramo para no estar arrancando y frenando la atención todo el rato.',
          'Agradece este modo crucero sin exigirte brillantez ni entusiasmo extra: cumplir sin desgaste ya es una victoria.',
          'Evita comprometer tu noche con planes improvisados solo porque ahora mismo «todavía aguantas».',
          'Prepara de antemano una salida limpia hacia casa para cuando marque tu hora.'
        ]
      ],
      forecasts: [
        'El cielo astral indica que tu apariencia de normalidad absoluta hará que alguien piense que tienes tiempo libre de sobra y te intente endosar un marrón. Di que llevas el día cerrado al milímetro y llega al final de la jornada con energía intacta.',
        'Posible tentación de alargar tareas porque «ya estoy puesta». Frena justo a tiempo: la gracia del piloto automático es aterrizar suave en el sofá sin haber quemado las alas.',
        'Las próximas horas serán bastante llevaderas si esquivas debates largos y compras de última hora en supermercados llenos. Tu yo de esta noche celebrará no haber hecho heroicidades.'
      ],
      compatibility: 'Rutinas claras, instrucciones concretas y gente que cumple horarios.',
      enemy: 'Los cambios de última hora sin previo aviso «por probar algo distinto».',
      permissions: [
        'Permiso oficial para hacer las cosas bien en modo estándar, sin buscar la matrícula de honor.',
        'Permiso oficial para mantener tu rutina sin innovar ni socializar de más.',
        'Permiso oficial para parar a la hora prevista aunque parezca que podrías seguir un rato.'
      ]
    },
    {
      id: 'vir-go-home',
      name: 'Vir-go home',
      batteryRange: '63 % – 70 %',
      stateSummary: 'Modo cuenta atrás para llegar a casa y desconectar.',
      coffeeVerdict: 'Receta recomendada: café corto o té suave mirando ya al reloj',
      element: 'Tierra mirando al felpudo de entrada',
      regent: 'Mercurio calculando los minutos hasta el pijama',
      symbolSvg: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 23L24 11l14 12"/><path d="M15 21v15h18V21"/><path d="M21 36v-8h6v8"/></svg>',
      whatIsHappening: 'No estás mal, simplemente tu cabeza ya está medio instalada en casa: funcionas bien, atiendes lo que toca y mantienes el tipo con soltura, pero cada minuto fuera de tu espacio propio empieza a sentirse ligeramente más largo que el anterior. Es la antesala natural del descanso después de haber cumplido con el mundo exterior.',
      tipsSets: [
        [
          'Remata lo que queda con pasos limpios y evita abrir temas nuevos a última hora que te retengan más tiempo.',
          'Planifica la transición a casa lo más directa posible: sin paradas extra en tiendas llenas ni desvíos innecesarios.',
          'Deja preparado mentalmente tu plan de aterrizaje doméstico (pijama, infusión, serie o silencio absoluto).',
          'Si alguien propone «tomar algo rápido» al salir y no te nace del alma, declina sin rodeos: tu casa te espera.'
        ],
        [
          'Usa la motivación de volver a tu guarida como reloj interno para cerrar pendientes sin dispersarte.',
          'Ponte unos auriculares cómodos en el trayecto de vuelta para empezar a desconectar desde la puerta de salida.',
          'Recuerda que en casa tampoco tienes que ponerte a hacer veinte tareas domésticas de golpe al llegar.',
          'Guarda los últimos restos de paciencia para el transporte y suéltalos al girar la llave.'
        ]
      ],
      forecasts: [
        'Alerta clásica de este signo: justo cinco minutos antes de irte, alguien se acordará de «una dudita rápida» o te llegará un mensaje para quedar improvisadamente. Escapa con elegancia diciendo que ya tienes cosas cerradas en casa y disfruta ese primer respiro al entrar por tu puerta.',
        'Durante las próximas horas mirarás el reloj más veces de lo normal deseando teletransportarte al sofá. Aguanta el último tramo sin regalar tu tarde a nadie y el premio nocturno sabrá a gloria.',
        'Riesgo leve de entrar en casa y perder una hora con el abrigo puesto mirando el móvil. Cámbiate a ropa cómoda en los primeros tres minutos y el descanso empezará de verdad.'
      ],
      compatibility: 'Trayectos directos sin rodeos y mensajes que terminan con «nos vemos otro día».',
      enemy: 'El «venga, solo media horita y te vas» cuando ya estás pensando en el pijama.',
      permissions: [
        'Permiso oficial para priorizar volver a tu casa por encima de cualquier plan social improvisado.',
        'Permiso oficial para no contestar mensajes una vez puesto el modo hogar.',
        'Permiso oficial para ponerte ropa cómoda a las seis de la tarde aunque sea pronto.'
      ]
    },
    {
      id: 'capri-calma',
      name: 'Capri-calma',
      batteryRange: '71 % – 80 %',
      stateSummary: 'Estado positivo: paz mental disfrutando de tu espacio.',
      coffeeVerdict: 'Receta recomendada: descafeinado tranquilo o tu infusión favorita sin prisas',
      element: 'Tierra serena',
      regent: 'Saturno en paz con el universo',
      symbolSvg: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16l6 14 7-14c2 0 4 2 4 5v8a5 5 0 1 0 5 5 4 4 0 0 0-5-4"/><circle cx="33" cy="14" r="1.5" fill="currentColor"/></svg>',
      whatIsHappening: 'Hoy el sistema nervioso está en equilibrio real: no hay ruido de fondo ni urgencia artificial, y disfrutas de estar a tu aire sin sentir que te falta ni te sobra nada. En mentes neurodivergentes estos días de calma limpia valen oro porque permiten disfrutar de tus intereses, del orden o de una buena lectura con total presencia y cero fricción.',
      tipsSets: [
        [
          'Disfruta de esta paz sin sentir la obligación absurda de «producir el doble» solo porque hoy te encuentras bien.',
          'Dedica un rato consciente a algo que te nutra de verdad: leer, cocinar tranquila, ordenar un rincón o disfrutar de un hobby.',
          'Dosifica el contacto social eligiendo solo a quien te sume calma; no regales esta serenidad al primer compromiso vacío.',
          'Observa qué condiciones de hoy te han traído aquí (descanso, poco ruido, ritmo propio) para repetirlas otro día.'
        ],
        [
          'Evita llenar la tarde de recados solo porque «hoy puedo con todo»: deja aire libre en la agenda.',
          'Si quieres adelantar algo pequeño para facilitar tu semana futura, hazlo a ritmo pausado y para cuando sigas fresca.',
          'Protégete suavemente de dramas ajenos que no son tuyos; puedes escuchar sin absorber la tensión de los demás.',
          'Cierra el día conservando ese colchón de tranquilidad para dormir de verdad.'
        ]
      ],
      forecasts: [
        'Los astros avisan de un peligro curioso de los días buenos: pensar «ya que estoy genial, voy a apuntarme a tres planes el fin de semana» y firmar la condena de tu yo del sábado. Disfruta la paz de hoy sin hipotecar tu energía futura.',
        'Jornada luminosa y sin sobresaltos, salvo algún intento puntual de arrastrarte a una conversación llena de prisa ajena. Mantén tu cadencia tranquila y llegarás a la noche con sensación de día redondo.',
        'Todo fluye suave si no metes cafeína de más ni te sobrecargas de tareas por inercia. Una tarde apacible te espera al final del día sin necesidad de grandes espectáculos.'
      ],
      compatibility: 'Charlas tranquilas de uno en uno, paseos sin prisa y silencio compartido.',
      enemy: 'Apuntarte a planes futuros demasiado optimistas solo porque hoy tienes buena batería.',
      permissions: [
        'Permiso oficial para no hacer nada «productivo» en un día bueno y limitarte a disfrutarlo.',
        'Permiso oficial para decir no a planes multitudinarios aunque hoy estés de buen humor.',
        'Permiso oficial para saborear estar a tu bola sin justificárselo a nadie.'
      ]
    },
    {
      id: 'sagi-foco',
      name: 'Sagi-foco',
      batteryRange: '81 % – 90 %',
      stateSummary: 'Estado positivo: hiperfoco creativo e intensidad mental.',
      coffeeVerdict: 'Receta recomendada: descafeinado o té verde (ya llevas motor propio)',
      element: 'Fuego láser',
      regent: 'Júpiter en modo túnel absoluto',
      symbolSvg: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="36" x2="36" y2="12"/><polyline points="23 12 36 12 36 25"/><line x1="16" y1="22" x2="26" y2="32"/></svg>',
      whatIsHappening: 'Tu mente ha encontrado un tema, un proyecto, una investigación o una idea y se ha enganchado con precisión quirúrgica. El hiperfoco es uno de los superpoderes más disfrutables cuando llega con buena batería: desaparece la dispersión, todo encaja y puedes avanzar en dos horas lo que otros tardan una semana. La única trampa es olvidarte de que tienes cuerpo físico.',
      tipsSets: [
        [
          'Pon una alarma amable cada 90 minutos para beber agua, estirar la espalda e ir al baño aunque te dé rabia cortar.',
          'Ten algo de comer fácil cerca antes de sumergirte del todo para no terminar mareada a las cuatro de la tarde.',
          'Protege este bloque frente a interrupciones banales dejando el móvil lejos y en silencio.',
          'Cuando termine tu ventana de tiempo, anota en dos líneas dónde lo dejaste para soltarlo sin ansiedad.'
        ],
        [
          'Aprovecha la claridad para resolver o crear aquello que realmente te ilusiona, no para perderte en detalles estéticos infinitos.',
          'Evita tomar café extra por inercia: sumar estimulantes al hiperfoco solo acelera el bajón posterior.',
          'Fija una hora límite de cierre antes de empezar para no descubrir a la una de la madrugada que sigues investigando.',
          'Reserva diez minutos al final para bajar revoluciones antes de dormir.'
        ]
      ],
      forecasts: [
        'Predicción astral casi garantizada: alguien te interrumpirá justo en el mejor momento de concentración para preguntarte una tontería que estaba en el mensaje anterior, y tu cara de «¿en serio?» se verá desde órbita. Pon límite amable rápido y vuelve a tu túnel antes de que acabe la tarde.',
        'Riesgo alto de abrir una pestaña para comprobar un dato y terminar tres horas después sabiendo la historia completa de un caso criminal o una tecnología nueva. Pon temporizador y disfruta del viaje.',
        'Si respetas tus pausas de agua y pones hora de cierre, terminarás el día con una satisfacción enorme y energía de sobra para descansar bien.'
      ],
      compatibility: 'Silencio largo, cero interrupciones y alguien que entienda tu entusiasmo por un tema concreto.',
      enemy: 'El «perdona que te moleste un segundito» cada veinte minutos.',
      permissions: [
        'Permiso oficial para desaparecer un par de horas dentro de tu proyecto o interés especial.',
        'Permiso oficial para poner el móvil en modo no molestar mientras dure la racha buena.',
        'Permiso oficial para emocionarte con detalles frikis que a los demás les parecen mínimos.'
      ]
    },
    {
      id: 'leo-foria',
      name: 'Leo-foria',
      batteryRange: '91 % – 100 %',
      stateSummary: 'Estado positivo: pico de energía y extroversión temporal.',
      coffeeVerdict: 'Receta recomendada: descafeinado tranquilo (prohibido añadir más cafeína hoy)',
      element: 'Fuego solar con tope horario',
      regent: 'El Sol en plena cresta de la ola',
      symbolSvg: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="19" cy="22" r="7"/><path d="M25 18c4-5 11-2 10 4-1 5-6 9-1 13 2.5 2 6 1 6-2"/></svg>',
      whatIsHappening: 'Hoy el depósito marca lleno y hasta te sientes con ganas reales de hablar, reír, proponer cosas, mover muebles o comerte diez pendientes seguidos. Disfrútalo sin miedo: estos picos existen y son maravillosos. El único matiz neurodivergente importante es recordar que este subidón es energía real del día de hoy, pero también se gasta y mañana puedes necesitar resaca de silencio si quemas todos los cartuchos de golpe.',
      tipsSets: [
        [
          'Aprovecha la chispa para esas llamadas o gestiones que llevabas días esquivando: hoy te costarán la mitad.',
          'Disfruta de socializar si te apetece, pero guarda un 20 % del depósito en caja antes de irte a dormir.',
          'No firmes compromisos exigentes para toda la semana basándote solo en cómo te sientes hoy.',
          'Evita café con cafeína extra o bebidas energéticas: hoy tu motor va sobrado por sí solo.'
        ],
        [
          'Canaliza este pico hacia cosas que te hagan disfrutar de verdad y no solo en apagar fuegos de otra gente.',
          'Fija de antemano a qué hora vuelves a tu cueva para bajar pulsaciones gradualmente.',
          'Si estás hablando mucho por entusiasmo, permítete pausar y beber agua sin autocastigarte después.',
          'Deja preparado un plan suave para mañana por si toca día de recarga tranquila.'
        ]
      ],
      forecasts: [
        'Peligro clásico de Leo-foria: empezar el día diciendo «¡sí a todo!», quedar con tres personas distintas, organizar un proyecto nuevo y acabar el día siguiente en Gé-mínimos mirando a la pared. Disfruta el subidón con cabeza y cierra la noche con algo de calma.',
        'Hoy brillas con humor rápido y ganas reales de compartir cosas; la gente se sorprenderá de lo suelta que estás. Pon un tope horario para retirarte en lo más alto y conservar ese buen sabor de boca.',
        'Tu horóscopo recomienda aprovechar esta ola para quitarte de encima un trámite molesto en veinte minutos y dedicar el resto de la energía a algo divertido de verdad.'
      ],
      compatibility: 'Planes alegres con gente querida, proyectos creativos y buenas risas con fecha de cierre.',
      enemy: 'Creer que esta batería infinita durará siete días seguidos sin descansar.',
      permissions: [
        'Permiso oficial para disfrutar a lo grande de tu energía sin miedo exagerado al mañana.',
        'Permiso oficial para hablar por los codos de tus temas favoritos con quien te escuche con ganas.',
        'Permiso oficial para retirarte a tiempo en pleno pico sin esperar a estar agotada.'
      ]
    }
  ];

  const SIGN_MAP = Object.create(null);
  SIGNS.forEach((s) => { SIGN_MAP[s.id] = s; });

  function getTierForBattery(val) {
    const num = Math.max(0, Math.min(100, Number(val) || 0));
    return BATTERY_TIERS.find((t) => num >= t.min && num <= t.max) || BATTERY_TIERS[0];
  }

  function loadVariationStore() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function saveVariationStore(store) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {}
  }

  function pickVariationIndex(signId, fieldKey, total) {
    if (!total || total <= 1) return 0;
    const store = loadVariationStore();
    const key = `${signId}:${fieldKey}`;
    const prev = typeof store[key] === 'number' ? store[key] : -1;
    let next = (prev + 1) % total;
    if (prev === -1) {
      next = Math.floor(Math.random() * total);
    }
    store[key] = next;
    saveVariationStore(store);
    return next;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  const state = {
    container: null,
    onBackToPaper: null,
    phase: 'wizard', // 'wizard' | 'reading' | 'result'
    step: 1,
    battery: 50,
    signId: null,
    sensoryId: null,
    needId: null,
    fromCatalog: false,
    readingTimer: null,
    readingStepTimer: null,
    readingPhaseIdx: 0,
    activeVariation: {
      tipsIdx: 0,
      forecastIdx: 0,
      permIdx: 0
    }
  };

  function clearReadingTimers() {
    if (state.readingTimer) {
      clearTimeout(state.readingTimer);
      state.readingTimer = null;
    }
    if (state.readingStepTimer) {
      clearInterval(state.readingStepTimer);
      state.readingStepTimer = null;
    }
  }

  function resetWizard() {
    clearReadingTimers();
    state.phase = 'wizard';
    state.step = 1;
    state.battery = 50;
    state.signId = null;
    state.sensoryId = null;
    state.needId = null;
    state.fromCatalog = false;
    state.readingPhaseIdx = 0;
    render();
  }

  function openSignResult(signId, fromCatalog) {
    clearReadingTimers();
    const sign = SIGN_MAP[signId];
    if (!sign) return;
    state.signId = signId;
    state.fromCatalog = Boolean(fromCatalog);
    state.activeVariation = {
      tipsIdx: pickVariationIndex(signId, 'tips', sign.tipsSets.length),
      forecastIdx: pickVariationIndex(signId, 'forecast', sign.forecasts.length),
      permIdx: pickVariationIndex(signId, 'perm', sign.permissions.length)
    };
    state.phase = 'result';
    render();
    scrollToHorroscopoTop();
  }

  function getReadingStages() {
    return [
      {
        title: 'Leyendo los posos de tu café...',
        sub: `Cruzando tu batería (${state.battery} %) con el nivel de cafeína cósmica.`
      },
      {
        title: 'Viendo qué te depara el día...',
        sub: 'Removiendo la taza para ver si hoy toca socializar o esconderse con manta.'
      },
      {
        title: 'Consultando la carta del Zombíaco...',
        sub: 'Las formas del fondo de la taza hablan alto y claro sobre tu signo.'
      },
      {
        title: 'Ultimando tu veredicto astral...',
        sub: 'Preparando tu receta exacta de paz mental y excusas educadas.'
      }
    ];
  }

  function startReadingTransition() {
    clearReadingTimers();
    state.phase = 'reading';
    state.readingPhaseIdx = 0;
    render();
    scrollToHorroscopoTop();
    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const totalDelay = prefersReduced ? 350 : 5200;

    if (!prefersReduced && state.container) {
      const stages = getReadingStages();
      const stageMs = Math.floor(totalDelay / stages.length);
      const fillEl = state.container.querySelector('#horroscopo-reading-fill');
      if (fillEl) {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            fillEl.style.transitionDuration = `${totalDelay}ms`;
            fillEl.style.width = '100%';
          });
        });
      }

      state.readingStepTimer = setInterval(() => {
        if (!state.container || state.phase !== 'reading') {
          clearReadingTimers();
          return;
        }
        state.readingPhaseIdx = Math.min(stages.length - 1, state.readingPhaseIdx + 1);
        const stage = stages[state.readingPhaseIdx];
        const titleEl = state.container.querySelector('#horroscopo-reading-title');
        const subEl = state.container.querySelector('#horroscopo-reading-sub');
        if (titleEl && subEl && stage) {
          titleEl.classList.add('horroscopo-reading-fade');
          subEl.classList.add('horroscopo-reading-fade');
          setTimeout(() => {
            if (!state.container || state.phase !== 'reading') return;
            titleEl.textContent = stage.title;
            subEl.textContent = stage.sub;
            titleEl.classList.remove('horroscopo-reading-fade');
            subEl.classList.remove('horroscopo-reading-fade');
          }, 160);
        }
        if (state.readingPhaseIdx >= stages.length - 1 && state.readingStepTimer) {
          clearInterval(state.readingStepTimer);
          state.readingStepTimer = null;
        }
      }, stageMs);
    }

    state.readingTimer = setTimeout(() => {
      clearReadingTimers();
      openSignResult(state.signId, false);
    }, totalDelay);
  }

  function scrollToHorroscopoTop() {
    if (!state.container) return;
    const navEl = document.getElementById('origin-nav');
    const navHeight = navEl ? navEl.offsetHeight : 0;
    const y = Math.max(0, state.container.getBoundingClientRect().top + window.scrollY - navHeight - 12);
    window.scrollTo({ top: y, behavior: 'smooth' });
  }

  function renderMastheadHtml() {
    return `
      <header class="text-center pb-5 mb-6 horroscopo-rule">
        <div class="flex items-center justify-center gap-2 text-[11px] font-bold uppercase tracking-[0.24em] horroscopo-muted mb-2">
          <span>☾</span>
          <span>Columna Astral · Edición de Cafetería</span>
          <span>✦</span>
        </div>
        <h2 class="font-display text-3xl sm:text-5xl font-black tracking-tight horroscopo-title">
          Horróscopo social
        </h2>
        <p class="mt-2 font-display italic text-sm sm:text-base horroscopo-muted max-w-xl mx-auto">
          Los 12 Signos del Zombíaco · Lectura mística de batería social, posos de café y treguas del día.
        </p>
      </header>
    `;
  }

  function renderCatalogDetailsHtml(openByDefault) {
    return `
      <details class="horroscopo-card rounded-2xl border overflow-hidden" ${openByDefault ? 'open' : ''}>
        <summary class="flex items-center justify-between px-4 sm:px-5 py-3.5 cursor-pointer select-none text-xs sm:text-sm font-semibold">
          <span class="flex items-center gap-2">
            <span>✧</span>
            <span>Explorar los 12 Signos del Zombíaco</span>
          </span>
          <span class="details-chevron text-xs horroscopo-muted transition-transform duration-200">▼</span>
        </summary>
        <div class="px-4 sm:px-5 pb-5 pt-3 border-t horroscopo-border-t">
          <p class="text-xs horroscopo-muted mb-3">
            Pulsa cualquier signo para abrir su ficha completa directamente sin repetir la encuesta.
          </p>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            ${SIGNS.map((s) => {
              const isCurrent = state.phase === 'result' && state.signId === s.id;
              return `
                <button type="button" data-catalog-sign="${s.id}" class="horroscopo-catalog-btn text-left p-3 rounded-xl border transition-all cursor-pointer flex items-start gap-3 ${isCurrent ? 'horroscopo-catalog-active' : ''}">
                  <span class="w-9 h-9 rounded-lg horroscopo-pill-soft flex items-center justify-center shrink-0 horroscopo-accent-text p-1.5">${s.symbolSvg}</span>
                  <span class="min-w-0">
                    <span class="block font-display font-bold text-sm leading-tight">${escapeHtml(s.name)}</span>
                    <span class="inline-block text-[10px] font-bold uppercase tracking-wider horroscopo-accent-text mt-0.5">${escapeHtml(s.batteryRange)}</span>
                    <span class="block text-[11px] horroscopo-muted leading-snug mt-0.5">${escapeHtml(s.stateSummary)}</span>
                  </span>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      </details>
    `;
  }

  function renderWizardHtml() {
    const pct = Math.round((state.step / 4) * 100);
    const tier = getTierForBattery(state.battery);
    let stepBody = '';

    if (state.step === 1) {
      stepBody = `
        <div class="space-y-6">
          <div class="space-y-1.5">
            <span class="text-[11px] font-bold uppercase tracking-[0.18em] horroscopo-accent-text">Paso 1 · Medición astral</span>
            <h3 class="font-display text-2xl sm:text-[26px] font-bold leading-snug">
              ¿Cómo está hoy tu batería social?
            </h3>
            <p class="text-xs sm:text-sm horroscopo-muted">
              Desliza hasta el porcentaje real que sientes en el cuerpo ahora mismo.
            </p>
          </div>

          <div class="horroscopo-soft-box rounded-2xl p-5 sm:p-6 space-y-5 text-center border horroscopo-border">
            <div>
              <div id="horroscopo-pct-display" class="font-display text-5xl sm:text-6xl font-black horroscopo-title leading-none">
                ${state.battery} %
              </div>
              <div id="horroscopo-tier-badge" class="inline-block mt-2 px-3 py-1 rounded-full text-[11px] font-bold horroscopo-pill-soft">
                Tramo ${escapeHtml(tier.label)}
              </div>
            </div>

            <div class="px-1">
              <input id="horroscopo-battery-slider" type="range" min="0" max="100" step="1" value="${state.battery}" aria-label="Nivel de batería social del 0 al 100 por ciento" class="horroscopo-slider w-full cursor-pointer" />
              <div class="flex justify-between text-[11px] font-semibold horroscopo-muted mt-2">
                <span>0 % · Vacía</span>
                <span>50 % · Justa</span>
                <span>100 % · Tope</span>
              </div>
            </div>

            <p id="horroscopo-tier-message" class="font-display italic text-sm sm:text-base leading-relaxed horroscopo-ink pt-2 border-t horroscopo-border-t">
              «${escapeHtml(tier.message)}»
            </p>
          </div>

          <div class="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
            <button type="button" id="horroscopo-step1-next" class="horroscopo-primary-btn w-full sm:w-auto px-6 py-3.5 rounded-xl text-sm font-bold cursor-pointer">
              Continuar con este nivel →
            </button>
            <button type="button" id="horroscopo-toggle-catalog" class="text-xs font-semibold horroscopo-muted underline underline-offset-4 hover:opacity-80 cursor-pointer py-2">
              ✦ Explorar directamente los 12 Signos del Zombíaco
            </button>
          </div>
          <div id="horroscopo-step1-catalog" class="hidden pt-2">
            ${renderCatalogDetailsHtml(true)}
          </div>
        </div>
      `;
    } else if (state.step === 2) {
      stepBody = `
        <div class="space-y-5">
          <div class="space-y-1.5">
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-[11px] font-bold uppercase tracking-[0.18em] horroscopo-accent-text">Paso 2 · Estado dominante</span>
              <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold horroscopo-pill-soft">Batería: ${state.battery} %</span>
            </div>
            <h3 class="font-display text-2xl sm:text-[26px] font-bold leading-snug">
              ¿Qué se parece más a cómo estás ahora mismo?
            </h3>
            <p class="text-xs sm:text-sm horroscopo-muted">
              Elige la opción que mejor encaja con este tramo (${escapeHtml(tier.label)}).
            </p>
          </div>

          <div class="space-y-3">
            ${tier.options.map((opt) => `
              <button type="button" data-step2-sign="${opt.signId}" class="horroscopo-choice-btn w-full text-left px-5 py-4 rounded-2xl border text-sm sm:text-base font-semibold leading-snug cursor-pointer flex items-center justify-between gap-3">
                <span>${escapeHtml(opt.text)}</span>
                <span class="text-xs horroscopo-muted shrink-0">→</span>
              </button>
            `).join('')}
          </div>
        </div>
      `;
    } else if (state.step === 3) {
      stepBody = `
        <div class="space-y-5">
          <div class="space-y-1.5">
            <span class="text-[11px] font-bold uppercase tracking-[0.18em] horroscopo-accent-text">Paso 3 · Termómetro de carga sensorial</span>
            <h3 class="font-display text-2xl sm:text-[26px] font-bold leading-snug">
              ¿Cómo llevas el ruido, las luces y el contacto con la gente ahora mismo?
            </h3>
          </div>

          <div class="space-y-3">
            ${SENSORY_OPTIONS.map((opt) => `
              <button type="button" data-step3-sensory="${opt.id}" class="horroscopo-choice-btn w-full text-left px-5 py-4 rounded-2xl border text-sm sm:text-base font-semibold leading-snug cursor-pointer flex items-center justify-between gap-3">
                <span>${escapeHtml(opt.text)}</span>
                <span class="text-xs horroscopo-muted shrink-0">→</span>
              </button>
            `).join('')}
          </div>
        </div>
      `;
    } else {
      stepBody = `
        <div class="space-y-5">
          <div class="space-y-1.5">
            <span class="text-[11px] font-bold uppercase tracking-[0.18em] horroscopo-accent-text">Paso 4 · Necesidad inmediata</span>
            <h3 class="font-display text-2xl sm:text-[26px] font-bold leading-snug">
              ¿Qué te pide el cuerpo exactamente ahora?
            </h3>
          </div>

          <div class="space-y-3">
            ${NEED_OPTIONS.map((opt) => `
              <button type="button" data-step4-need="${opt.id}" class="horroscopo-choice-btn w-full text-left px-5 py-4 rounded-2xl border text-sm sm:text-base font-semibold leading-snug cursor-pointer flex items-center justify-between gap-3">
                <span>${escapeHtml(opt.text)}</span>
                <span class="text-xs horroscopo-muted shrink-0">✦</span>
              </button>
            `).join('')}
          </div>
        </div>
      `;
    }

    return `
      <div class="horroscopo-shell rounded-3xl border p-5 sm:p-8 shadow-sm fade-in">
        ${renderMastheadHtml()}

        <div class="max-w-2xl mx-auto space-y-6">
          <div class="space-y-2">
            <div class="flex items-center justify-between gap-3 text-xs font-semibold horroscopo-muted">
              <span>Lectura paso ${state.step} de 4</span>
              ${state.step > 1
                ? `<button type="button" id="horroscopo-back-btn" class="px-3 py-1.5 rounded-full border horroscopo-card hover:opacity-85 cursor-pointer text-xs font-semibold">← Volver atrás</button>`
                : (typeof state.onBackToPaper === 'function'
                  ? `<button type="button" id="horroscopo-exit-btn" class="px-3 py-1.5 rounded-full border horroscopo-card hover:opacity-85 cursor-pointer text-xs font-semibold">← Volver al periódico</button>`
                  : '')}
            </div>
            <div class="w-full h-1.5 rounded-full overflow-hidden horroscopo-progress-track">
              <div class="h-full rounded-full transition-all duration-300 horroscopo-progress-fill" style="width: ${pct}%;"></div>
            </div>
          </div>

          <div class="horroscopo-card rounded-2xl border p-5 sm:p-7">
            ${stepBody}
          </div>
        </div>
      </div>
    `;
  }

  function renderReadingHtml() {
    const stages = getReadingStages();
    const current = stages[state.readingPhaseIdx] || stages[0];
    const moons = ['🌑', '🌒', '🌓', '🌔', '🌕'];
    return `
      <div class="horroscopo-shell rounded-3xl border p-8 sm:p-14 shadow-sm text-center fade-in">
        <div class="max-w-md mx-auto space-y-5 py-8">
          <div class="horroscopo-reading-orb w-20 h-20 mx-auto rounded-full horroscopo-pill-soft flex items-center justify-center text-3xl horroscopo-accent-text shadow-inner">
            ☾☕
          </div>
          <p id="horroscopo-reading-title" class="horroscopo-reading-text font-display italic text-2xl sm:text-3xl font-bold horroscopo-title min-h-[2.4rem]">
            ${escapeHtml(current.title)}
          </p>
          <p id="horroscopo-reading-sub" class="horroscopo-reading-text text-xs sm:text-sm horroscopo-muted min-h-[2.6rem]">
            ${escapeHtml(current.sub)}
          </p>
          <div class="flex items-center justify-center gap-3 text-xl pt-1" aria-hidden="true">
            ${moons.map((m, idx) => `<span class="horroscopo-moon-step" style="animation-delay: ${idx * 0.28}s;">${m}</span>`).join('')}
          </div>
          <div class="max-w-xs mx-auto pt-2">
            <div class="w-full h-1.5 rounded-full overflow-hidden horroscopo-progress-track">
              <div id="horroscopo-reading-fill" class="h-full rounded-full horroscopo-progress-fill" style="width: 4%; transition: width 5200ms linear;"></div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderResultHtml() {
    const sign = SIGN_MAP[state.signId] || SIGNS[0];
    const tips = sign.tipsSets[state.activeVariation.tipsIdx] || sign.tipsSets[0];
    const forecast = sign.forecasts[state.activeVariation.forecastIdx] || sign.forecasts[0];
    const permission = sign.permissions[state.activeVariation.permIdx] || sign.permissions[0];

    const sensoryObj = !state.fromCatalog ? SENSORY_OPTIONS.find((s) => s.id === state.sensoryId) : null;
    const needObj = !state.fromCatalog ? NEED_OPTIONS.find((n) => n.id === state.needId) : null;

    const adjustmentHtml = (sensoryObj || needObj) ? `
      <section class="horroscopo-soft-box rounded-2xl border horroscopo-border p-5 space-y-3">
        <div class="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] horroscopo-accent-text">
          <span>✦</span>
          <span>Ajuste extra según tu respuesta</span>
        </div>
        ${sensoryObj ? `
          <div class="text-sm leading-relaxed space-y-1">
            <p class="font-bold horroscopo-ink">${escapeHtml(sensoryObj.title)} <span class="font-normal horroscopo-muted">(carga sensorial: «${escapeHtml(sensoryObj.text)}»)</span></p>
            <p class="horroscopo-ink opacity-90">${escapeHtml(sensoryObj.advice)}</p>
          </div>
        ` : ''}
        ${needObj ? `
          <div class="text-sm leading-relaxed space-y-1.5 ${sensoryObj ? 'pt-3 border-t horroscopo-border-t' : ''}">
            <p class="font-bold horroscopo-ink">${escapeHtml(needObj.title)} <span class="font-normal horroscopo-muted">(necesidad: «${escapeHtml(needObj.text)}»)</span></p>
            <p class="horroscopo-ink opacity-90">${escapeHtml(needObj.advice)}</p>
            ${needObj.script ? `
              <div class="mt-2 p-3 rounded-xl horroscopo-card border horroscopo-border text-xs sm:text-sm italic">
                <span class="block text-[10px] font-bold not-italic uppercase tracking-wider horroscopo-accent-text mb-1">Frase lista para copiar o soltar con educación</span>
                ${escapeHtml(needObj.script)}
              </div>
            ` : ''}
          </div>
        ` : ''}
      </section>
    ` : '';

    return `
      <div class="horroscopo-shell rounded-3xl border p-5 sm:p-8 shadow-sm space-y-6 fade-in">
        ${renderMastheadHtml()}

        <article class="horroscopo-card rounded-2xl border p-5 sm:p-8 space-y-6 max-w-3xl mx-auto">
          <!-- Cabecera astral del signo -->
          <div class="text-center space-y-3 pb-6 border-b horroscopo-border-t">
            <div class="w-16 h-16 mx-auto rounded-2xl horroscopo-pill-soft flex items-center justify-center horroscopo-accent-text p-3 border horroscopo-border">
              ${sign.symbolSvg}
            </div>
            <div class="flex flex-wrap items-center justify-center gap-2">
              <span class="px-3 py-1 rounded-full text-xs font-bold horroscopo-pill-soft">
                Batería del signo: ${escapeHtml(sign.batteryRange)}
              </span>
              ${!state.fromCatalog ? `
                <span class="px-3 py-1 rounded-full text-xs font-bold horroscopo-pill-solid">
                  Tu nivel hoy: ${state.battery} %
                </span>
              ` : ''}
            </div>
            <h3 class="font-display text-3xl sm:text-4xl font-black tracking-tight horroscopo-title">
              ${escapeHtml(sign.name)}
            </h3>
            <p class="text-sm font-semibold horroscopo-muted">
              ${escapeHtml(sign.stateSummary)}
            </p>
            <div class="inline-block px-4 py-2 rounded-xl horroscopo-soft-box border horroscopo-border text-xs sm:text-sm font-semibold horroscopo-ink">
              ☕ ${escapeHtml(sign.coffeeVerdict)}
            </div>
            <p class="text-xs italic horroscopo-muted pt-1">
              Elemento: <strong>${escapeHtml(sign.element)}</strong> · Planeta regente: <strong>${escapeHtml(sign.regent)}</strong>
            </p>
          </div>

          ${adjustmentHtml}

          <!-- Qué te está pasando hoy -->
          <section class="space-y-2.5">
            <h4 class="font-display text-lg sm:text-xl font-bold horroscopo-title flex items-center gap-2">
              <span class="text-sm horroscopo-accent-text">☾</span>
              <span>Qué te está pasando hoy</span>
            </h4>
            <p class="text-[15px] sm:text-base leading-[1.8] horroscopo-ink opacity-95">
              ${escapeHtml(sign.whatIsHappening)}
            </p>
          </section>

          <!-- Qué deberías hacer hoy (trucos de trinchera) -->
          <section class="space-y-3 pt-2 border-t horroscopo-border-t">
            <h4 class="font-display text-lg sm:text-xl font-bold horroscopo-title flex items-center gap-2">
              <span class="text-sm horroscopo-accent-text">✦</span>
              <span>Qué deberías hacer hoy (trucos de trinchera)</span>
            </h4>
            <ul class="space-y-2.5">
              ${tips.map((tip, idx) => `
                <li class="flex items-start gap-3 text-sm sm:text-[15px] leading-relaxed horroscopo-ink">
                  <span class="w-6 h-6 rounded-full horroscopo-pill-soft text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 horroscopo-accent-text">${idx + 1}</span>
                  <span>${escapeHtml(tip)}</span>
                </li>
              `).join('')}
            </ul>
          </section>

          <!-- Lo que te espera en las próximas horas -->
          <section class="space-y-2.5 pt-2 border-t horroscopo-border-t">
            <h4 class="font-display text-lg sm:text-xl font-bold horroscopo-title flex items-center gap-2">
              <span class="text-sm horroscopo-accent-text">✧</span>
              <span>Lo que te espera en las próximas horas</span>
            </h4>
            <p class="font-display italic text-[15.5px] sm:text-[17px] leading-[1.75] horroscopo-ink border-l-2 pl-4" style="border-color: var(--hor-accent);">
              ${escapeHtml(forecast)}
            </p>
          </section>

          <!-- Cuadro astral rápido -->
          <section class="horroscopo-soft-box rounded-2xl border horroscopo-border p-4 sm:p-5 space-y-3">
            <div class="text-[11px] font-bold uppercase tracking-[0.18em] horroscopo-accent-text">
              ✦ Cuadro astral rápido
            </div>
            <div class="space-y-2.5 text-sm leading-relaxed">
              <p><strong class="horroscopo-title">Compatibilidad social:</strong> ${escapeHtml(sign.compatibility)}</p>
              <p><strong class="horroscopo-title">Enemigo astral del día:</strong> ${escapeHtml(sign.enemy)}</p>
              <p><strong class="horroscopo-title">Permiso oficial del día:</strong> ${escapeHtml(permission)}</p>
            </div>
          </section>
        </article>

        <!-- Extras interactivos al pie de la ficha -->
        <div class="max-w-3xl mx-auto space-y-4">
          <details class="horroscopo-card rounded-2xl border overflow-hidden">
            <summary class="flex items-center justify-between px-4 sm:px-5 py-3.5 cursor-pointer select-none text-xs sm:text-sm font-semibold">
              <span class="flex items-center gap-2">
                <span>🫁</span>
                <span>Kit de descompresión en 2 minutos</span>
              </span>
              <span class="details-chevron text-xs horroscopo-muted transition-transform duration-200">▼</span>
            </summary>
            <div class="px-4 sm:px-5 pb-5 pt-3 border-t horroscopo-border-t space-y-3 text-sm leading-relaxed">
              <ol class="space-y-2 list-decimal list-inside">
                <li><strong>Baja el brillo de pantallas</strong> al mínimo cómodo o activa luz cálida nocturna.</li>
                <li><strong>Aísla el ruido ambiental</strong> durante 90 segundos (auriculares, tapones o un espacio cerrado sin voces).</li>
                <li><strong>Agua fría en las muñecas</strong> y en la nuca durante 20 segundos para bajar pulsaciones físicas.</li>
                <li><strong>Suelta mandíbula y hombros:</strong> despega los dientes entre sí y deja caer los hombros dos centímetros hacia abajo.</li>
              </ol>
              <p class="p-3 rounded-xl horroscopo-soft-box border horroscopo-border text-xs sm:text-sm italic horroscopo-ink">
                Recordatorio astral: hasta el peor día tiene hora exacta de caducidad en el segundo en que cruzas la puerta de tu casa.
              </p>
            </div>
          </details>

          ${renderCatalogDetailsHtml(false)}

          <div class="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button type="button" id="horroscopo-repeat-btn" class="horroscopo-primary-btn px-5 py-3 rounded-xl text-xs sm:text-sm font-bold cursor-pointer">
              ↺ Repetir encuesta
            </button>
            ${typeof state.onBackToPaper === 'function'
              ? `<button type="button" id="horroscopo-back-paper-btn" class="horroscopo-card px-4 py-3 rounded-xl border text-xs sm:text-sm font-semibold cursor-pointer hover:opacity-85">← Volver al periódico</button>`
              : ''}
          </div>
        </div>
      </div>
    `;
  }

  function bindEvents() {
    if (!state.container) return;

    const slider = state.container.querySelector('#horroscopo-battery-slider');
    if (slider) {
      slider.addEventListener('input', () => {
        state.battery = Number(slider.value);
        const tier = getTierForBattery(state.battery);
        const pctEl = state.container.querySelector('#horroscopo-pct-display');
        const badgeEl = state.container.querySelector('#horroscopo-tier-badge');
        const msgEl = state.container.querySelector('#horroscopo-tier-message');
        if (pctEl) pctEl.textContent = `${state.battery} %`;
        if (badgeEl) badgeEl.textContent = `Tramo ${tier.label}`;
        if (msgEl) msgEl.textContent = `«${tier.message}»`;
      });
    }

    const step1Next = state.container.querySelector('#horroscopo-step1-next');
    if (step1Next) {
      step1Next.addEventListener('click', () => {
        state.step = 2;
        render();
        scrollToHorroscopoTop();
      });
    }

    const toggleCatalog = state.container.querySelector('#horroscopo-toggle-catalog');
    const step1Catalog = state.container.querySelector('#horroscopo-step1-catalog');
    if (toggleCatalog && step1Catalog) {
      toggleCatalog.addEventListener('click', () => {
        step1Catalog.classList.toggle('hidden');
      });
    }

    state.container.querySelectorAll('[data-step2-sign]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.signId = btn.getAttribute('data-step2-sign');
        state.step = 3;
        render();
        scrollToHorroscopoTop();
      });
    });

    state.container.querySelectorAll('[data-step3-sensory]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.sensoryId = btn.getAttribute('data-step3-sensory');
        state.step = 4;
        render();
        scrollToHorroscopoTop();
      });
    });

    state.container.querySelectorAll('[data-step4-need]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.needId = btn.getAttribute('data-step4-need');
        startReadingTransition();
      });
    });

    const backBtn = state.container.querySelector('#horroscopo-back-btn');
    if (backBtn) {
      backBtn.addEventListener('click', () => {
        if (state.step > 1) {
          state.step -= 1;
          render();
          scrollToHorroscopoTop();
        }
      });
    }

    const repeatBtn = state.container.querySelector('#horroscopo-repeat-btn');
    if (repeatBtn) {
      repeatBtn.addEventListener('click', () => {
        resetWizard();
        scrollToHorroscopoTop();
      });
    }

    const exitBtn = state.container.querySelector('#horroscopo-exit-btn');
    if (exitBtn && typeof state.onBackToPaper === 'function') {
      exitBtn.addEventListener('click', state.onBackToPaper);
    }

    const backPaperBtn = state.container.querySelector('#horroscopo-back-paper-btn');
    if (backPaperBtn && typeof state.onBackToPaper === 'function') {
      backPaperBtn.addEventListener('click', state.onBackToPaper);
    }

    state.container.querySelectorAll('[data-catalog-sign]').forEach((btn) => {
      btn.addEventListener('click', () => {
        openSignResult(btn.getAttribute('data-catalog-sign'), true);
      });
    });
  }

  function render() {
    if (!state.container) return;
    if (state.phase === 'reading') {
      state.container.innerHTML = renderReadingHtml();
    } else if (state.phase === 'result') {
      state.container.innerHTML = renderResultHtml();
    } else {
      state.container.innerHTML = renderWizardHtml();
    }
    bindEvents();
  }

  window.RespiroHorroscopo = {
    mount(containerEl, onBackToPaper) {
      state.container = containerEl;
      state.onBackToPaper = typeof onBackToPaper === 'function' ? onBackToPaper : null;
      render();
    },
    open() {
      if (!state.container) return;
      render();
    },
    reset: resetWizard,
    _meta: {
      BATTERY_TIERS,
      SENSORY_OPTIONS,
      NEED_OPTIONS,
      SIGNS
    }
  };
})();
