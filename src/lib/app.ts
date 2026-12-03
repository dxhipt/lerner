import { createContext, useContext } from 'react'
import type { LangRow, Settings } from './db'
import type { PathNode } from './exercises'
import type { Pack } from './types'

export type View =
  | { name: 'lesson'; node: PathNode }
  | { name: 'story'; node: PathNode }
  | { name: 'review' }
  | { name: 'hard' }
  | { name: 'survival' }
  | { name: 'survivalPractice'; category: number }
  | { name: 'words' }
  | { name: 'listen' }
  | { name: 'tips' }
  | { name: 'reports' }
  | { name: 'addLang' }
export type Tab = 'home' | 'practice' | 'progress' | 'settings'

export interface AppCtx {
  code: string
  pack: Pack
  langRow: LangRow
  langs: LangRow[]
  settings: Settings
  hideTr: boolean
  open: (v: View) => void
  close: () => void
}
export const Ctx = createContext<AppCtx | null>(null)
export const useApp = () => {
  const c = useContext(Ctx)
  if (!c) throw new Error('useApp fuera de la app')
  return c
}
