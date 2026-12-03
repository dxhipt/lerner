// Transcripción automática para ruso, coreano y chino. (Japonés y árabe la llevan escrita en el contenido.)
import { customPinyin, pinyin } from 'pinyin-pro'

// Correcciones al diccionario: tonos neutros habituales y caracteres con dos lecturas.
customPinyin({
  '大城市': 'dà chéng shì',
  '谢谢': 'xiè xie',
  '学生': 'xué sheng',
  '对不起': 'duì bu qǐ',
  '聪明': 'cōng ming',
  '一点儿': 'yì diǎn r',
  '一会儿': 'yí huì r',
  '子': 'zi',
  '只': 'zhǐ',
  '一只': 'yì zhī',
  '这只': 'zhè zhī',
  '得走了': 'děi zǒu le',
  '有空': 'yǒu kòng',
  '空房间': 'kòng fáng jiān',
  '空闲': 'kòng xián',
  '回答得': 'huí dá de',
  '说得': 'shuō de',
  '跳得': 'tiào de',
  '睡得': 'shuì de',
  '东西': 'dōng xi',
  '朋友': 'péng you',
  '名字': 'míng zi',
  '窗户': 'chuāng hu',
  '衣服': 'yī fu',
  '眼睛': 'yǎn jing',
  '耳朵': 'ěr duo',
  '胳膊': 'gē bo',
  '舒服': 'shū fu',
  '消息': 'xiāo xi',
  '认识': 'rèn shi',
  '明白': 'míng bai',
  '先生': 'xiān sheng',
  '客气': 'kè qi',
  '意思': 'yì si',
  '有意思': 'yǒu yì si',
  '地方': 'dì fang',
  '时候': 'shí hou',
  '什么时候': 'shén me shí hou',
  '有时候': 'yǒu shí hou',
  '晚上': 'wǎn shang',
  '早上': 'zǎo shang',
  '丈夫': 'zhàng fu',
  '葡萄': 'pú tao',
  '看看': 'kàn kan',
  '休息': 'xiū xi',
  '桌子上': 'zhuō zi shang',
  '地板上': 'dì bǎn shang',
  '沙发上': 'shā fā shang',
  '街上': 'jiē shang',
  '麻烦': 'má fan',
  '外婆': 'wài pó',
  '大夫': 'dài fu',
})

const RU = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' }
function ru(t) {
  let out = ''
  for (let i = 0; i < t.length; i++) {
    const c = t[i]
    const l = c.toLowerCase()
    let r = RU[l]
    if (r === undefined) { out += c; continue }
    if (l === 'е' && (i === 0 || /[^а-яё]|[аеёиоуыэюяьъ]/i.test(t[i - 1]))) r = 'ye'
    out += c !== l && r ? r[0].toUpperCase() + r.slice(1) : r
  }
  return out.replace(/\b([Cc])hto\b/g, (_, c) => (c === 'C' ? 'Shto' : 'shto'))
}

const L = ['g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h']
const V = ['a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i']
// Consonante final: [sonido al final, sonido si sigue una vocal]
const T = [['', ''], ['k', 'g'], ['k', 'kk'], ['k', 'ks'], ['n', 'n'], ['n', 'nj'], ['n', 'n'], ['t', 'd'], ['l', 'r'], ['k', 'lg'], ['m', 'lm'], ['l', 'lb'], ['l', 'ls'], ['l', 'lt'], ['p', 'lp'], ['l', 'r'], ['m', 'm'], ['p', 'b'], ['p', 'ps'], ['t', 's'], ['t', 'ss'], ['ng', 'ng'], ['t', 'j'], ['t', 'ch'], ['k', 'k'], ['t', 't'], ['p', 'p'], ['', '']]
function ko(t) {
  const s = [...t].map((c) => {
    const n = c.charCodeAt(0) - 0xac00
    return n >= 0 && n < 11172 ? [Math.floor(n / 588), Math.floor((n % 588) / 28), n % 28] : c
  })
  let out = ''
  for (let i = 0; i < s.length; i++) {
    const x = s[i]
    if (typeof x === 'string') { out += x; continue }
    const prev = s[i - 1]
    const next = s[i + 1]
    let ini = L[x[0]]
    if (Array.isArray(prev)) {
      const pf = T[prev[2]][0]
      if (x[0] === 5 && pf) ini = pf === 'l' || prev[2] === 4 ? 'l' : 'n'
      if (x[0] === 2 && pf === 'l') ini = 'l'
      if ([6, 15, 27].includes(prev[2])) ini = { 0: 'k', 3: 't', 12: 'ch' }[x[0]] ?? ini // ㅎ final aspira
    }
    out += ini + V[x[1]]
    if (!x[2]) continue
    if (!Array.isArray(next)) { out += T[x[2]][0]; continue }
    if (next[0] === 11) { out += T[x[2]][1]; continue }
    let f = T[x[2]][0]
    if ([2, 5, 6].includes(next[0])) f = { k: 'ng', t: 'n', p: 'm' }[f] ?? f
    if (x[2] === 4 && next[0] === 5) f = 'l'
    if (x[2] === 27 && next[0] === 2) f = 'n'
    out += f
  }
  return out
}

const zh = (t) =>
  pinyin(t, { type: 'array', nonZh: 'consecutive' })
    .join(' ')
    .replace(/[，、]/g, ',')
    .replace(/。/g, '.')
    .replace(/？/g, '?')
    .replace(/！/g, '!')
    .replace(/：/g, ':')
    .replace(/“\s+/g, '“')
    .replace(/\s+”/g, '”')
    .replace(/ r(?=\s|$)/g, 'r')
    .replace(/ān nà/g, 'Ān Nà')
    .replace(/lái ào/g, 'Lái Ào')
    .replace(/\s+([,.?!:])/g, '$1')
    .trim()

export const translit = { ru, ko, zh }
