// Notas de pronunciación automáticas para los sonidos difíciles (regla → nota en español).
// Se usa la primera que encaje; una nota escrita a mano en el contenido tiene prioridad.
const EN_WORDS = {
  island: 'La «s» no suena: «áiland».', iron: 'Suena «áiern».', clothes: 'Suena casi «clouz».', answer: 'La «w» no suena: «ánser».',
  listen: 'La «t» no suena: «lísen».', castle: 'La «t» no suena: «cásel».', receipt: 'La «p» no suena: «risít».', climb: 'La «b» no suena: «claim».',
  debt: 'La «b» no suena: «det».', doubt: 'La «b» no suena: «daut».', half: 'La «l» no suena.', talk: 'La «l» no suena: «tok».',
  walk: 'La «l» no suena: «uok».', could: 'La «l» no suena: «cud».', should: 'La «l» no suena: «shud».', would: 'La «l» no suena: «wud».',
  hour: 'La «h» no suena: «áuer».', honest: 'La «h» no suena: «ónest».', people: 'Suena «pípol».', vegetable: 'Suena «véchtabol».',
  comfortable: 'Suena «cámftabol».', wednesday: 'Suena «uénsdei».', enough: '«gh» suena «f»: «ináf».', laugh: '«gh» suena «f»: «laf».',
}
const R = {
  en: [
    [new RegExp(`\\b(${Object.keys(EN_WORDS).join('|')})\\b`, 'i'), (m) => EN_WORDS[m[0].toLowerCase()]],
    [/\b(mother|father|brother|weather|together|other|another|this|that|these|those|they|there|then|grandmother|grandfather)\b/i, 'La «th» es suave, como la «d» de «cada».'],
    [/\b(three|thing|things|think|thank|thanks|thirsty|thirty|third|thousand|through|theater|month|mouth|north|south|tooth|teeth|birthday|health|healthy|bath|bathroom|nothing|something|thin|throat|path|truth|both|earth|thought)\b/i, 'La «th» suena como la «z» de España: lengua entre los dientes.'],
    [/\bkn/i, 'La «k» inicial no suena.'],
    [/\bwr/i, 'La «w» inicial no suena.'],
    [/ight/i, '«igh» suena «ai»; la «gh» no suena.'],
    [/tion\b/i, '«-tion» suena «shon».'],
    [/sh/i, '«sh» suena como cuando pides silencio: «shhh».'],
    [/\bh[aeiou]/i, 'La «h» se aspira suave, como soltar aire.'],
    [/\bv/i, 'La «v» se hace con los dientes sobre el labio, no como la «b».'],
    [/\bs[ptkmnlc]/i, 'Empieza directo en «s», sin añadir una «e» delante.'],
  ],
  fr: [
    [/eau/i, '«eau» suena «o».'],
    [/oi(?!n)/i, '«oi» suena «ua».'],
    [/ou/i, '«ou» suena «u».'],
    [/ch/i, '«ch» suena «sh».'],
    [/(ain|ein|in|im)(?=[^aeiouyéèênmh]|$)/i, '«in/ain» es nasal: una «e» abierta que sale por la nariz.'],
    [/(an|en|am|em)(?=[^aeiouyéèênmh]|$)/i, '«an/en» es nasal: una «a» que sale por la nariz.'],
    [/(on|om)(?=[^aeiouyéèênmh]|$)/i, '«on» es nasal: una «o» que sale por la nariz.'],
    [/œu|eu/i, '«eu»: pon labios de «o» y di «e».'],
    [/j|g[eiéè]/i, 'La «j» suena como una «sh» con vibración.'],
    [/(?<![aeoq])u(?!n|i)/i, 'La «u» francesa: pon labios de «u» y di «i».'],
  ],
  it: [
    [/gli/i, '«gli» suena parecido a «lli».'],
    [/gn/i, '«gn» suena «ñ».'],
    [/sc[ei]/i, '«sce/sci» suenan «she/shi».'],
    [/ch[ei]/i, '«che/chi» suenan «que/qui».'],
    [/c[eiè]/i, '«ce/ci» suenan «che/chi».'],
    [/g[eiè]/i, '«ge/gi» suenan como la «j» inglesa de «jeans».'],
    [/z/i, 'La «z» suena «ts» o «ds», nunca como la española.'],
    [/([bcdfglmnprstv])\1/i, 'La consonante doble se alarga: haz una mini-pausa.'],
  ],
  de: [
    [/sch/i, '«sch» suena «sh».'],
    [/\b(sp|st)/i, '«st/sp» al principio suenan «sht/shp».'],
    [/ei/i, '«ei» suena «ai».'],
    [/eu|äu/i, '«eu/äu» suenan «oi».'],
    [/ü/i, '«ü»: pon labios de «u» y di «i».'],
    [/ö/i, '«ö»: pon labios de «o» y di «e».'],
    [/(?<=[aou])ch/i, '«ch» aquí suena como la «j» española.'],
    [/(?<=[eiläöü])ch/i, '«ch» aquí es una «j» muy suave, casi «sh».'],
    [/z/i, 'La «z» suena «ts».'],
    [/\bw/i, 'La «w» suena como la «v» inglesa.'],
    [/\bv/i, 'La «v» aquí suena «f».'],
    [/ß/i, '«ß» es una «s» fuerte.'],
    [/\bh/i, 'La «h» se aspira.'],
  ],
  pt: [
    [/ão/i, '«ão» es nasal: «au» por la nariz.'],
    [/õe|ã/i, 'La tilde «~» hace la vocal nasal.'],
    [/lh/i, '«lh» suena «ll».'],
    [/nh/i, '«nh» suena «ñ».'],
    [/ç/i, 'La «ç» suena «s».'],
    [/ch/i, '«ch» suena «sh».'],
    [/\b(?<!['’])r|rr/i, 'La «r» fuerte suena como una «j» suave en Brasil.'],
    [/di|de\b/i, 'En Brasil, «di» y el «de» final suenan «yi».'],
    [/ti|te\b/i, 'En Brasil, «ti» y el «te» final suenan «chi».'],
    [/j|g[eiê]/i, 'La «j» suena como una «sh» con vibración.'],
  ],
  ca: [
    [/ny/i, '«ny» suena «ñ».'],
    [/l·l/i, '«l·l» es una «l» larga.'],
    [/ç/i, 'La «ç» suena «s».'],
    [/(ig|tx)\b/i, 'El final suena «ch».'],
    [/(?<=[aeiou])ix|\bx/i, 'Suena «sh».'],
    [/j|g[eièé]/i, 'Suena como una «sh» con vibración.'],
  ],
  nl: [
    [/ui/i, '«ui»: di «au» con los labios redondos y hacia delante.'],
    [/ij|ei/i, '«ij/ei» suenan casi «ei».'],
    [/oe/i, '«oe» suena «u».'],
    [/sch/i, '«sch» es una «s» seguida de la «j» española.'],
    [/(?<!n)g|ch/i, 'La «g» suena como la «j» española.'],
    [/eu/i, '«eu»: pon labios de «o» y di «e».'],
    [/uu/i, '«uu»: pon labios de «u» y di «i».'],
  ],
  tr: [
    [/ğ/i, 'La «ğ» no suena: alarga la vocal anterior.'],
    [/ı/, 'La «ı» sin punto: di «i» con la lengua atrás.'],
    [/ş/i, 'La «ş» suena «sh».'],
    [/ç/i, 'La «ç» suena «ch».'],
    [/c/i, 'La «c» suena como la «j» inglesa de «jeans».'],
    [/ö/i, '«ö»: pon labios de «o» y di «e».'],
    [/ü/i, '«ü»: pon labios de «u» y di «i».'],
  ],
}

export function pronNote(lang, text) {
  for (const [re, note] of R[lang] ?? []) {
    const m = text.match(re)
    if (m) return typeof note === 'function' ? note(m) : note
  }
}
