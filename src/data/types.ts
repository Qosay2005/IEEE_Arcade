import type { GameId } from '../features/shared/types'

export interface Player { id: string; display_name: string; created_at: string; updated_at: string; archived_at: string | null }
export interface GameRecord { id: GameId; name_ar: string; name_en: string; description: string; is_active: boolean; display_order: number; configuration: Record<string, unknown> }
export interface LeaderRow { player_id: string; display_name: string; rank: number; score: number; games_played: number; attempts: number; statistics: Record<string, unknown> }
export interface GameBest { game_id: GameId; best_score: number; attempts: number }
export interface RecentAttempt { id: string; game_id: GameId; score: number; completed_at: string; statistics: Record<string, unknown> }
export interface Award { player_id: string; achievement_id: string; unlocked_at: string }
export interface PlayerSummary { attempts: number; games_played: number; global_score: number; per_game: GameBest[]; recent: RecentAttempt[]; achievements: Award[] }
export interface Achievement { id: string; name_ar: string; description_ar: string; icon: string }
export interface ArcadeSettings {
  title: string; welcomeMessage: string; soundEffects: boolean; boothMode: boolean; idleSeconds: number; leaderboardVisible: boolean
  eventName: string; homepageTitle: string; homepageSubtitle: string; description: string; callToAction: string
  footerText: string; contact: string; socialUrl: string; registrationEnabled: boolean; maintenanceMode: boolean; profileVisible: boolean
}
export const contentTables = ['brain_rush_questions', 'reaction_challenges', 'memory_content', 'escape_room_content'] as const
export type ContentTable = typeof contentTables[number]
export interface ContentRecord { id: string; title: string; data: Record<string, unknown>; is_active: boolean; display_order: number; game_id?: string }
export interface StoredResult { sessionId: string; playerId: string; gameId: GameId; templateId?: string; score: number; startedAt: string; completedAt: string; durationMs: number; stats: object }

