import type { BuiltinGameId } from '../features/shared/types'

type NumberField = { key: string; label: string; min: number; max: number; initial: number; step?: number }
export const gameConfigFields: Record<BuiltinGameId, NumberField[]> = {
  'brain-rush': [
    { key: 'timeScale', label: 'معامل وقت السؤال', min: .25, max: 4, initial: 1, step: .25 },
    { key: 'pointsScale', label: 'معامل نقاط السؤال', min: 0, max: 5, initial: 1, step: .25 },
    { key: 'penaltyScale', label: 'معامل خصم الإجابة الخاطئة', min: 0, max: 5, initial: 1, step: .25 },
  ],
  reaction: [
    { key: 'timeScale', label: 'معامل وقت الاستجابة', min: .25, max: 4, initial: 1, step: .25 },
    { key: 'completionBonus', label: 'مكافأة إكمال المستويات', min: 0, max: 1000, initial: 50 },
    { key: 'fastResponseMs', label: 'حد الاستجابة السريعة بالمللي ثانية', min: 100, max: 10000, initial: 500 },
    { key: 'fastResponseBonus', label: 'مكافأة الاستجابة السريعة', min: 0, max: 100, initial: 0 },
  ],
  memory: [
    { key: 'timeScale', label: 'معامل وقت المستوى', min: .25, max: 4, initial: 1, step: .25 },
    { key: 'previewScale', label: 'معامل وقت المعاينة', min: .25, max: 4, initial: 1, step: .25 },
    { key: 'pointsScale', label: 'معامل نقاط المستوى', min: 0, max: 5, initial: 1, step: .25 },
  ],
  'escape-room': [
    { key: 'seconds', label: 'مدة الغرفة بالثواني', min: 15, max: 1800, initial: 120 },
    { key: 'hints', label: 'عدد التلميحات', min: 0, max: 5, initial: 2 },
    { key: 'escapeBonus', label: 'مكافأة الهروب', min: 0, max: 1000, initial: 50 },
    { key: 'hintPenalty', label: 'خصم كل تلميح', min: 0, max: 100, initial: 0 },
  ],
}
export interface GameConfiguration {
  timeScale: number; pointsScale: number; penaltyScale: number; completionBonus: number
  fastResponseMs: number; fastResponseBonus: number; previewScale: number; seconds: number
  hints: number; escapeBonus: number; hintPenalty: number; visible: boolean; instructions: string
}
export function gameConfiguration(id: BuiltinGameId, raw?: Record<string, unknown>): GameConfiguration {
  const numbers: Record<string, number> = {}
  for (const field of gameConfigFields[id]) {
    const value = raw?.[field.key]
    numbers[field.key] = typeof value === 'number' && Number.isFinite(value) && value >= field.min && value <= field.max
      ? value : field.initial
  }
  return { timeScale: 1, pointsScale: 1, penaltyScale: 1, completionBonus: 50, fastResponseMs: 500,
    fastResponseBonus: 0, previewScale: 1, seconds: 120, hints: 2, escapeBonus: 50, hintPenalty: 0,
    ...numbers, visible: typeof raw?.visible === 'boolean' ? raw.visible : true,
    instructions: typeof raw?.instructions === 'string' ? raw.instructions : '' }
}
export function validateGameConfiguration(id: BuiltinGameId, raw: Record<string, unknown>) {
  for (const field of gameConfigFields[id]) {
    const value = raw[field.key]
    if (typeof value !== 'number' || !Number.isFinite(value) || value < field.min || value > field.max) return false
  }
  return true
}
