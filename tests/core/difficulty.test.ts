import { it, expect } from 'vitest'
import { levelToParams } from '../../src/core/difficulty'

it('level 1 ramps to the easiest params', () => {
  expect(levelToParams(1)).toEqual({ targetLo: 2, targetHi: 5, pieceCount: 4 })
})
