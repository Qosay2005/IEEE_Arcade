import { shuffle } from '../shared/utils'
import type { ContentRecord } from '../../data/types'

export const reactionScoring = {
  pointsPerLevel: 20,
  completionBonus: 50,
  // Optional bonus for responses within the threshold. Zero preserves the 250-point default.
  fastResponseMs: 500,
  fastResponseBonus: 0,
} as const
export function reactionScore(completedLevels: number, times: readonly number[], levelPoints?: number[],
  scoring: { completionBonus: number; fastResponseMs: number; fastResponseBonus: number } = reactionScoring) {
  return (levelPoints ? levelPoints.slice(0, completedLevels).reduce((sum, points) => sum + points, 0) : completedLevels * reactionScoring.pointsPerLevel) +
    (completedLevels === 10 ? scoring.completionBonus : 0) +
    times.filter(ms => ms <= scoring.fastResponseMs).length * scoring.fastResponseBonus
}
export type Color = 'green' | 'red' | 'blue' | 'yellow'
export type Shape = 'circle' | 'square' | 'triangle' | 'diamond'
export interface Choice { id: number; color: Color; shape: Shape; number: number }
export interface Challenge {
  instruction: string
  choices: Choice[]
  target: number
  timing: boolean
  windowMs: number
}
export const colorNames: Record<Color, string> = { green: 'أخضر', red: 'أحمر', blue: 'أزرق', yellow: 'أصفر' }
export const shapeNames: Record<Shape, string> = { circle: 'دائرة', square: 'مربع', triangle: 'مثلث', diamond: 'معيّن' }

export function makeChallenge(level: number, round: number): Challenge {
  const count = level <= 3 ? 3 : level <= 6 ? 4 : 5
  const mode = level <= 3 ? (level + round) % 3 : level <= 6 ? 3 + (level + round) % 3 : 6 + (level + round) % 3
  const windowMs = Math.max(1400, 5000 - (level - 1) * 400)
  const choices: Choice[] = Array.from({ length: count }, (_, id) => ({
    id, color: 'red', shape: 'square', number: id + 1,
  }))
  const target = Math.floor(Math.random() * count)
  let instruction = ''
  let timing = false
  if (mode === 0) {
    instruction = 'اضغط على الزر الأخضر وتجنب الأحمر.'
    choices[target].color = 'green'
  } else if (mode === 1) {
    instruction = 'اضغط على الشكل المختلف.'
    choices[target].shape = 'triangle'
  } else if (mode === 2) {
    instruction = 'اختر الدائرة فقط.'
    choices[target].shape = 'circle'
  } else if (mode === 3 || mode === 4) {
    const largest = mode === 3
    instruction = largest ? 'اضغط على الرقم الأكبر.' : 'اضغط على الرقم الأصغر.'
    const numbers = shuffle(Array.from({ length: count }, (_, i) => (i + 1) * 3 + level))
    choices.forEach((choice, i) => { choice.number = numbers[i] })
    const extreme = largest ? Math.max(...numbers) : Math.min(...numbers)
    return { instruction, choices, target: choices.find(c => c.number === extreme)!.id, timing, windowMs }
  } else if (mode === 5 || mode === 7) {
    instruction = 'اضغط عندما يتحول الزر إلى الأزرق. لا تضغط قبل الإشارة.'
    timing = true
    return { instruction, choices: [{ id: 0, color: 'blue', shape: 'circle', number: 0 }], target: 0, timing, windowMs }
  } else if (mode === 6) {
    instruction = 'اضغط على الشكل الأخضر الذي يحتوي على الرقم الأكبر بين الأشكال الخضراء.'
    choices.forEach((choice, i) => { choice.color = i === target || i === (target + 1) % count ? 'green' : 'blue'; choice.shape = 'circle' })
    choices[target].number = 99
  } else {
    instruction = 'تجنب الأحمر واضغط على المثلث الأزرق.'
    choices.forEach(choice => { choice.shape = 'triangle' })
    choices[target].color = 'blue'
  }
  return { instruction, choices: shuffle(choices), target, timing, windowMs }
}


export function catalogChallenges(records: ContentRecord[]): { challenges: Challenge[]; levelPoints: number[] } | null {
  const challenges: Challenge[] = []
  const levelPoints: number[] = []
  for (let level = 1; level <= 10; level++) {
    const rows = records.filter(r => Number(r.data.level) === level && typeof r.data.instruction === 'string' &&
      Array.isArray(r.data.choices) && r.data.choices.length > 0 && Number(r.data.seconds) > 0 && Number(r.data.points) >= 0)
    if (rows.length < 3) return null
    const selected = shuffle(rows).slice(0, 3)
    // Each challenge specifies its level reward. The three selected values
    // contribute equally to the completed level's integer reward.
    levelPoints.push(Math.round(selected.reduce((sum, row) => sum + Number(row.data.points), 0) / selected.length))
    for (const row of selected) {
      const choices = row.data.choices as Choice[]
      if (!choices.every(c => c && typeof c.id === 'number' && ['green','red','blue','yellow'].includes(c.color) &&
        ['circle','square','triangle','diamond'].includes(c.shape) && typeof c.number === 'number') ||
        new Set(choices.map(c => c.id)).size !== choices.length ||
        !choices.some(c => c.id === Number(row.data.target))) return null
      challenges.push({ instruction: String(row.data.instruction), choices, target: Number(row.data.target),
        timing: row.data.type === 'timing', windowMs: Number(row.data.seconds) * 1000 })
    }
  }
  return { challenges, levelPoints }
}
