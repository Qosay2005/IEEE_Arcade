export type BuiltinGameId = 'brain-rush' | 'reaction' | 'memory' | 'escape-room'
export type GameId = string
export type GamePhase = 'intro' | 'playing' | 'results'
export interface GameResult<T extends object> {
  playerName: string | null
  gameId: GameId
  score: number
  startedAt: string
  completedAt: string
  durationMs: number
  stats: T
}
export interface ResultRow { label: string; value: string | number }
