// Datos fijos de cada idioma. Lo usan la app y los scripts de contenido.
export interface LangInfo {
  code: string
  name: string
  flag: string
  /** Código BCP-47 para voz y reconocimiento. */
  speech: string
  /** Artículos o partículas iniciales que no forman parte del núcleo de la palabra. */
  articles: string[]
  rtl?: boolean
  /** Se escribe sin espacios entre palabras. */
  noSpaces?: boolean
  /** Alfabeto distinto del latino: hay transcripción. */
  script?: string
  translitName?: string
}

export const LANGS: LangInfo[] = [
  { code: 'en', name: 'Inglés', flag: '🇬🇧', speech: 'en-US', articles: ['to ', 'the ', 'an ', 'a '] },
  { code: 'fr', name: 'Francés', flag: '🇫🇷', speech: 'fr-FR', articles: ['le ', 'la ', 'les ', 'un ', 'une ', 'des ', "l'", 'se ', "s'"] },
  { code: 'it', name: 'Italiano', flag: '🇮🇹', speech: 'it-IT', articles: ['il ', 'lo ', 'la ', 'i ', 'gli ', 'le ', 'un ', 'una ', "un'", "l'"] },
  { code: 'de', name: 'Alemán', flag: '🇩🇪', speech: 'de-DE', articles: ['der ', 'die ', 'das ', 'ein ', 'eine ', 'sich '] },
  { code: 'pt', name: 'Portugués', flag: '🇧🇷', speech: 'pt-BR', articles: ['o ', 'a ', 'os ', 'as ', 'um ', 'uma '] },
  { code: 'ca', name: 'Catalán', flag: '🟨', speech: 'ca-ES', articles: ['el ', 'la ', 'els ', 'les ', 'un ', 'una ', "l'"] },
  { code: 'nl', name: 'Neerlandés', flag: '🇳🇱', speech: 'nl-NL', articles: ['de ', 'het ', 'een ', 'zich '] },
  { code: 'ja', name: 'Japonés', flag: '🇯🇵', speech: 'ja-JP', articles: [], noSpaces: true, script: 'kana y kanji', translitName: 'romaji' },
  { code: 'ko', name: 'Coreano', flag: '🇰🇷', speech: 'ko-KR', articles: [], script: 'hangul', translitName: 'romanización' },
  { code: 'zh', name: 'Chino mandarín', flag: '🇨🇳', speech: 'zh-CN', articles: [], noSpaces: true, script: 'caracteres chinos', translitName: 'pinyin' },
  { code: 'ru', name: 'Ruso', flag: '🇷🇺', speech: 'ru-RU', articles: [], script: 'alfabeto cirílico', translitName: 'transcripción' },
  { code: 'ar', name: 'Árabe', flag: '🇸🇦', speech: 'ar-SA', articles: ['ال'], rtl: true, script: 'alfabeto árabe', translitName: 'transcripción' },
  { code: 'tr', name: 'Turco', flag: '🇹🇷', speech: 'tr-TR', articles: [] },
]

export const langInfo = (code: string): LangInfo => {
  const l = LANGS.find((x) => x.code === code)
  if (!l) throw new Error(`Idioma desconocido: ${code}`)
  return l
}

export function stripArticle(text: string, code: string): string {
  const low = text.toLowerCase()
  for (const a of langInfo(code).articles) if (low.startsWith(a) && text.length > a.length) return text.slice(a.length)
  return text
}
