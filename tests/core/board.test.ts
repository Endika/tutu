import { it, expect } from 'vitest'
import type { Board } from '../../src/core/types'
import { isWin, applyMove, encode, decode } from '../../src/core/board'

it('detects a win only when the red car reaches cols 4-5', () => {
  const red: Board = [{ id: 0, r: 2, c: 0, len: 2, o: 'H' }]
  expect(isWin(red)).toBe(false)
  expect(isWin(applyMove(red, { idx: 0, nr: 2, nc: 4 }))).toBe(true)
})

it('encode is stable and arrangement-unique; decode round-trips', () => {
  const b: Board = [
    { id: 0, r: 2, c: 0, len: 2, o: 'H' },
    { id: 1, r: 0, c: 3, len: 3, o: 'V' },
  ]
  expect(encode(b)).toBe(encode([...b]))
  const moved = applyMove(b, { idx: 0, nr: 2, nc: 1 })
  expect(encode(moved)).not.toBe(encode(b))
  expect(encode(decode(b, encode(moved)))).toBe(encode(moved))
})
