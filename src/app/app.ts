import type { Level, Move } from '../core/types'
import { isWin } from '../core/board'
import { solve } from '../core/solver'
import { nextLevelAsync, willGenerate } from '../levels/source'
import { createScene } from '../render/scene'
import type { SceneController } from '../render/scene'
import { Audio } from '../audio/audio'
import { WebPlayer } from '../audio/web-player'
import { load, save } from '../state/persistence'
import { setLang, detectLang } from '../i18n/index'
import { startPlay, playMove, undo, reset, startLang } from './play'
import type { PlayState } from './play'
import {
  buildHud,
  updateCounters,
  showWin,
  hideWin,
  refreshLabels,
  updateMuteLabel,
  updateMusicLabel,
  showLoading,
  hideLoading,
  showLoadError,
} from './hud'

export async function startApp(): Promise<void> {
  const saved = load()
  const lang = startLang(saved.lang, detectLang)
  setLang(lang)

  const canvas = document.getElementById('scene') as HTMLCanvasElement
  const hudEl = document.getElementById('hud') as HTMLDivElement

  const scene: SceneController = createScene(canvas)
  const audio = new Audio(new WebPlayer(), saved.muted, !saved.musicOff)

  let levelIndex = saved.levelIndex
  let play: PlayState = startPlay([])
  let musicStarted = false
  let currentLang = lang

  function persistState(): void {
    save({
      levelIndex,
      muted: audio.isMuted(),
      lang: currentLang,
      musicOff: !audio.isMusicEnabled(),
    })
  }

  function tryStartMusic(): void {
    if (!musicStarted && !audio.isMuted()) {
      musicStarted = true
      audio.music()
    }
  }

  async function loadLevel(index: number, onLoaded?: () => void): Promise<void> {
    const generating = willGenerate(index)
    if (generating) showLoading()
    let lvl: Level
    try {
      lvl = await nextLevelAsync(index)
    } catch (err) {
      console.error(err)
      showLoadError(() => void loadLevel(index, onLoaded))
      return
    }
    if (generating) hideLoading()
    play = startPlay(lvl.board)
    hideWin()
    scene.renderBoard(play.board)
    updateCounters(index, play.history.length)
    levelIndex = index
    onLoaded?.()
  }

  scene.setOnMove((move: Move) => {
    play = playMove(play, move)
    audio.slide()
    scene.renderBoard(play.board)
    updateCounters(levelIndex, play.history.length)
    if (isWin(play.board)) {
      audio.victory()
      showWin()
    }
  })

  scene.setOnBlocked(() => {
    audio.horn()
  })

  const handlers = {
    onReset(): void {
      play = reset(play)
      hideWin()
      scene.renderBoard(play.board)
      updateCounters(levelIndex, 0)
    },
    onUndo(): void {
      const back = undo(play)
      if (!back) return
      play = back
      hideWin()
      scene.renderBoard(play.board)
      updateCounters(levelIndex, play.history.length)
    },
    onHint(): void {
      const s = solve(play.board)
      if (s?.hint) scene.highlightHint(s.hint)
    },
    onNext(): void {
      // Saved only here, not in loadLevel: the start-up load must never write, or an unreadable
      // save would be overwritten with level 0 before the player has done anything.
      void loadLevel(levelIndex + 1, persistState)
    },
    onMuteToggle(): void {
      audio.setMuted(!audio.isMuted())
      if (!audio.isMuted()) {
        musicStarted = true
        audio.music() // resumes the loop if music is enabled
      }
      updateMuteLabel(audio.isMuted())
      persistState()
    },
    onMusicToggle(): void {
      audio.setMusicEnabled(!audio.isMusicEnabled())
      if (audio.isMusicEnabled()) musicStarted = true
      updateMusicLabel(audio.isMusicEnabled())
      persistState()
    },
    onLangChange(code: string): void {
      currentLang = code
      setLang(code)
      persistState()
      refreshLabels({
        ...handlers,
        isMuted: () => audio.isMuted(),
        getLevelIndex: () => levelIndex,
        getMoveCount: () => play.history.length,
        getCurrentLang: () => currentLang,
        isWon: () => play.won,
      })
    },
    isMuted(): boolean {
      return audio.isMuted()
    },
    isMusicEnabled(): boolean {
      return audio.isMusicEnabled()
    },
    getLevelIndex(): number {
      return levelIndex
    },
    getMoveCount(): number {
      return play.history.length
    },
    getCurrentLang(): string {
      return currentLang
    },
    isWon(): boolean {
      return play.won
    },
  }

  buildHud(hudEl, handlers)

  const firstGestureTarget: (EventTarget | null)[] = [canvas, hudEl]
  const onFirstGesture = (): void => {
    tryStartMusic()
    for (const target of firstGestureTarget) {
      target?.removeEventListener('pointerdown', onFirstGesture)
    }
  }
  for (const target of firstGestureTarget) {
    target?.addEventListener('pointerdown', onFirstGesture)
  }

  await loadLevel(levelIndex)
}
