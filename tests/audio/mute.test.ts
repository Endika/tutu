import { it, expect } from 'vitest'
import { Audio } from '../../src/audio/audio'
import type { Player } from '../../src/audio/audio'

function fake() {
  const calls: string[] = []
  const player: Player = {
    play: (n) => {
      calls.push(`play:${n}`)
    },
    startMusic: () => {
      calls.push('startMusic')
    },
    stopMusic: () => {
      calls.push('stopMusic')
    },
  }
  return { player, calls }
}

it('plays sounds when unmuted', () => {
  const { player, calls } = fake()
  const a = new Audio(player)
  a.horn()
  a.slide()
  a.victory()
  a.music()
  expect(calls).toEqual(['play:horn', 'play:slide', 'play:victory', 'startMusic'])
})

it('is silent when muted and stops music on mute', () => {
  const { player, calls } = fake()
  const a = new Audio(player, false)
  a.music()
  a.setMuted(true) // should stop music
  a.horn()
  a.slide()
  a.victory() // should produce nothing
  expect(calls).toEqual(['startMusic', 'stopMusic'])
  expect(a.isMuted()).toBe(true)
})

it('unmuting does not stop the music', () => {
  const { player, calls } = fake()
  const a = new Audio(player, true)
  a.setMuted(false)
  expect(calls).toEqual([])
  expect(a.isMuted()).toBe(false)
})

it('music can be switched off apart from the sound effects', () => {
  const { player, calls } = fake()
  const a = new Audio(player)
  a.setMusicEnabled(false)
  a.music()
  a.slide()
  expect(a.isMusicEnabled()).toBe(false)
  expect(calls).toEqual(['stopMusic', 'play:slide'])
  a.setMusicEnabled(true)
  expect(a.isMusicEnabled()).toBe(true)
  expect(calls.at(-1)).toBe('startMusic')
})

it('turning music on while muted stays silent', () => {
  const { player, calls } = fake()
  const a = new Audio(player, true, false)
  a.setMusicEnabled(true)
  expect(calls).toEqual([])
})
