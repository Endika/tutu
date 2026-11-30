import { it, expect } from 'vitest'
import { levelToParams } from '../../src/core/difficulty'

it.each([
  { n: 1, params: { targetLo: 2, targetHi: 5, pieceCount: 4 } },
  { n: 4, params: { targetLo: 4, targetHi: 7, pieceCount: 5 } },
  { n: 7, params: { targetLo: 6, targetHi: 9, pieceCount: 6 } },
  { n: 200, params: { targetLo: 30, targetHi: 33, pieceCount: 13 } },
])('level $n ramps to $params', ({ n, params }) => {
  expect(levelToParams(n)).toEqual(params)
})
