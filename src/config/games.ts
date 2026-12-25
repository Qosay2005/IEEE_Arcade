import { BrainCircuit, MousePointerClick, Layers3, DoorOpen } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export interface GameInfo {
  slug: string
  title: string
  arabicTitle: string
  description: string
  icon: LucideIcon
  tone: 'blue' | 'orange' | 'violet' | 'teal'
}

export const games: GameInfo[] = [
  { slug: 'brain-rush', title: 'Brain Rush', arabicTitle: 'تحدي سرعة الدماغ', description: 'فكّر بسرعة وأجب قبل انتهاء الوقت.', icon: BrainCircuit, tone: 'blue' },
  { slug: 'reaction', title: "Don't Press the Wrong Button", arabicTitle: 'لا تكبس الغلط!', description: 'ركّز جيدًا واختر الزر الصحيح وسط المفاجآت.', icon: MousePointerClick, tone: 'orange' },
  { slug: 'memory', title: 'Memory Master', arabicTitle: 'اختبر ذاكرتك', description: 'تذكّر الأنماط وطابقها لتختبر قوة ذاكرتك.', icon: Layers3, tone: 'violet' },
  { slug: 'escape-room', title: 'Escape the Room', arabicTitle: 'اهرب من الغرفة', description: 'اكتشف الأدلة وحل الألغاز لتجد طريق الخروج.', icon: DoorOpen, tone: 'teal' },
]

