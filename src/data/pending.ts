import type { StoredResult } from './types'
import { forgetRememberedPlayer, restorePlayer } from '../lib/remembered-player'

const PENDING = 'itriple-pending-results'
const PLAYER_ID = 'itriple-database-player'
export function getDatabasePlayer() { restorePlayer(); return sessionStorage.getItem(PLAYER_ID) }
export function setDatabasePlayer(id: string) { sessionStorage.setItem(PLAYER_ID, id) }
export function clearDatabasePlayer() { sessionStorage.removeItem(PLAYER_ID); forgetRememberedPlayer() }
export function pendingResults(): StoredResult[] {
  try { return JSON.parse(sessionStorage.getItem(PENDING) ?? '[]') as StoredResult[] } catch { return [] }
}
export function queueResult(result: StoredResult) {
  const list = pendingResults().filter(item => item.sessionId !== result.sessionId)
  sessionStorage.setItem(PENDING, JSON.stringify([...list, result]))
}
export function removePending(id: string) {
  sessionStorage.setItem(PENDING, JSON.stringify(pendingResults().filter(item => item.sessionId !== id)))
}
