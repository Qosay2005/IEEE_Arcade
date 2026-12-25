import { useQuery } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { leaderboard, listAchievements, listGames, playerSummary, readSettings } from './services'
import type { GameId } from '../features/shared/types'

export const dataKeys = {
  all: ['arcade-data'] as const,
  settings: ['arcade-data', 'settings'] as const,
  games: ['arcade-data', 'games'] as const,
}
export function useSettings(poll = false) {
  return useQuery({ queryKey: dataKeys.settings, queryFn: readSettings, enabled: Boolean(supabase), retry: 1, staleTime: 60000, refetchInterval: poll ? 60000 : false })
}
export function useGames() {
  return useQuery({ queryKey: dataKeys.games, queryFn: listGames, enabled: Boolean(supabase), retry: 1, staleTime: 60000 })
}
export function useLeaderboard(game: GameId | null, page: number) {
  return useQuery({ queryKey: [...dataKeys.all, 'leaderboard', game, page], queryFn: () => leaderboard(game, page, 20), enabled: Boolean(supabase), retry: 1 })
}
export function usePlayerSummary(id: string | null) {
  return useQuery({ queryKey: [...dataKeys.all, 'summary', id], queryFn: () => playerSummary(id!), enabled: Boolean(supabase && id), retry: 1 })
}
export function useAchievements() {
  return useQuery({ queryKey: [...dataKeys.all, 'achievements'], queryFn: listAchievements, enabled: Boolean(supabase), retry: 1, staleTime: 60000 })
}

