import type { ContentTable } from '../../data/types'

export const contentRoutes: Record<string, ContentTable> = {
  'brain-rush': 'brain_rush_questions', reaction: 'reaction_challenges',
  memory: 'memory_content', 'escape-room': 'escape_room_content',
}
type Field = { key: string; label: string; type: 'text' | 'number' | 'long' | 'json' }
export const contentFields: Record<ContentTable, Field[]> = {
  brain_rush_questions: [
    { key: 'category', label: 'الفئة', type: 'text' }, { key: 'difficulty', label: 'درجة الصعوبة (١ إلى ٥)', type: 'number' },
    { key: 'points', label: 'النقاط', type: 'number' }, { key: 'seconds', label: 'الوقت بالثواني', type: 'number' },
    { key: 'options', label: 'الخيارات الأربعة', type: 'json' }, { key: 'correctIndex', label: 'الإجابة الصحيحة', type: 'number' },
    { key: 'explanation', label: 'شرح الإجابة بعد الاختيار', type: 'long' },
  ],
  reaction_challenges: [
    { key: 'level', label: 'المستوى', type: 'number' }, { key: 'type', label: 'نوع التحدي', type: 'text' },
    { key: 'instruction', label: 'التعليمات', type: 'long' }, { key: 'choices', label: 'إعدادات الأزرار بصيغة JSON', type: 'json' }, { key: 'target', label: 'معرّف الخيار المطلوب', type: 'number' },
    { key: 'seconds', label: 'الوقت بالثواني', type: 'number' }, { key: 'points', label: 'نقاط المستوى المقترحة (متوسط الجولات)', type: 'number' },
  ],
  memory_content: [
    { key: 'level', label: 'المستوى', type: 'number' }, { key: 'cards', label: 'عدد البطاقات', type: 'number' },
    { key: 'pairs', label: 'عدد الأزواج', type: 'number' }, { key: 'mistakes', label: 'الأخطاء المسموحة', type: 'number' },
    { key: 'previewMs', label: 'مدة المعاينة بالمللي ثانية', type: 'number' }, { key: 'seconds', label: 'الوقت بالثواني', type: 'number' },
    { key: 'points', label: 'النقاط', type: 'number' },
  ],
  escape_room_content: [
    { key: 'order', label: 'ترتيب اللغز', type: 'number' }, { key: 'type', label: 'نوع اللغز', type: 'text' },
    { key: 'description', label: 'الوصف', type: 'long' }, { key: 'hint', label: 'التلميح', type: 'long' }, { key: 'clue', label: 'الدليل بعد الحل', type: 'long' },
    { key: 'dependencies', label: 'الاعتماديات بصيغة JSON', type: 'json' }, { key: 'points', label: 'النقاط', type: 'number' },
    { key: 'answer', label: 'الإجابة الرقمية للمراحل ٢ و٣ و٤', type: 'text' },
    { key: 'pattern', label: 'نمط الساعة للمرحلة ٢', type: 'text' },
  ],
}
export function initialContent(table: ContentTable): Record<string, unknown> {
  return Object.fromEntries(contentFields[table].map(f => [f.key, f.type === 'number' ? 0 : f.type === 'json' ? [] : '']))
}
export function checkContent(table: ContentTable, data: Record<string, unknown>): string | null {
  if (table === 'brain_rush_questions' && (!Array.isArray(data.options) || data.options.length !== 4 ||
    new Set(data.options.map(String)).size !== 4 || !Number.isInteger(data.correctIndex) || Number(data.correctIndex) < 0 || Number(data.correctIndex) > 3))
    return 'أدخل أربعة خيارات مختلفة ورقم خيار صحيح من ٠ إلى ٣.'
  if (table === 'memory_content' && (Number(data.pairs) < 1 || Number(data.cards) !== Number(data.pairs) * 2))
    return 'يجب أن يساوي عدد البطاقات ضعف عدد الأزواج.'
  if (table === 'memory_content' && (Number(data.pairs) > 12 || Number(data.seconds) <= 0 ||
    Number(data.previewMs) < 250 || Number(data.mistakes) < 0 || Number(data.points) < 0))
    return 'تحقق من حدود المستوى والوقت والنقاط.'
  if (table === 'reaction_challenges') {
    const choices = data.choices
    if (!Array.isArray(choices) || !choices.length || choices.length > 6 ||
      !choices.every(c => c && Number.isInteger(c.id) && ['green','red','blue','yellow'].includes(c.color) &&
        ['circle','square','triangle','diamond'].includes(c.shape) && Number.isFinite(c.number)) ||
      new Set(choices.map(c => c.id)).size !== choices.length || !choices.some(c => c.id === data.target) ||
      !Number.isInteger(data.level) || Number(data.level) < 1 || Number(data.level) > 10 ||
      Number(data.seconds) <= 0 || Number(data.points) < 0)
      return 'تحقق من الأزرار والخيار المطلوب والمستوى والوقت والنقاط.'
  }
  if (table === 'brain_rush_questions' && (!String(data.category ?? '').trim() ||
    !Number.isInteger(data.difficulty) || Number(data.difficulty) < 1 || Number(data.difficulty) > 5 ||
    !Number.isFinite(data.points) || Number(data.points) < 0 || !Number.isFinite(data.seconds) || Number(data.seconds) <= 0))
    return 'تحقق من الفئة والصعوبة والنقاط والوقت.'
  if (table === 'escape_room_content' && Number(data.order) === 4 && data.answer && !/^\d{3}$/.test(String(data.answer)))
    return 'رمز الصندوق يجب أن يتكون من ثلاثة أرقام لاتينية.'
  if (table === 'escape_room_content' && (!Number.isInteger(data.order) || Number(data.order) < 1 ||
    Number(data.order) > 5 || Number(data.points) < 0)) return 'تحقق من ترتيب اللغز والنقاط.'
  return null
}

