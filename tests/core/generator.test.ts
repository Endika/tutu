import { expect, it } from 'vitest'
import { generateAtDepth, randomLayout } from '../../src/core/generator'
import { makeRng } from '../../src/core/rng'
import { solve } from '../../src/core/solver'

type Rng = Parameters<typeof randomLayout>[1]

// Replays fixed draws and records the bound of every int(), so each decision can be pinned.
function scripted(nexts: number[], ints: number[]) {
  const bounds: number[] = []
  const rng: Rng = {
    next: () => nexts.shift() ?? expect.unreachable('next() script exhausted'),
    int: (n) => {
      bounds.push(n)
      return ints.shift() ?? expect.unreachable('int() script exhausted')
    },
  }
  return { rng, bounds }
}

it('lays out the red car, rejects a partial overlap, and places each piece where it was drawn', () => {
  const { rng, bounds } = scripted(
    [0.49, 0.59, 0.49, 0.7, 0.5, 0.6],
    [0, 2, 1, 5, 3, 0, 5], // red head col, then (row, col) of each try
  )
  expect(randomLayout(3, rng)).toEqual([
    { id: 0, r: 2, c: 0, len: 2, o: 'H' },
    { id: 1, r: 5, c: 3, len: 3, o: 'H' },
    { id: 2, r: 0, c: 5, len: 3, o: 'V' },
  ])
  expect(bounds).toEqual([4, 6, 5, 6, 4, 4, 6])
})

it('gives up after 300 tries when the pieces cannot fit', () => {
  const inner = makeRng(1)
  let draws = 0
  const rng: Rng = {
    next: () => {
      draws++
      return inner.next()
    },
    int: (n) => {
      draws++
      return inner.int(n)
    },
  }
  randomLayout(36, rng)
  expect(draws).toBe(1 + 4 * 300)
})

it('generates an easy level whose real optimal matches its claimed depth', () => {
  const lvl = generateAtDepth(4, 2, 5, makeRng(42))
  expect(lvl).not.toBeNull()
  expect(lvl!.optimalMoves).toBeGreaterThanOrEqual(2)
  expect(lvl!.optimalMoves).toBeLessThanOrEqual(5)
  expect(solve(lvl!.board)!.moves).toBe(lvl!.optimalMoves)
})

it('is deterministic for a fixed seed', () => {
  const a = generateAtDepth(5, 2, 6, makeRng(7))
  const b = generateAtDepth(5, 2, 6, makeRng(7))
  expect(a).toEqual(b)
})

it('includes both ends of the depth window', () => {
  expect(generateAtDepth(5, 3, 3, makeRng(1))?.optimalMoves).toBe(3)
})

it('skips an unsolvable layout and keeps looking', () => {
  expect(generateAtDepth(6, 0, 100, makeRng(8))).not.toBeNull()
})

it('tries exactly maxLayouts layouts when none has a depth in range', () => {
  const together = makeRng(5)
  expect(generateAtDepth(4, 50, 60, together, 2)).toBeNull()
  const apart = makeRng(5)
  expect(generateAtDepth(4, 50, 60, apart, 1)).toBeNull()
  expect(generateAtDepth(4, 50, 60, apart, 1)).toBeNull()
  expect(together.next()).toBe(apart.next())
})
