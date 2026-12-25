import { useRef, useState } from 'react'
import { getPlayerName } from '../../lib/player-session'
import { getDatabasePlayer, queueResult } from '../../data/pending'
import { persistResult } from '../../data/persist'
import type { StoredResult } from '../../data/types'
import type { GameId, GamePhase, GameResult } from './types'
import { useGameInstance } from '../../games/instance'
import { arcadeAudio } from '../../audio/player'
import { participationKey, startGame, type StartState } from '../../data/participation'
import { queryClient } from '../../lib/query-client'

export type SaveStatus = 'local' | 'saving' | 'saved' | 'saved-no-awards' | 'error'

export function useGameSession<T extends object>(templateId: GameId) {
  const gameId = useGameInstance(templateId)
  const [phase, setPhase] = useState<GamePhase>('intro')
  const [result, setResult] = useState<GameResult<T> | null>(null)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('local')
  const [startState, setStartState] = useState<StartState>('idle')
  const starting = useRef(false)
  const localStart = useRef(0)
  const started = useRef<number | null>(null)
  const finished = useRef(false)
  const record = useRef<{ sessionId: string; playerId: string } | null>(null)
  const pending = useRef<StoredResult | null>(null)
  const saving = useRef(false)

  async function start(prepare: () => void): Promise<boolean> {
    if (started.current !== null || starting.current) return false
    const playerId = getDatabasePlayer()
    if (!playerId) { setStartState('error'); return false }
    starting.current = true
    setStartState('starting')
    try {
      const session = await startGame(playerId, gameId)
      started.current = Date.parse(session.startedAt)
      localStart.current = Date.now()
      record.current = { playerId, sessionId: session.sessionId }
      queryClient.setQueryData<string[]>(participationKey(playerId), old => [...new Set([...(old ?? []), gameId])])
      void queryClient.invalidateQueries({ queryKey: participationKey(playerId) })
    } catch (error) {
      const played = error instanceof Error && error.message === 'GAME_ALREADY_PLAYED'
      const archived = error instanceof Error && error.message === 'PLAYER_ARCHIVED'
      if (played) void queryClient.invalidateQueries({ queryKey: participationKey(playerId) })
      setStartState(played ? 'played' : archived ? 'archived' : 'error')
      return false
    } finally { starting.current = false }
    prepare()
    setStartState('idle')
    finished.current = false
    arcadeAudio.setPhase('playing'); arcadeAudio.effect('gameStart')
    setPhase('playing')
    return true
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
    const elapsed = Math.max(0, Date.now() - localStart.current)
    const end = started.current + elapsed
    const completed: GameResult<T> = { playerName: getPlayerName(), gameId, score, startedAt: new Date(started.current).toISOString(),
      completedAt: new Date(end).toISOString(), durationMs: elapsed, stats }
    setResult(completed)
    arcadeAudio.setPhase('results')
    const details = stats as Record<string, unknown>
    const won = templateId === 'brain-rush' || details.quizCompleted === true ||
      details.highestCompletedLevel === 10 || details.levelsCompleted === 3 || details.escaped === true
    arcadeAudio.effect(won ? 'victory' : 'failure')
    setPhase('results')
    if (record.current) {
      const stored: StoredResult = { ...record.current, gameId, templateId, score, startedAt: completed.startedAt,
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
    setStartState('idle')
    setResult(null)
    setPhase('intro')
    arcadeAudio.setPhase('menu')
  }
  return { phase, result, start, startState, finish, replay, saveStatus, retrySave }
}
