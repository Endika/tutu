import { it, expect } from 'vitest'
import { isGenerateRequest } from '../../src/worker/protocol'

const valid = { id: 1, pieceCount: 9, lo: 8, hi: 14 }

it('accepts a well-formed request, with and without maxLayouts', () => {
  expect(isGenerateRequest(valid)).toBe(true)
  expect(isGenerateRequest({ ...valid, maxLayouts: 80 })).toBe(true)
})

it.each(['id', 'pieceCount', 'lo', 'hi'])(
  'rejects a request missing %s or with it mistyped',
  (k) => {
    expect(isGenerateRequest({ ...valid, [k]: undefined })).toBe(false)
    expect(isGenerateRequest({ ...valid, [k]: '9' })).toBe(false)
  },
)

it('rejects a mistyped maxLayouts', () => {
  expect(isGenerateRequest({ ...valid, maxLayouts: '80' })).toBe(false)
})

it('rejects null and undefined', () => {
  expect(isGenerateRequest(null)).toBe(false)
  expect(isGenerateRequest(undefined)).toBe(false)
})
