import { applyMove, decode, encode, isWin, legalMoves } from './board'
import type { Board, Move } from './types'
import { SIZE } from './types'

interface Node {
  b: Board
  first: Move | null
}

// Optimal number of moves to solve, plus one optimal first move (for hints). null if unsolvable.
export function solve(start: Board): { moves: number; hint: Move | null } | null {
  if (isWin(start)) return { moves: 0, hint: null }
  // Stryker disable next-line ArrayDeclaration: re-queuing the start state only repeats work, the answer is the same
  const seen = new Set([encode(start)])
  let frontier: Node[] = [{ b: start, first: null }]
  for (let depth = 1; frontier.length; depth++) {
    const next: Node[] = []
    for (const node of frontier) {
      for (const m of legalMoves(node.b)) {
        const nb = applyMove(node.b, m)
        const k = encode(nb)
        if (seen.has(k)) continue
        seen.add(k)
        const first = node.first ?? m
        if (isWin(nb)) return { moves: depth, hint: first }
        next.push({ b: nb, first })
      }
    }
    frontier = next
  }
  return null
}

function neighbors(template: Board, e: string): string[] {
  const b = decode(template, e)
  return legalMoves(b).map((m) => encode(applyMove(b, m)))
}

// Marks every unseen neighbour of the level as seen and returns them as the next level.
function expand(template: Board, level: string[], seen: Set<string>): string[] {
  const next: string[] = []
  for (const e of level) {
    for (const ne of neighbors(template, e)) {
      if (seen.has(ne)) continue
      seen.add(ne)
      next.push(ne)
    }
  }
  return next
}

// Explore the whole (undirected) component; label every state by optimal distance to a win.
export function analyze(
  start: Board,
): { template: Board; byDepth: Map<number, string[]>; states: number } | null {
  const template = start.map((p) => ({ ...p }))
  const first = encode(start)
  const comp = new Set([first])
  // Red car (piece 0) is horizontal on the exit row, so a win is fully defined
  // by its head column — mirror isWin() in board.ts, which ignores the row.
  const isWinEnc = (e: string) => e.charCodeAt(0) % SIZE === SIZE - 2
  const wins: string[] = isWinEnc(first) ? [first] : []
  for (let frontier = [first]; frontier.length; ) {
    frontier = expand(template, frontier, comp)
    for (const e of frontier) if (isWinEnc(e)) wins.push(e)
  }
  if (!wins.length) return null
  const labelled = new Set(wins)
  const byDepth = new Map<number, string[]>([[0, wins]])
  for (let d = 1, level = wins; level.length; d++) {
    level = expand(template, level, labelled)
    if (level.length) byDepth.set(d, level)
  }
  return { template, byDepth, states: comp.size }
}
