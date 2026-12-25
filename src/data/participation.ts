import { useQuery } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { getDatabasePlayer } from './pending'
import { dataKeys } from './queries'

export const participationKey = (player: string | null) => [...dataKeys.all, 'participation', player] as const
export type StartState = 'idle' | 'starting' | 'played' | 'archived' | 'error'

export async function startGame(player: string, game: string) {
  if (!supabase) throw new Error('START_UNAVAILABLE')
  if (import.meta.env.DEV) console.debug('[arcade_start_game]', { p_player: player, p_game: game })
  const { data, error } = await supabase.rpc('arcade_start_game', { p_player: player, p_game: game }).single()
  if (error?.message === 'GAME_ALREADY_PLAYED') throw new Error('GAME_ALREADY_PLAYED')
  if (error?.message === 'PLAYER_ARCHIVED') throw new Error('PLAYER_ARCHIVED')
  const row = data as { session_id?: unknown; started_at?: unknown } | null
  if (error || !row || typeof row.session_id !== 'string' || typeof row.started_at !== 'string' ||
    !Number.isFinite(Date.parse(row.started_at))) throw new Error('START_UNAVAILABLE')
  return { sessionId: row.session_id, startedAt: row.started_at }
}
export function useParticipation() {
  const player = getDatabasePlayer()
  return useQuery({ queryKey: participationKey(player), enabled: Boolean(supabase && player), staleTime: 0,
    retry: 1, queryFn: async () => {
      if (!supabase || !player) throw new Error('PARTICIPATION_UNAVAILABLE')
      const { data, error } = await supabase.rpc('arcade_played_games', { p_player: player })
      if (error) throw new Error('PARTICIPATION_UNAVAILABLE')
      return (data ?? []).map((row: { game_id: string }) => row.game_id) as string[]
    } })
}
