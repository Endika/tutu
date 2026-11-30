import { it, expect } from 'vitest'
import type { Board } from '../../src/core/types'
import { startPlay, playMove, undo, reset, startLang } from '../../src/app/play'

const board: Board = [{ id: 0, r: 2, c: 2, len: 2, o: 'H' }]
const slide = (nc: number) => ({ idx: 0, nr: 2, nc })

it('starts with the level untouched, no history and not won', () => {
  expect(startPlay(board)).toEqual({ start: board, board, history: [], won: false })
})

it('a move records the previous board and leaves the start and the old board alone', () => {
  const first = startPlay(board)
  const next = playMove(first, slide(3))
  expect(next.board[0]!.c).toBe(3)
  expect(next.history).toEqual([board])
  expect(next.start).toBe(first.start)
  expect(next.won).toBe(false)
  expect(first.board[0]!.c).toBe(2)
  expect(first.history).toEqual([])
})

it('winning marks the play as won, and it stays won when the red car slides back', () => {
  const won = playMove(startPlay(board), slide(4))
  expect(won.won).toBe(true)
  expect(playMove(won, slide(3)).won).toBe(true)
})

it('undo takes back one move, and a won play is no longer won', () => {
  const afterOne = playMove(startPlay(board), slide(3))
  const won = playMove(afterOne, slide(4))
  const back = undo(won)!
  expect(back.board).toBe(afterOne.board)
  expect(back.history).toEqual([board])
  expect(back.won).toBe(false)
  expect(undo(undo(back)!)).toBeNull()
})

it('there is nothing to undo before the first move', () => {
  expect(undo(startPlay(board))).toBeNull()
})

it('reset returns to the start board with a clean slate', () => {
  const won = playMove(playMove(startPlay(board), slide(3)), slide(4))
  expect(reset(won)).toEqual(startPlay(board))
})

it.each([
  { saved: 'es', lang: 'es' },
  { saved: 'xx', lang: 'detected' },
  { saved: '', lang: 'detected' },
  { saved: 'constructor', lang: 'detected' },
  { saved: undefined, lang: 'detected' },
])('start-up language for saved $saved is $lang', ({ saved, lang }) => {
  expect(startLang(saved, () => 'detected')).toBe(lang)
})
