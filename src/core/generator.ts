import type { Board, Level, Orientation, Piece } from './types'
import { SIZE, EXIT_ROW } from './types'
import { cellsOf, buildGrid, decode } from './board'
import { analyze } from './solver'
import type { makeRng } from './rng'

type Rng = ReturnType<typeof makeRng>

function randomPiece(id: number, rng: Rng): Piece {
  const o: Orientation = rng.next() < 0.5 ? 'H' : 'V'
  const len = rng.next() < 0.6 ? 2 : 3
  const along = SIZE - len + 1
  const r = rng.int(o === 'H' ? SIZE : along)
  const c = rng.int(o === 'H' ? along : SIZE)
  return { id, r, c, len, o }
}

export function randomLayout(pieceCount: number, rng: Rng): Board {
  const b: Board = [{ id: 0, r: EXIT_ROW, c: rng.int(4), len: 2, o: 'H' }]
  for (let tries = 0; b.length < pieceCount && tries < 300; tries++) {
    const p = randomPiece(b.length, rng)
    const occ = buildGrid(b)
    if (cellsOf(p).every(([r, c]) => (occ[r] as number[])[c] === -1)) b.push(p)
  }
  return b
}

export function generateAtDepth(
  pieceCount: number,
  lo: number,
  hi: number,
  rng: Rng,
  maxLayouts = 60,
): Level | null {
  for (let i = 0; i < maxLayouts; i++) {
    const a = analyze(randomLayout(pieceCount, rng))
    if (!a) continue
    const inRange = [...a.byDepth].filter(([d]) => d >= lo && d <= hi)
    const picked = inRange[rng.int(inRange.length)]
    if (!picked) continue
    const [optimalMoves, pool] = picked
    const entry = pool[rng.int(pool.length)] as string
    return { board: decode(a.template, entry), optimalMoves }
  }
  return null
}
