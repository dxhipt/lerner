import { langInfo, stripArticle } from './languages'
import type { Outcome } from './srs'

export interface Check { result: Outcome; hint?: string }

const ES_ARTICLES = /^(el|la|los|las|un|una|unos|unas) /

/** Quita mayúsculas, puntuación y espacios de más. */
export function normalize(s: string): string {
  return s
    .normalize('NFC')
    .toLowerCase()
    .replace(/[’‘`´]/g, "'")
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[ً-ْـ]/g, '') // vocales breves árabes
    .replace(/[.,;:!?¡¿«»"“”「」『』…。、，！？：؟،・—–]/g, ' ')
    .replace(/-/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Contracciones inglesas → forma completa, para que «I'm» e «I am» valgan igual. */
const expandEn = (s: string) =>
  s
    .replace(/\bcan't\b|\bcannot\b/g, 'can not')
    .replace(/\bwon't\b/g, 'will not')
    .replace(/n't\b/g, ' not')
    .replace(/'m\b/g, ' am')
    .replace(/'re\b/g, ' are')
    .replace(/'ll\b/g, ' will')
    .replace(/'ve\b/g, ' have')
    .replace(/\b(what|where|who|how|it|he|she|that|there|here)'s\b/g, '$1 is')

const bare = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .normalize('NFC')
    .replace(/ß/g, 'ss')
    .replace(/œ/g, 'oe')
    .replace(/ı/g, 'i')
    .replace(/·/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')

/** Transcripción sin tonos, acentos, espacios ni vocales largas. */
const bareTr = (s: string) => bare(normalize(s)).replace(/[\s'ʿʾ]/g, '').replace(/ou|oo/g, 'o').replace(/uu/g, 'u').replace(/aa/g, 'a').replace(/ii|ee/g, 'i')

export function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    row = next
  }
  return row[b.length]
}

const tolerance = (len: number) => (len < 5 ? 0 : len < 12 ? 1 : 2)

/**
 * Corrige una respuesta escrita.
 * @param lang idioma de la respuesta ('es' si se responde en español)
 * @param tr   transcripción, que también vale en idiomas con otro alfabeto
 */
export function checkAnswer(input: string, accepted: string[], lang: string, tr?: string): Check {
  const prep = (s: string) => (lang === 'en' ? expandEn(normalize(s)) : normalize(s))
  const noArticle = (s: string) => (lang === 'es' ? s.replace(ES_ARTICLES, '') : stripArticle(s, lang))
  const me = prep(input)
  if (!me) return { result: 'wrong' }
  const options = accepted.map(prep).filter(Boolean)

  if (options.includes(me)) return { result: 'ok' }
  if (lang !== 'es' && langInfo(lang).noSpaces && options.some((o) => o.replace(/ /g, '') === me.replace(/ /g, ''))) return { result: 'ok' }
  if (tr && bareTr(tr) === bareTr(input)) return { result: 'ok' }
  // En español el artículo no importa, y en inglés tampoco el «to» o «the».
  if ((lang === 'es' || lang === 'en') && options.some((o) => noArticle(o) === noArticle(me))) return { result: 'ok' }
  if (options.some((o) => bare(o) === bare(me))) return { result: 'almost', hint: 'Casi: ojo con la tilde' }
  if (options.some((o) => bare(noArticle(o)) === bare(noArticle(me)))) return { result: 'almost', hint: 'Casi: ojo con el artículo' }
  // En coreano se compara letra a letra, no sílaba a sílaba.
  const letters = (s: string) => (lang === 'ko' ? s.normalize('NFD') : bare(s))
  for (const o of options)
    if (Math.min(distance(letters(o), letters(me)), distance(letters(noArticle(o)), letters(noArticle(me)))) <= tolerance(noArticle(o).length))
      return { result: 'almost', hint: 'Casi: revisa una letra' }
  return { result: 'wrong' }
}

/** Para voz: basta con que se reconozca la mayor parte de la frase. */
export function spokenMatches(heard: string, target: string, lang: string): boolean {
  const a = bare(normalize(heard)).replace(/ /g, '')
  const b = bare(normalize(target)).replace(/ /g, '')
  return checkAnswer(heard, [target], lang).result !== 'wrong' || distance(a, b) <= Math.ceil(b.length * 0.3)
}
