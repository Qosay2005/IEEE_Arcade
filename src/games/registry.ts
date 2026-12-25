import type { BuiltinGameId } from '../features/shared/types'
import type { ContentRecord, ContentTable, GameRecord } from '../data/types'

export type TemplateId = BuiltinGameId | 'quiz' | 'true-false' | 'custom'
export type Lifecycle = 'draft' | 'published' | 'archived'
export const builtinIds: readonly BuiltinGameId[] = ['brain-rush', 'reaction', 'memory', 'escape-room']
export const templateNames: Record<TemplateId, string> = {
  'brain-rush': 'تحدي الدماغ', reaction: 'الاستجابة', memory: 'مطابقة الذاكرة',
  'escape-room': 'غرفة الهروب', quiz: 'اختيار من متعدد', 'true-false': 'صح أو خطأ', custom: 'تنفيذ مخصص',
}
export function isBuiltin(id: string): id is BuiltinGameId { return builtinIds.includes(id as BuiltinGameId) }
export function templateOf(game: GameRecord): TemplateId {
  const value = game.configuration.templateId
  if (typeof value === 'string' && value in templateNames) return value as TemplateId
  return isBuiltin(game.id) ? game.id : 'custom'
}
export function lifecycleOf(game: GameRecord): Lifecycle {
  const value = game.configuration.lifecycle
  return value === 'draft' || value === 'archived' || value === 'published' ? value : 'published'
}
export function playableTemplate(template: TemplateId) { return template !== 'custom' }
export function templateContentTable(template: TemplateId): ContentTable | null {
  return ({ 'brain-rush': 'brain_rush_questions', reaction: 'reaction_challenges', memory: 'memory_content',
    'escape-room': 'escape_room_content', quiz: 'brain_rush_questions', 'true-false': 'brain_rush_questions', custom: null } as const)[template]
}
export function isPublicGame(game: GameRecord) {
  const template = templateOf(game)
  return game.is_active && lifecycleOf(game) === 'published' && playableTemplate(template) &&
    game.configuration.visible !== false
}
export function quizQuestion(row: ContentRecord, binary: boolean, rules: ReturnType<typeof quizRules>) {
  const options = binary ? ['صح', 'خطأ'] : Array.isArray(row.data.options) ? row.data.options.map(String) : []
  const correct = Number(row.data.correctIndex)
  const seconds = Number(row.data.seconds ?? rules.seconds)
  const points = Number(row.data.points ?? rules.points)
  if (!row.is_active || !row.title.trim() || options.length !== (binary ? 2 : 4) ||
    options.some(o => !o.trim()) || new Set(options.map(o => o.trim())).size !== options.length ||
    !Number.isInteger(correct) || correct < 0 || correct >= options.length ||
    !Number.isFinite(seconds) || seconds <= 0 || !Number.isFinite(points) || points < 0) return null
  return { prompt: row.title, options, correct, seconds, points }
}
export function quizRules(raw: Record<string, unknown>) {
  const number = (key: string, fallback: number, min: number, max: number) => {
    const n = raw[key]
    return typeof n === 'number' && Number.isInteger(n) && n >= min && n <= max ? n : fallback
  }
  return { rounds: number('rounds', 5, 1, 50), seconds: number('seconds', 30, 1, 600),
    points: number('points', 10, 0, 1000), penalty: number('penalty', 0, 0, 1000),
    instructions: typeof raw.instructions === 'string' ? raw.instructions : '' }
}
export function validSlug(value: string) { return value !== 'new' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && value.length <= 64 }

