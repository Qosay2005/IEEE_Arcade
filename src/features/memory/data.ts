import { shuffle } from '../shared/utils'
import type { ContentRecord } from '../../data/types'

export const memorySettings = {
  previewMs: 4000,
  mismatchMs: 700,
  levels: [
    { pairs: 3, mistakes: 2, seconds: 10, points: 30 },
    { pairs: 6, mistakes: 1, seconds: 15, points: 50 },
    { pairs: 8, mistakes: 0, seconds: 20, points: 70 },
  ],
} as const

export function makeCards(pairs: number): number[] {
  const values = shuffle(Array.from({ length: 12 }, (_, i) => i + 1)).slice(0, pairs)
  return shuffle(values.flatMap(value => [value, value]))
}
export function memoryScore(completed: number, levels: readonly MemoryLevelConfig[] = memorySettings.levels) {
  return levels.slice(0, completed).reduce((sum, level) => sum + level.points, 0)
}

export interface MemoryLevelConfig { pairs: number; mistakes: number; seconds: number; points: number; previewMs?: number }
export function catalogMemory(records: ContentRecord[]): MemoryLevelConfig[] | null {
  const levels: MemoryLevelConfig[] = []
  for (let level = 1; level <= 3; level++) {
    const row = records.find(r => Number(r.data.level) === level)
    if (!row) return null
    const { pairs, cards, mistakes, seconds, points, previewMs } = row.data
    if (!Number.isInteger(pairs) || Number(pairs) < 1 || Number(pairs) > 12 || Number(cards) !== Number(pairs) * 2 ||
      !Number.isInteger(mistakes) || Number(mistakes) < 0 || !Number.isFinite(seconds) || Number(seconds) <= 0 ||
      !Number.isFinite(points) || Number(points) < 0 || !Number.isFinite(previewMs) || Number(previewMs) <= 0) return null
    levels.push({ pairs: Number(pairs), mistakes: Number(mistakes), seconds: Number(seconds), points: Number(points), previewMs: Number(previewMs) })
  }
  return levels
}
