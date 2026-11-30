import { it, expect } from 'vitest'
import type { Board } from '../../src/core/types'
import { solve, analyze } from '../../src/core/solver'
import { applyMove, encode } from '../../src/core/board'
import { bankLevel } from '../../src/levels/bank'

const walled: Board = [
  { id: 0, r: 2, c: 0, len: 2, o: 'H' },
  { id: 1, r: 0, c: 2, len: 3, o: 'V' },
  { id: 2, r: 3, c: 2, len: 3, o: 'V' },
]
const frozenWon: Board = [
  { id: 0, r: 2, c: 4, len: 2, o: 'H' },
  { id: 1, r: 0, c: 3, len: 3, o: 'V' },
  { id: 2, r: 3, c: 3, len: 3, o: 'V' },
]

it('solves a one-move board with the right hint', () => {
  const b: Board = [{ id: 0, r: 2, c: 2, len: 2, o: 'H' }]
  expect(solve(b)).toEqual({ moves: 1, hint: { idx: 0, nr: 2, nc: 4 } })
})

it('needs no move on a won board', () => {
  expect(solve(frozenWon)).toEqual({ moves: 0, hint: null })
})

it('hints a first move that leaves one step less to solve', () => {
  const board = bankLevel(45)!.board
  const { moves, hint } = solve(board)!
  expect(moves).toBeGreaterThan(2)
  expect(solve(applyMove(board, hint!))!.moves).toBe(moves - 1)
})

it('returns null for an unsolvable board, from solve and from analyze', () => {
  expect(solve(walled)).toBeNull()
  expect(analyze(walled)).toBeNull()
})

it('analyze depth of the start equals solve() moves', () => {
  const b: Board = [
    { id: 0, r: 2, c: 0, len: 2, o: 'H' },
    { id: 1, r: 0, c: 3, len: 3, o: 'V' },
  ]
  const result = solve(b)
  expect(result).not.toBeNull()
  const a = analyze(b)
  expect(a).not.toBeNull()
  const startEnc = encode(b)
  const depthEntry = [...a!.byDepth.entries()].find(([, list]) => list.includes(startEnc))
  expect(depthEntry).toBeDefined()
  expect(depthEntry![0]).toBe(result!.moves)
})

it('analyze labels every state of the component exactly once, depth by depth', () => {
  const a = analyze(bankLevel(20)!.board)!
  const depths = [...a.byDepth.keys()]
  expect(depths).toEqual(depths.map((_, i) => i))
  const labelled = [...a.byDepth.values()]
  expect(labelled.every((list) => list.length > 0)).toBe(true)
  expect(labelled.flat()).toHaveLength(a.states)
  expect(new Set(labelled.flat()).size).toBe(a.states)
})

it('analyze counts a won board that cannot move as a single state at depth 0', () => {
  const a = analyze(frozenWon)!
  expect(a.states).toBe(1)
  expect([...a.byDepth]).toEqual([[0, [encode(frozenWon)]]])
})
