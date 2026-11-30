import { it, expect } from 'vitest'
import { makeRng } from '../../src/core/rng'

it('is a fixed sequence per seed, and seed 0 is the same as seed 1', () => {
  const r = makeRng(1)
  expect(r.next()).toBeCloseTo(0.51387, 5)
  expect(r.next()).toBeCloseTo(0.17574, 5)
  expect(makeRng(0).next()).toBe(makeRng(1).next())
  expect(makeRng(7).next()).toBeCloseTo(0.59706, 5)
})
