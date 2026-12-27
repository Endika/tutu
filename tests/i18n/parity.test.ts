import { expect, it } from 'vitest'
import { detectLang, isLocale, LOCALES, setLang, t } from '../../src/i18n'
import { en } from '../../src/i18n/locales/en'
import { es } from '../../src/i18n/locales/es'

it('every locale defines every key with a non-empty string', () => {
  const keys = Object.keys(en) as (keyof typeof en)[]
  for (const [code, dict] of Object.entries(LOCALES))
    for (const k of keys) {
      expect(typeof dict[k], `${code}.${k}`).toBe('string')
      expect(dict[k].length, `${code}.${k} empty`).toBeGreaterThan(0)
    }
})
it('detects a supported browser language or falls back to en', () => {
  expect(detectLang({ language: 'es-ES' })).toBe('es')
  expect(detectLang({ language: 'eu' })).toBe('eu')
  expect(detectLang({ language: 'fr-FR' })).toBe('en') // unsupported → en
  expect(detectLang({ language: undefined })).toBe('en')
  expect(detectLang({ language: 'EU-es' })).toBe('eu')
  expect(detectLang({ language: 'co' })).toBe('en')
})
it('only own keys count as locales', () => {
  expect(isLocale('gl')).toBe(true)
  for (const code of ['xx', '', 'constructor', 'toString', '__proto__', 5, null, ['es']])
    expect(isLocale(code)).toBe(false)
})
it('setLang switches the dictionary and falls back to en for anything unknown', () => {
  setLang('es')
  expect(t('reset')).toBe(es.reset)
  setLang('constructor')
  expect(t('reset')).toBe(en.reset)
  setLang('es')
  setLang('xx')
  expect(t('reset')).toBe(en.reset)
})
