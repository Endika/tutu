import { en } from './locales/en'
import { es } from './locales/es'
import { eu } from './locales/eu'
import { gl } from './locales/gl'
import { va } from './locales/va'
import { ca } from './locales/ca'
import type { Dict } from './locales/en'

export type { Dict }
export const LOCALES: Record<string, Dict> = { en, es, eu, gl, va, ca }
export function isLocale(code: unknown): code is string {
  return typeof code === 'string' && Object.hasOwn(LOCALES, code)
}
export function detectLang(nav: { language?: string } = navigator): string {
  const code = nav.language?.slice(0, 2).toLowerCase()
  return isLocale(code) ? code : 'en'
}
let current: Dict = en
export function setLang(code: string): void {
  current = LOCALES[isLocale(code) ? code : 'en'] as Dict
}
export function t(key: keyof Dict): string {
  return current[key]
}
