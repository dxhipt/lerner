export type ItemKind = 'word' | 'phrase' | 'char'
export type Level = 'A1' | 'A2' | 'B1'

export interface Item {
  id: string
  kind: ItemKind
  /** Texto en el idioma que se aprende. */
  text: string
  tr?: string
  es: string
  /** Otras respuestas válidas. */
  alt?: string[]
  esAlt?: string[]
  emoji?: string
  ex?: string
  exTr?: string
  exEs?: string
  /** Forma exacta de la palabra dentro del ejemplo (para completar el hueco). */
  cloze?: string
  gender?: 'm' | 'f' | 'n' | 'c'
  note?: string
  /** Fichas ya separadas (idiomas sin espacios). */
  tokens?: string[]
  exTokens?: string[]
}

export interface StoryLine {
  text: string
  tr?: string
  es: string
  news?: { w: string; es: string }[]
}

export interface Story {
  title: string
  titleEs: string
  lines: StoryLine[]
  /** La primera opción es la correcta; la app las baraja. */
  questions: { q: string; options: string[] }[]
}

export interface Unit {
  id: string
  n: number
  level: Level
  title: string
  emoji: string
  tip?: string
  items: Item[]
  /** ids de los elementos nuevos de cada lección */
  lessons: string[][]
  story?: Story
  alphabet?: boolean
}

export interface SurvivalCategory {
  title: string
  emoji: string
  items: Item[]
}

export interface Pack {
  lang: string
  version: number
  units: Unit[]
  survival: SurvivalCategory[]
}
