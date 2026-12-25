import { BrainCircuit, MousePointerClick, Layers3, DoorOpen, Gamepad2, BookOpen, Timer, Puzzle } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { GameRecord } from '../data/types'

export interface GameInfo {
  slug: string
  title: string
  arabicTitle: string
  description: string
  icon: LucideIcon
  tone: 'blue' | 'orange' | 'violet' | 'teal'
  cover?: string
}
export const gameIcons: Record<string, LucideIcon> = { brain: BrainCircuit, reaction: MousePointerClick, memory: Layers3,
  escape: DoorOpen, game: Gamepad2, quiz: BookOpen, timer: Timer, puzzle: Puzzle }
export function gameCardInfo(record: GameRecord): GameInfo {
  const original = games.find(g => g.slug === record.id)
  const icon = typeof record.configuration.icon === 'string' ? gameIcons[record.configuration.icon] : undefined
  const cover = typeof record.configuration.coverUrl === 'string' && /^https?:\/\//i.test(record.configuration.coverUrl)
    ? record.configuration.coverUrl : undefined
  return { slug: record.id, title: record.name_en, arabicTitle: record.name_ar, description: record.description,
    icon: icon ?? original?.icon ?? Gamepad2, tone: original?.tone ?? 'blue', cover }
}

export const games: GameInfo[] = [
  { slug: 'brain-rush', title: 'Brain Rush', arabicTitle: 'تحدي سرعة الدماغ', description: 'فكّر بسرعة وأجب قبل انتهاء الوقت.', icon: BrainCircuit, tone: 'blue' },
  { slug: 'reaction', title: "Don't Press the Wrong Button", arabicTitle: 'لا تكبس الغلط!', description: 'ركّز جيدًا واختر الزر الصحيح وسط المفاجآت.', icon: MousePointerClick, tone: 'orange' },
  { slug: 'memory', title: 'Memory Master', arabicTitle: 'اختبر ذاكرتك', description: 'تذكّر الأنماط وطابقها لتختبر قوة ذاكرتك.', icon: Layers3, tone: 'violet' },
  { slug: 'escape-room', title: 'Escape the Room', arabicTitle: 'اهرب من الغرفة', description: 'اكتشف الأدلة وحل الألغاز لتجد طريق الخروج.', icon: DoorOpen, tone: 'teal' },
]

