// Consejos de pronunciación por idioma. Para corregirlos o añadir recomendaciones, basta con editar este archivo.

/** Palabra de ejemplo: [texto, significado, transcripción]. */
export type TipWord = [text: string, es: string, tr?: string]
export interface Sound { title: string; how: string; words: TipWord[] }
export interface Media { emoji: string; name: string; why: string }
export interface LangTips {
  /** La idea más importante del acento. */
  key: string
  sounds: Sound[]
  twister: TipWord
  media: Media[]
}

const s = (title: string, how: string, ...words: TipWord[]): Sound => ({ title, how, words })
const tv = (name: string, why: string): Media => ({ emoji: '📺', name, why })
const music = (name: string, why: string): Media => ({ emoji: '🎵', name, why })
const pod = (name: string, why: string): Media => ({ emoji: '🎙️', name, why })

/** Sirven para cualquier idioma. */
export const HABITS: { emoji: string; title: string; text: string }[] = [
  { emoji: '📺', title: 'Pon series en el idioma', text: 'Empieza con una que ya hayas visto: conoces la historia y puedes fijarte en cómo suena. Primero con subtítulos en español, luego en el idioma y, al final, sin ellos.' },
  { emoji: '🦜', title: 'Imita como un loro', text: 'Elige 10 segundos de una escena. Escucha, para y repite copiando el ritmo y la melodía, no solo las palabras. Hazlo 5 veces.' },
  { emoji: '🎙️', title: 'Grábate', text: 'Usa la app Notas de Voz del iPhone. Graba una frase, compárala con el audio de Lerner y cambia una sola cosa cada vez.' },
  { emoji: '🎤', title: 'Canta', text: 'Busca la letra de una canción lenta y cántala encima. Es la forma más fácil de soltar la boca y unir las palabras.' },
  { emoji: '⏱️', title: 'Poco y cada día', text: 'Cinco minutos en voz alta al día funcionan mejor que una hora el domingo.' },
]

export const TIPS: Record<string, LangTips> = {
  en: {
    key: 'El inglés tiene ritmo de acentos: marca fuerte la sílaba importante y pasa rápido por las demás.',
    sounds: [
      s('La «th»', 'Asoma la punta de la lengua entre los dientes. En «think» solo sale aire; en «this» vibra la voz.', ['think', 'pensar'], ['this', 'esto']),
      s('«i» corta y larga', 'En «ship» la «i» es corta y relajada, casi una «e». En «sheep» es larga y sonriendo.', ['ship', 'barco'], ['sheep', 'oveja']),
      s('La «s» al principio', 'No digas «espain». Empieza con una «s» larga, como una serpiente: «sss-pain».', ['Spain', 'España'], ['school', 'escuela']),
      s('«b» y «v»', 'Para la «v», apoya los dientes de arriba en el labio de abajo y haz vibrar la voz.', ['very', 'muy'], ['berry', 'baya']),
      s('La vocal perezosa', 'Muchas vocales sin acento suenan como una «e» floja y corta: «about» es «ebáut».', ['about', 'sobre'], ['banana', 'plátano']),
    ],
    twister: ['She sells seashells by the seashore', 'Ella vende conchas a la orilla del mar'],
    media: [
      tv('Friends', 'Frases cortas y cotidianas, con acento de Estados Unidos.'),
      tv('The Crown', 'Acento británico claro y pausado.'),
      pod('6 Minute English (BBC)', 'Episodios de 6 minutos, hechos para quien aprende.'),
      music('Adele y Ed Sheeran', 'Canciones lentas en las que se entiende casi todo.'),
    ],
  },
  fr: {
    key: 'El francés va seguido: las palabras se enganchan entre sí y la voz sube al final de cada grupo.',
    sounds: [
      s('La «u»', 'Di «i» y, sin mover la lengua, redondea los labios como para silbar.', ['tu', 'tú'], ['la rue', 'la calle']),
      s('La «r»', 'Sale de la garganta, como una «j» muy suave. La punta de la lengua se queda quieta abajo.', ['rouge', 'rojo'], ['Paris', 'París']),
      s('Vocales nasales', 'Deja salir el aire por la nariz y no llegues a pronunciar la «n».', ['bon', 'bueno'], ['le vin', 'el vino'], ['blanc', 'blanco']),
      s('Finales mudos', 'Casi nunca suenan las consonantes finales ni la «e» final.', ['petit', 'pequeño'], ['grande', 'grande (femenino)']),
      s('La «liaison»', 'La consonante muda revive si sigue una vocal: «les amis» suena «lezamí».', ['les amis', 'los amigos'], ['vous avez', 'usted tiene']),
    ],
    twister: ['Les chaussettes de l\'archiduchesse sont-elles sèches ?', '¿Están secos los calcetines de la archiduquesa?'],
    media: [
      tv('Lupin', 'Francés de París actual, con mucha acción para no perderte.'),
      tv('Dix pour cent', 'Conversaciones reales y rápidas. Mejor a partir de A2.'),
      tv('Amélie', 'Película con un narrador que habla muy claro.'),
      pod('InnerFrench', 'Francés natural, pero despacio. Ideal desde A2.'),
      pod('Journal en français facile (RFI)', 'Las noticias del día con palabras sencillas.'),
      music('Stromae y Zaz', 'Se les entiende muy bien. Stromae es belga.'),
    ],
  },
  it: {
    key: 'El italiano canta: alarga la vocal acentuada y remata cada palabra con su vocal final.',
    sounds: [
      s('Consonantes dobles', 'Detente un instante en la consonante. «Nonno» es abuelo y «nono», noveno.', ['il nonno', 'el abuelo'], ['la pizza', 'la pizza']),
      s('«ce», «ci»', 'Suenan «che», «chi».', ['ciao', 'hola'], ['la cena', 'la cena']),
      s('«che», «chi»', 'Al revés que en español: suenan «ke», «ki».', ['la chiave', 'la llave'], ['perché', 'por qué']),
      s('«gli» y «gn»', '«gli» es como la «ll» tradicional, con la lengua en el paladar. «gn» es la «ñ».', ['la famiglia', 'la familia'], ['il bagno', 'el baño']),
      s('«ge», «gi»', 'Como la «j» inglesa de «jeans», nunca como la española.', ['il gelato', 'el helado'], ['oggi', 'hoy']),
    ],
    twister: ['Trentatré trentini entrarono a Trento', 'Treinta y tres trentinos entraron en Trento'],
    media: [
      tv('Summertime', 'Serie juvenil con diálogos cortos y sencillos.'),
      tv('SKAM Italia', 'Cómo hablan los jóvenes en Roma.'),
      tv('La vita è bella', 'Película expresiva y fácil de seguir. El acento es toscano.'),
      pod('Coffee Break Italian', 'Lecciones cortas desde cero, explicadas en inglés.'),
      music('Laura Pausini y Eros Ramazzotti', 'Quizá ya conozcas sus canciones en español.'),
    ],
  },
  de: {
    key: 'El alemán separa las palabras con un golpe limpio y pronuncia las consonantes con energía.',
    sounds: [
      s('«ü» y «ö»', 'Pon los labios de «u» y di «i»: sale la «ü». Con labios de «o», di «e»: sale la «ö».', ['die Tür', 'la puerta'], ['schön', 'bonito']),
      s('Las dos «ch»', 'Tras «a, o, u» es la «j» española. Tras «e, i» es más suave, soplada con sonrisa.', ['die Nacht', 'la noche'], ['ich', 'yo']),
      s('«w» y «v»', 'La «w» es la «v» francesa: dientes en el labio. La «v» suele sonar «f».', ['das Wasser', 'el agua'], ['der Vater', 'el padre']),
      s('La «z»', 'Suena «ts», incluso al principio.', ['zehn', 'diez'], ['die Zeit', 'el tiempo']),
      s('«b, d, g» al final', 'Se endurecen y suenan «p, t, k».', ['der Hund', 'el perro'], ['der Tag', 'el día']),
    ],
    twister: ['Fischers Fritz fischt frische Fische', 'Fritz, el de los Fischer, pesca peces frescos'],
    media: [
      tv('Nicos Weg (Deutsche Welle)', 'Serie gratuita hecha para aprender desde cero.'),
      tv('Dark', 'Se habla despacio y claro, aunque la trama es enrevesada.'),
      tv('Easy German (YouTube)', 'Entrevistas en la calle con subtítulos dobles.'),
      pod('Langsam gesprochene Nachrichten (DW)', 'Noticias leídas despacio. Desde B1.'),
      music('Mark Forster y Namika', 'Pop actual con letras que se entienden.'),
    ],
  },
  pt: {
    key: 'El portugués de Brasil es abierto y melódico. Relaja la boca y deja que las vocales pasen por la nariz.',
    sounds: [
      s('«ão»', 'Di «au» echando el aire por la nariz, sin cerrar en «n».', ['o pão', 'el pan'], ['não', 'no']),
      s('«de» y «te» finales', 'En casi todo Brasil suenan «yi» y «chi».', ['a cidade', 'la ciudad'], ['a noite', 'la noche']),
      s('La «r» fuerte', 'Al principio de palabra y en «rr» es una «j» suave, soplada.', ['o rio', 'el río'], ['o carro', 'el coche']),
      s('La «l» final', 'Se convierte en «u»: «Brasil» suena «Braziu».', ['o Brasil', 'Brasil'], ['legal', 'genial']),
      s('«é» y «ê»', 'Con tilde aguda la boca se abre; con circunflejo se cierra. «Avó» es abuela y «avô», abuelo.', ['a avó', 'la abuela'], ['o avô', 'el abuelo']),
    ],
    twister: ['O rato roeu a roupa do rei de Roma', 'El ratón royó la ropa del rey de Roma'],
    media: [
      tv('3%', 'Serie brasileña de ciencia ficción con lenguaje actual.'),
      tv('Cidade Invisível', 'Leyendas de Brasil en capítulos cortos.'),
      tv('Central do Brasil', 'Película clásica, con diálogos sencillos.'),
      pod('Fala Gringo!', 'Portugués de Brasil para quien ya tiene una base.'),
      music('Marisa Monte y Tribalistas', 'Voces suaves y letras muy claras.'),
    ],
  },
  ca: {
    key: 'El catalán tiene más vocales que el español. Las que no llevan el acento se relajan mucho.',
    sounds: [
      s('La vocal neutra', 'La «a» y la «e» sin acento suenan igual: un sonido flojo, entre «a» y «e».', ['la casa', 'la casa'], ['el pare', 'el padre']),
      s('«o» sin acento', 'En catalán central suena «u».', ['el cotxe', 'el coche'], ['posar', 'poner']),
      s('«o» abierta y cerrada', 'En «dona» abre bien la boca. En «món» ciérrala y redondea los labios.', ['la dona', 'la mujer'], ['el món', 'el mundo']),
      s('La «s» que vibra', 'Entre vocales, la «s» zumba como una abeja. La «ss» no.', ['la rosa', 'la rosa'], ['la tassa', 'la taza']),
      s('La «ll» final', 'Pega la lengua al paladar y no la sueltes en «l» ni en «y».', ['el ball', 'el baile'], ['vull', 'quiero']),
    ],
    twister: ['Setze jutges d\'un jutjat mengen fetge d\'un penjat', 'Dieciséis jueces de un juzgado comen hígado de un ahorcado'],
    media: [
      tv('Merlí', 'Un profesor de filosofía en Barcelona. Catalán natural.'),
      tv('Polseres vermelles', 'Diálogos sencillos entre adolescentes.'),
      tv('3Cat', 'La plataforma gratuita de la televisión catalana.'),
      pod('Easy Catalan', 'Vídeos y pódcast hechos para quien aprende.'),
      music('Manel y Els Amics de les Arts', 'Letras que cuentan historias y se entienden.'),
    ],
  },
  nl: {
    key: 'El neerlandés marca la primera sílaba y alterna vocales cortas y largas, que cambian el significado.',
    sounds: [
      s('La «g»', 'Es la «j» española, bien raspada. En el sur es más suave.', ['goed', 'bueno'], ['graag', 'con gusto']),
      s('«ui»', 'Empieza en una «a» y desliza hacia «i» con los labios redondos.', ['het huis', 'la casa'], ['buiten', 'fuera']),
      s('«ij» y «ei»', 'Suenan igual: como «ei», con la «e» muy abierta.', ['mijn', 'mi'], ['klein', 'pequeño']),
      s('«eu» y «uu»', '«eu» es una «e» con labios de «o». «uu» es una «i» con labios de «u».', ['de deur', 'la puerta'], ['het uur', 'la hora']),
      s('Vocal corta o larga', 'Con dos vocales, alarga: «man» es corta y «maan», larga.', ['de man', 'el hombre'], ['de maan', 'la luna']),
    ],
    twister: ['De kat krabt de krullen van de trap', 'El gato araña las virutas de la escalera'],
    media: [
      tv('Undercover', 'Serie policíaca. Mezcla acentos de Flandes y los Países Bajos.'),
      tv('NOS Jeugdjournaal', 'Noticias para niños: frases cortas y muy claras.'),
      tv('Easy Dutch (YouTube)', 'Entrevistas en la calle con subtítulos dobles.'),
      pod('Een Beetje Nederlands', 'Historias y cultura en neerlandés sencillo.'),
      music('Suzan & Freek', 'Baladas lentas para cantar encima.'),
    ],
  },
  ja: {
    key: 'Cada sílaba dura lo mismo, como un metrónomo. No hay acento fuerte: la voz solo sube o baja un poco.',
    sounds: [
      s('Vocales largas', 'Cuenta dos tiempos. Alargar cambia la palabra.', ['おばさん', 'tía', 'obasan'], ['おばあさん', 'abuela', 'obāsan']),
      s('La pausa «っ»', 'El «tsu» pequeño es un silencio de un tiempo antes de la consonante.', ['きて', 'ven', 'kite'], ['きって', 'sello', 'kitte']),
      s('La «r»', 'Es un toque rápido de la lengua, como en «cara», también al principio.', ['りんご', 'manzana', 'ringo'], ['ラーメン', 'ramen', 'rāmen']),
      s('«u» e «i» que se apagan', 'Entre consonantes sordas o al final casi no suenan: «desu» es «des».', ['です', 'ser', 'desu'], ['すき', 'gustar', 'suki']),
      s('La «tsu»', 'Como el final de «robots» más una «u» breve.', ['つき', 'luna', 'tsuki'], ['くつ', 'zapato', 'kutsu']),
    ],
    twister: ['生麦、生米、生卵', 'Trigo crudo, arroz crudo, huevo crudo', 'namamugi, namagome, namatamago'],
    media: [
      tv('Midnight Diner: Tokyo Stories', 'Charlas tranquilas en una taberna. Japonés adulto y real.'),
      tv('Mi vecino Totoro', 'Película con frases cortas y familiares.'),
      tv('Shirokuma Cafe', 'Anime cotidiano y pausado. En los de acción se habla muy brusco: no lo imites.'),
      pod('Nihongo con Teppei', 'Episodios muy cortos solo en japonés fácil.'),
      music('Aimyon', 'Canciones con voz clara y ritmo medio.'),
    ],
  },
  ko: {
    key: 'La melodía es bastante plana y sube al final al preguntar. Las sílabas se enlazan entre sí.',
    sounds: [
      s('Tres tipos de consonante', 'Suave (ㄱ), con soplo (ㅋ) y tensa (ㄲ). Pon la mano ante la boca: solo la segunda echa aire.', ['불', 'fuego', 'bul'], ['풀', 'hierba', 'pul'], ['뿔', 'cuerno', 'ppul']),
      s('«ㅓ» y «ㅗ»', 'Para ㅓ, abre la boca sin redondear los labios. Para ㅗ, redondéalos.', ['서다', 'estar de pie', 'seoda'], ['소', 'vaca', 'so']),
      s('La «ㅡ»', 'Di «u» sonriendo, con los labios estirados.', ['은행', 'banco', 'eunhaeng'], ['크다', 'ser grande', 'keuda']),
      s('Consonante final sin soltar', 'Cierra la boca o la lengua y no sueltes el aire.', ['밥', 'arroz', 'bap'], ['꽃', 'flor', 'kkot']),
      s('Enlaces', 'Si la sílaba siguiente empieza por ㅇ, la consonante salta a ella.', ['음악', 'música', 'eumak'], ['한국어', 'coreano', 'hangugeo']),
    ],
    twister: ['간장 공장 공장장은 강 공장장이다', 'El director de la fábrica de salsa de soja es el director Kang', 'ganjang gongjang gongjangjangeun gang gongjangjangida'],
    media: [
      tv('Hospital Playlist', 'Amigos que hablan de forma natural y cortés.'),
      tv('Reply 1988', 'Vida de barrio en Seúl. Algún personaje habla con acento regional.'),
      pod('Talk To Me In Korean', 'Lecciones cortas desde cero, explicadas en inglés.'),
      music('IU', 'Pronuncia muy claro y tiene muchas baladas.'),
    ],
  },
  zh: {
    key: 'El tono es parte de la palabra, como una vocal más. Exagéralo al principio: ya lo suavizarás.',
    sounds: [
      s('Los cuatro tonos', 'Alto y plano, sube, baja y sube, cae. Muévelos con la mano mientras hablas.', ['妈', 'mamá', 'mā'], ['麻', 'cáñamo', 'má'], ['马', 'caballo', 'mǎ'], ['骂', 'regañar', 'mà']),
      s('Dos terceros tonos seguidos', 'El primero se convierte en segundo: «nǐ hǎo» se dice «ní hǎo».', ['你好', 'hola', 'nǐ hǎo'], ['很好', 'muy bien', 'hěn hǎo']),
      s('«j, q, x»', 'Sonríe y pon la lengua tras los dientes de abajo.', ['七', 'siete', 'qī'], ['小', 'pequeño', 'xiǎo']),
      s('«zh, ch, sh, r»', 'Dobla la punta de la lengua hacia el paladar.', ['中国', 'China', 'Zhōngguó'], ['吃', 'comer', 'chī']),
      s('Con aire o sin aire', '«b, d, g» no llevan aire; «p, t, k», sí. Prueba con un papel delante de la boca.', ['爸爸', 'papá', 'bàba'], ['怕', 'tener miedo', 'pà']),
    ],
    twister: ['四是四，十是十', 'Cuatro es cuatro, diez es diez', 'sì shì sì, shí shì shí'],
    media: [
      tv('Peppa Pig en chino (小猪佩奇)', 'Frases muy cortas con dibujos que lo explican todo.'),
      tv('A Love So Beautiful (2017)', 'Serie escolar con diálogos sencillos.'),
      tv('Mandarin Corner (YouTube)', 'Conversaciones con caracteres, pinyin e inglés.'),
      music('Teresa Teng (邓丽君)', 'Canta lento y muy claro. Al cantar, los tonos se pierden: úsala para los sonidos.'),
    ],
  },
  ru: {
    key: 'Una sílaba de cada palabra manda: es larga y clara. Las demás vocales se debilitan.',
    sounds: [
      s('La «о» sin acento', 'Suena casi «a»: «молоко» es «malakó».', ['молоко', 'leche', 'moloko'], ['вода', 'agua', 'voda']),
      s('La «ы»', 'Di «i» y lleva la lengua hacia atrás, sin redondear los labios.', ['ты', 'tú', 'ty'], ['сыр', 'queso', 'syr']),
      s('Consonantes blandas', 'Antes de «ь, е, и, ё, ю, я», acerca la lengua al paladar, como con una «i» muy breve.', ['брат', 'hermano', 'brat'], ['брать', 'tomar', 'brat’']),
      s('«ш» y «щ»', '«ш» es una «sh» grave. «щ» es más larga y aguda, con sonrisa.', ['школа', 'escuela', 'shkola'], ['ещё', 'todavía', 'yeshchyo']),
      s('Finales endurecidos', 'Al final, «б, в, г, д, з» suenan «p, f, k, t, s».', ['друг', 'amigo', 'drug'], ['хлеб', 'pan', 'khleb']),
    ],
    twister: ['Шла Саша по шоссе и сосала сушку', 'Iba Sasha por la carretera y chupaba una rosquilla', 'Shla Sasha po shosse i sosala sushku'],
    media: [
      tv('Masha y el Oso', 'Pocas palabras y mucha imagen. Perfecta para empezar.'),
      tv('Better Than Us', 'Serie de ciencia ficción con ruso actual.'),
      tv('Easy Russian (YouTube)', 'Entrevistas en la calle con subtítulos dobles.'),
      pod('Russian with Max', 'Ruso natural y pausado. Desde A2 o B1.'),
      music('Кино (Kino)', 'Rock clásico con letras cortas y voz clara.'),
    ],
  },
  ar: {
    key: 'Aquí aprendes árabe estándar, el de las noticias y los libros. En la calle cada país habla su dialecto.',
    sounds: [
      s('La «ع»', 'Aprieta la garganta como si tragaras mientras dices «a».', ['عين', 'ojo', 'ʿayn'], ['نعم', 'sí', 'naʿam']),
      s('«ح» y «ه»', '«ح» es el aire con el que empañas un cristal, con fuerza. «ه» es solo un suspiro.', ['حليب', 'leche', 'ḥalīb'], ['هنا', 'aquí', 'hunā']),
      s('Las enfáticas «ص ض ط ظ»', 'Baja el centro de la lengua: la vocal de al lado se vuelve oscura.', ['صيف', 'verano', 'ṣayf'], ['سيف', 'espada', 'sayf']),
      s('«ق» y «ك»', '«ك» es la «k» normal. «ق» se hace mucho más atrás, en la campanilla.', ['قلب', 'corazón', 'qalb'], ['كلب', 'perro', 'kalb']),
      s('Vocales largas', 'Duran el doble que las breves y pueden cambiar la palabra.', ['كتب', 'escribió', 'kataba'], ['كاتب', 'escritor', 'kātib']),
    ],
    twister: ['خيط حرير على حيط خليل', 'Un hilo de seda en la pared de Jalil', 'khayṭ ḥarīr ʿalā ḥayṭ Khalīl'],
    media: [
      tv('Learning Arabic (Al Jazeera)', 'Web gratuita con vídeos en árabe estándar por niveles.'),
      tv('Captain Majed (كابتن ماجد)', 'Es «Campeones» doblada al árabe estándar.'),
      tv('Finding Ola', 'Serie en dialecto egipcio. Úsala para el oído, no para copiar las palabras.'),
      music('Kadim Al Sahir', 'Canta muchos poemas en árabe estándar.'),
    ],
  },
  tr: {
    key: 'Cada letra suena siempre igual y el acento suele ir al final de la palabra. Las vocales «riman» entre sí.',
    sounds: [
      s('La «ı» sin punto', 'Di «u» con los labios estirados, como sonriendo.', ['kız', 'chica'], ['ışık', 'luz']),
      s('«ü» y «ö»', 'Labios de «u» y di «i». Labios de «o» y di «e».', ['gün', 'día'], ['göz', 'ojo']),
      s('La «ğ»', 'No suena: alarga la vocal de antes.', ['dağ', 'montaña'], ['yağmur', 'lluvia']),
      s('«c» y «ç»', '«c» es la «j» inglesa de «jeans». «ç» es la «ch» española.', ['cam', 'cristal'], ['çam', 'pino']),
      s('La «h»', 'Siempre se oye, soplada y suave. También al final.', ['merhaba', 'hola'], ['sabah', 'mañana']),
    ],
    twister: ['Bir berber bir berbere gel beraber berber dükkânı açalım demiş', 'Un barbero le dijo a otro: ven, abramos juntos una barbería'],
    media: [
      tv('Kiralık Aşk', 'Comedia romántica con vocabulario cotidiano.'),
      tv('Kara Sevda', 'Drama con escenas lentas y mucha emoción para imitar.'),
      tv('Easy Turkish (YouTube)', 'Entrevistas en la calle con subtítulos dobles.'),
      music('Sezen Aksu y Barış Manço', 'Clásicos que conoce todo el mundo y se entienden bien.'),
    ],
  },
}
