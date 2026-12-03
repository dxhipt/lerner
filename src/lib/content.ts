import { LANGS } from './languages'
import type { Item, Pack } from './types'

// Cada idioma es un fragmento aparte: solo se carga el activo, pero todos quedan guardados sin conexión.
const loaders = import.meta.glob<{ default: Pack }>('../../content/*/pack.json')
const path = (code: string) => `../../content/${code}/pack.json`

export const availableLangs = LANGS.filter((l) => path(l.code) in loaders)

const cache = new Map<string, Promise<Pack>>()
export function loadPack(code: string): Promise<Pack> {
  let p = cache.get(code)
  if (!p) {
    p = loaders[path(code)]().then((m) => m.default)
    p.catch(() => cache.delete(code))
    cache.set(code, p)
  }
  return p
}

const maps = new WeakMap<Pack, Map<string, Item>>()
/** Todos los elementos del paquete por id, incluidos los de supervivencia. */
export function itemMap(pack: Pack): Map<string, Item> {
  let m = maps.get(pack)
  if (!m) {
    m = new Map([...pack.units.flatMap((u) => u.items), ...pack.survival.flatMap((c) => c.items)].map((i) => [i.id, i]))
    maps.set(pack, m)
  }
  return m
}
