import { it, expect, vi, afterEach } from 'vitest'
import {
  createAsyncSource,
  nextLevelAsync,
  tailParams,
  willGenerate,
} from '../../src/levels/source'
import type { LevelWorker } from '../../src/levels/source'
import type { Level } from '../../src/core/types'
import type { GenerateRequest } from '../../src/worker/protocol'
import { bankLevel, bankSize } from '../../src/levels/bank'

afterEach(() => {
  vi.unstubAllGlobals()
})

it.each([
  { index: 0, params: { pieceCount: 4, lo: 2, hi: 8 } },
  { index: 3, params: { pieceCount: 5, lo: 4, hi: 10 } },
  { index: 13, params: { pieceCount: 8, lo: 8, hi: 16 } },
  { index: bankSize, params: { pieceCount: 9, lo: 8, hi: 16 } },
])('tail params for level index $index', ({ index, params }) => {
  expect(tailParams(index)).toEqual(params)
})

it('only levels past the bank need generating', () => {
  expect(willGenerate(bankSize - 1)).toBe(false)
  expect(willGenerate(bankSize)).toBe(true)
})

class FakeWorker extends EventTarget implements LevelWorker {
  requests: GenerateRequest[] = []
  terminated = false
  postMessage(request: GenerateRequest): void {
    this.requests.push(request)
  }
  terminate(): void {
    this.terminated = true
  }
  reply(id: number, level: Level | null): void {
    this.dispatchEvent(new MessageEvent('message', { data: { id, level } }))
  }
}

function fakeSource() {
  const workers: FakeWorker[] = []
  const next = createAsyncSource(() => {
    const w = new FakeWorker()
    workers.push(w)
    return w
  })
  return { next, workers }
}

it('serves a bank level without starting a worker', async () => {
  const { next, workers } = fakeSource()
  await expect(next(0)).resolves.toBe(bankLevel(0))
  expect(workers).toHaveLength(0)
})

it('asks the worker for the tail params and resolves with its level', async () => {
  const { next, workers } = fakeSource()
  const pending = next(bankSize)
  const request = workers[0]!.requests[0]!
  expect(request).toMatchObject({ ...tailParams(bankSize), maxLayouts: 80 })
  const level = bankLevel(0)!
  workers[0]!.reply(request.id, level)
  await expect(pending).resolves.toBe(level)
})

it('recycles a level from the hard quarter of the bank when generation starves', async () => {
  const { next, workers } = fakeSource()
  const hardStart = Math.floor(bankSize * 0.75)
  for (let index = bankSize; index < bankSize + 30; index++) {
    const pending = next(index)
    const w = workers[0]!
    w.reply(w.requests.at(-1)!.id, null)
    const expected = bankLevel(hardStart + (index % (bankSize - hardStart)))
    await expect(pending).resolves.toBe(expected)
  }
})

it('ignores a reply it has no request for', async () => {
  const { next, workers } = fakeSource()
  const errors: Event[] = []
  window.addEventListener('error', (e) => errors.push(e))
  const pending = next(bankSize)
  const w = workers[0]!
  w.reply(999, bankLevel(0))
  const level = bankLevel(1)!
  w.reply(w.requests[0]!.id, level)
  w.reply(w.requests[0]!.id, level)
  await expect(pending).resolves.toBe(level)
  expect(errors).toHaveLength(0)
})

it('rejects every pending generation when the worker fails', async () => {
  const { next, workers } = fakeSource()
  const a = next(bankSize + 1)
  const b = next(bankSize + 2)
  workers[0]!.dispatchEvent(new Event('error'))
  await expect(a).rejects.toThrow('level worker failed')
  await expect(b).rejects.toThrow('level worker failed')
  expect(workers[0]!.terminated).toBe(true)
})

it('rejects the pending generation when a worker reply cannot be read', async () => {
  const { next, workers } = fakeSource()
  const a = next(bankSize + 1)
  workers[0]!.dispatchEvent(new MessageEvent('messageerror'))
  await expect(a).rejects.toThrow('level worker reply unreadable')
})

it('a retry after a failure gets a fresh worker and its level', async () => {
  const { next, workers } = fakeSource()
  const failed = next(bankSize + 1)
  workers[0]!.dispatchEvent(new Event('error'))
  await expect(failed).rejects.toThrow()

  const retry = next(bankSize + 1)
  const fresh = workers[1]!
  // A late error from the dead worker must not touch the new request.
  workers[0]!.dispatchEvent(new Event('error'))
  const level = bankLevel(0)!
  fresh.reply(fresh.requests[0]!.id, level)
  await expect(retry).resolves.toBe(level)
})

it('starts the real generator as a module worker', () => {
  const spawned: unknown[][] = []
  vi.stubGlobal(
    'Worker',
    class {
      constructor(...args: unknown[]) {
        spawned.push(args)
      }
      postMessage(): void {}
      addEventListener(): void {}
    },
  )
  void nextLevelAsync(bankSize)
  expect(String(spawned[0]![0])).toMatch(/src\/worker\/generator\.worker\.ts/)
  expect(spawned[0]![1]).toEqual({ type: 'module' })
})
