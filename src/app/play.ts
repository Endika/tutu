import type { Board, Move } from '../core/types'
import { applyMove, isWin } from '../core/board'
import { isLocale } from '../i18n/index'

export interface PlayState {
  start: Board
  board: Board
  history: Board[]
  won: boolean
}

export function startPlay(board: Board): PlayState {
  return { start: board, board, history: [], won: false }
}

// Once a level is won it stays won until undo, reset or a new level, even if the red car slides back.
export function playMove(state: PlayState, move: Move): PlayState {
  const board = applyMove(state.board, move)
  return {
    ...state,
    board,
    history: [...state.history, state.board],
    won: state.won || isWin(board),
  }
}

// null when there is nothing to take back.
export function undo(state: PlayState): PlayState | null {
  const board = state.history.at(-1)
  if (!board) return null
  return { ...state, board, history: state.history.slice(0, -1), won: false }
}

export function reset(state: PlayState): PlayState {
  return startPlay(state.start)
}

export function startLang(saved: unknown, detect: () => string): string {
  return isLocale(saved) ? saved : detect()
}
