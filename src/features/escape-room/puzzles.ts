import type { ContentRecord } from '../../data/types'

export const escapeSettings = { seconds: 120, hints: 2, pointsPerPuzzle: 20, escapeBonus: 50 } as const
export const clueText = [
  'الرقم الأول في رمز الصندوق هو ٣.',
  'الرقم الثاني هو آحاد العدد التالي في النمط، أي ٦.',
  'الرقم الثالث هو عدد الأقلام في الدرج، أي ٥.',
  'فُتح الصندوق. ابحث عن المفتاح بين الكتب على الرف.',
  'وجدت المفتاح! يمكنك الآن فتح الباب.',
] as const
export const hints = [
  'تفحّص إطار الصورة، فقد تكون هناك ورقة خلفه.',
  'قارن كل عدد بالعدد الذي يليه في نمط الساعة.',
  'أضف عدد الأقلام الزائدة إلى عدد الكتب.',
  'رتّب الأرقام التي كشفتها الأدلة بحسب ترتيبها.',
  'ابحث في المكان الذي أشارت إليه محتويات الصندوق.',
  'حان وقت العودة إلى الباب.',
] as const

// Solutions stay in puzzle logic and are never passed to the room illustration.
export function solveNumber(stage: number, input: string) {
  const normalized = input.trim().replace(/[٠-٩]/g, digit => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
  return (stage === 1 && normalized === '16') || (stage === 2 && normalized === '5')
}
export function solveCode(code: string) { return code === '365' }
export function escapeScore(solved: number, escaped: boolean, points?: number[], bonus: number = escapeSettings.escapeBonus) {
  return (points ? points.slice(0, solved).reduce((sum, p) => sum + p, 0) : solved * escapeSettings.pointsPerPuzzle) + (escaped ? bonus : 0)
}

export interface RoomCatalog { descriptions: string[]; hints: string[]; clues: string[]; points: number[]; answers: string[]; patterns: string[] }
export function catalogEscape(rows: ContentRecord[]): RoomCatalog | null {
  const ordered = [1, 2, 3, 4, 5].map(order => rows.find(r => Number(r.data.order) === order))
  if (ordered.some(r => !r || typeof r.data.description !== 'string' || typeof r.data.hint !== 'string' ||
    !Number.isFinite(r.data.points) || Number(r.data.points) < 0)) return null
  return {
    descriptions: ordered.map(r => String(r!.data.description)),
    hints: ordered.map(r => String(r!.data.hint)),
    clues: ordered.map((r, i) => String(r!.data.clue || clueText[i])),
    points: ordered.map(r => Number(r!.data.points)),
    answers: ordered.map((r, i) => String(r!.data.answer || ['', '16', '5', '365', ''][i])),
    patterns: ordered.map(r => String(r!.data.pattern || '')),
  }
}

export interface RoomOptions { seconds: number; hints: number; escapeBonus: number; hintPenalty: number }
export function roomOptions(config?: Record<string, unknown>): RoomOptions {
  const bounded = (key: string, fallback: number, min: number, max: number) => {
    const value = Number(config?.[key])
    return Number.isFinite(value) && value >= min && value <= max ? Math.floor(value) : fallback
  }
  return { seconds: bounded('seconds', 120, 15, 1800), hints: bounded('hints', 2, 0, 5),
    escapeBonus: bounded('escapeBonus', 50, 0, 1000), hintPenalty: bounded('hintPenalty', 0, 0, 100) }
}
