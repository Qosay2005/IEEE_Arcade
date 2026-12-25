import { useRef, useState } from 'react'
import { getPlayerName } from '../../lib/player-session'
import { getDatabasePlayer, queueResult } from '../../data/pending'
import { persistResult } from '../../data/persist'
import type { StoredResult } from '../../data/types'
import type { GameId, GamePhase, GameResult } from './types'

export type SaveStatus = 'local' | 'saving' | 'saved' | 'saved-no-awards' | 'error'

export function useGameSession<T extends object>(gameId: GameId) {
  const [phase, setPhase] = useState<GamePhase>('intro')
  const [result, setResult] = useState<GameResult<T> | null>(null)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('local')
  const started = useRef<number | null>(null)
  const finished = useRef(false)
  const record = useRef<{ sessionId: string; playerId: string } | null>(null)
  const pending = useRef<StoredResult | null>(null)
  const saving = useRef(false)

  function start() {
    if (started.current !== null) return
    started.current = Date.now()
    const playerId = getDatabasePlayer()
    record.current = playerId && typeof crypto.randomUUID === 'function' ? { playerId, sessionId: crypto.randomUUID() } : null
    finished.current = false
    setPhase('playing')
  }
  async function retrySave() {
    if (!pending.current || saving.current) return
    saving.current = true
    setSaveStatus('saving')
    try {
      const awardsSaved = await persistResult(pending.current)
      setSaveStatus(awardsSaved ? 'saved' : 'saved-no-awards')
      pending.current = null
    } catch { setSaveStatus('error') }
    finally { saving.current = false }
  }
  function finish(score: number, stats: T) {
    if (started.current === null || finished.current) return
    finished.current = true
    const end = Date.now()
    const completed: GameResult<T> = { playerName: getPlayerName(), gameId, score, startedAt: new Date(started.current).toISOString(),
      completedAt: new Date(end).toISOString(), durationMs: Math.max(0, end - started.current), stats }
    setResult(completed)
    setPhase('results')
    if (record.current) {
      const stored: StoredResult = { ...record.current, gameId, score, startedAt: completed.startedAt,
        completedAt: completed.completedAt, durationMs: completed.durationMs, stats }
      pending.current = stored
      queueResult(stored)
      void retrySave()
    }
  }
  function replay() {
    started.current = null
    finished.current = false
    record.current = null
    pending.current = null
    setSaveStatus('local')
    setResult(null)
    setPhase('intro')
  }
  return { phase, result, start, finish, replay, saveStatus, retrySave }
}
