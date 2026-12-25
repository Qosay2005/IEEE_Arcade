import { clearDatabasePlayer } from '../data/pending'
import { restorePlayer } from './remembered-player'

const PLAYER_KEY = 'itriple-arcade-player'
export function getPlayerName(): string | null {
  restorePlayer()
  return sessionStorage.getItem(PLAYER_KEY)?.trim() || null
}
export function setPlayerName(name: string) {
  sessionStorage.setItem(PLAYER_KEY, name.trim())
}
export function clearPlayerName() {
  sessionStorage.removeItem(PLAYER_KEY)
  clearDatabasePlayer()
}
