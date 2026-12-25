import { supabase } from '../lib/supabase'
import type { GameId } from '../features/shared/types'
import type { Achievement, ArcadeSettings, Award, ContentRecord, ContentTable, GameRecord, LeaderRow, Player, PlayerSummary, StoredResult } from './types'
import { normalizePlayerName, resolveSettings } from './website'

function client() {
  if (!supabase) throw new Error('لم يتم إعداد اتصال قاعدة البيانات.')
  return supabase
}
function check(error: { code?: string } | null) {
  if (error) throw new Error('تعذّر الوصول إلى البيانات' + (error.code ? ' (' + error.code + ')' : '') + '.')
}
export async function createPlayer(name: string): Promise<Player> {
  const { data, error } = await client().from('players').insert({ display_name: normalizePlayerName(name) }).select().single()
  if (error?.code === '23505') throw new Error('هذا الاسم مسجّل بالفعل أو محفوظ لسجل مؤرشف. يرجى اختيار اسم آخر.')
  check(error)
  return data as Player
}
export async function getPlayer(id: string): Promise<Player | null> {
  const { data, error } = await client().from('players').select('*').eq('id', id).maybeSingle()
  check(error); return data as Player | null
}
export async function listPlayers(search: string, page: number, size: number, archived = false): Promise<Player[]> {
  let query = client().from('players').select('*').order('created_at', { ascending: false }).range(page * size, (page + 1) * size - 1)
  query = archived ? query.not('archived_at', 'is', null) : query.is('archived_at', null)
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(search.trim())) query = query.eq('id', search.trim())
  else if (search.trim()) query = query.ilike('display_name', '%' + search.trim().replace(/[%_]/g, '') + '%')
  const { data, error } = await query
  check(error); return (data ?? []) as Player[]
}
export async function listGames(): Promise<GameRecord[]> {
  const { data, error } = await client().from('games').select('*').order('display_order')
  check(error); return (data ?? []) as GameRecord[]
}
export async function updateGame(game: GameRecord) {
  const { error } = await client().from('games').update({ name_ar: game.name_ar, description: game.description,
    name_en: game.name_en, is_active: game.is_active, display_order: game.display_order, configuration: game.configuration, updated_at: new Date().toISOString() }).eq('id', game.id)
  check(error)
}
export async function createGame(game: GameRecord) {
  const { error } = await client().from('games').insert(game)
  if (error?.code === '23505') throw new Error('معرّف اللعبة مستخدم بالفعل.')
  check(error)
}
export async function leaderboard(game: GameId | null, page: number, size: number): Promise<LeaderRow[]> {
  const { data, error } = await client().rpc('arcade_leaderboard', { p_game: game, p_limit: size, p_offset: page * size })
  check(error); return (data ?? []) as LeaderRow[]
}
export async function playerSummary(id: string): Promise<PlayerSummary> {
  const { data, error } = await client().rpc('arcade_player_summary', { p_player: id })
  check(error); return data as PlayerSummary
}
export async function listAchievements(): Promise<Achievement[]> {
  const { data, error } = await client().from('achievements').select('*').order('id')
  check(error); return (data ?? []) as Achievement[]
}
export async function storeAwards(playerId: string, ids: string[]) {
  if (!ids.length) return
  const { error } = await client().from('player_achievements').upsert(ids.map(achievement_id => ({ player_id: playerId, achievement_id })),
    { onConflict: 'player_id,achievement_id', ignoreDuplicates: true })
  check(error)
}
// Records are client-submitted and always displayed as unverified.
export async function saveResult(result: StoredResult) {
  const db = client()
  const { error: sessionError } = await db.from('game_sessions').upsert({
    id: result.sessionId, player_id: result.playerId, game_id: result.gameId,
    started_at: result.startedAt, completed_at: result.completedAt,
  }, { onConflict: 'id' })
  check(sessionError)
  const stats = result.stats as Record<string, unknown>
  const template = result.templateId ?? result.gameId
  const completed = stats.quizCompleted === true || template === 'brain-rush' ||
    (template === 'reaction' && Number(stats.highestCompletedLevel) === 10) ||
    (template === 'memory' && Number(stats.levelsCompleted) === 3) ||
    (template === 'escape-room' && stats.escaped === true)
  const { error } = await db.from('game_attempts').upsert({
    outcome: completed ? 'completed' : 'failed',
    session_id: result.sessionId, player_id: result.playerId, game_id: result.gameId,
    score: result.score, started_at: result.startedAt, completed_at: result.completedAt,
    duration_seconds: result.durationMs / 1000, statistics: result.stats,
  }, { onConflict: 'session_id', ignoreDuplicates: true })
  check(error)
}
export async function readSettings(): Promise<ArcadeSettings> {
  const { data, error } = await client().from('settings').select('value').eq('key', 'arcade').single()
  check(error); if (!data) throw new Error('الإعدادات غير متاحة.'); return resolveSettings(data.value)
}
export async function updatePlayer(id: string, name: string) {
  const { error } = await client().from('players').update({ display_name: normalizePlayerName(name), updated_at: new Date().toISOString() }).eq('id', id)
  if (error?.code === '23505') throw new Error('هذا الاسم مسجّل بالفعل.')
  check(error)
}
export async function setPlayerArchived(id: string, archived: boolean) {
  let query = client().from('players').update({ archived_at: archived ? new Date().toISOString() : null, updated_at: new Date().toISOString() }).eq('id', id)
  query = archived ? query.is('archived_at', null) : query.not('archived_at', 'is', null)
  const { data, error } = await query.select('id').maybeSingle()
  check(error)
  if (!data) throw new Error('حالة اللاعب تغيّرت بالفعل. حدّث القائمة وحاول مجددًا.')
}
export async function saveSettings(value: ArcadeSettings) {
  const { error } = await client().from('settings').upsert({ key: 'arcade', value, updated_at: new Date().toISOString() })
  check(error)
}
export const defaultContentGames: Record<ContentTable, string> = {
  brain_rush_questions: 'brain-rush', reaction_challenges: 'reaction', memory_content: 'memory', escape_room_content: 'escape-room',
}
export async function listContent(table: ContentTable, page: number, size: number, search = '', difficulty = '', gameId = defaultContentGames[table], category = ''): Promise<ContentRecord[]> {
  let query = client().from(table).select('*').order('display_order').order('created_at').range(page * size, (page + 1) * size - 1)
  query = query.eq('game_id', gameId)
  if (search.trim()) query = query.ilike('title', '%' + search.trim().replace(/[%_]/g, '') + '%')
  if (difficulty && table === 'brain_rush_questions') query = query.eq('data->>difficulty', difficulty)
  if (category && table === 'brain_rush_questions') query = query.eq('data->>category', category)
  const { data, error } = await query
  check(error); return (data ?? []) as ContentRecord[]
}
export async function saveContent(table: ContentTable, record: Omit<ContentRecord, 'id'> & { id?: string }, gameId = defaultContentGames[table]) {
  const { error } = await client().from(table).upsert({ ...record, game_id: gameId, updated_at: new Date().toISOString() })
  check(error)
}
export async function deleteContent(table: ContentTable, id: string) {
  const { error } = await client().from(table).delete().eq('id', id)
  check(error)
}
export async function recentAttempts(page: number, size: number) {
  const { data, error } = await client().from('game_attempts').select('id,player_id,game_id,score,completed_at,statistics,verification_status')
    .order('completed_at', { ascending: false }).range(page * size, (page + 1) * size - 1)
  check(error); return (data ?? []) as (import('./types').RecentAttempt & { player_id: string; verification_status: string })[]
}
export async function dashboardTotals() {
  const { data, error } = await client().rpc('arcade_dashboard_summary')
  check(error)
  return data as { players: number; attempts: number; completed: number; average_score: number; counts: { game: string; count: number }[] }
}
export function gameName(id: string) {
  return ({ 'brain-rush': 'تحدي سرعة الدماغ', reaction: 'لا تكبس الغلط!', memory: 'اختبر ذاكرتك', 'escape-room': 'اهرب من الغرفة' } as Record<string, string>)[id] ?? id
}


export async function duplicateNames(page: number, size: number) {
  const { data, error } = await client().from('player_name_duplicates').select('*').order('normalized_name')
    .range(page * size, (page + 1) * size - 1)
  check(error); return (data ?? []) as { normalized_name: string; player_ids: string[]; player_count: number }[]
}
export async function playerAttempts(id: string, page: number, size: number) {
  const { data, error } = await client().from('game_attempts').select('id,game_id,score,completed_at,statistics')
    .eq('player_id', id).order('completed_at', { ascending: false }).range(page * size, (page + 1) * size - 1)
  check(error); return (data ?? []) as import('./types').RecentAttempt[]
}
export async function resetLeaderboard(game: string | null, players: string[] | null) {
  const { error } = await client().rpc('arcade_reset_leaderboard', { p_game: game, p_players: players })
  check(error)
}
export async function searchRankings(game: string | null, search: string, page: number, size: number): Promise<LeaderRow[]> {
  const { data, error } = await client().rpc('arcade_rankings_search', { p_game: game, p_search: search.trim(), p_limit: size, p_offset: page * size })
  check(error); return (data ?? []) as LeaderRow[]
}
