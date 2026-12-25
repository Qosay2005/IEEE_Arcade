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
    { key: 'options', label: 'الخيارات الأربعة بصيغة JSON', type: 'json' }, { key: 'correctIndex', label: 'رقم الخيار الصحيح (من ٠ إلى ٣)', type: 'number' },
  ],
  reaction_challenges: [
    { key: 'level', label: 'المستوى', type: 'number' }, { key: 'type', label: 'نوع التحدي', type: 'text' },
    { key: 'instruction', label: 'التعليمات', type: 'long' }, { key: 'choices', label: 'إعدادات الأزرار بصيغة JSON', type: 'json' }, { key: 'target', label: 'معرّف الخيار المطلوب', type: 'number' },
    { key: 'seconds', label: 'الوقت بالثواني', type: 'number' }, { key: 'points', label: 'النقاط', type: 'number' },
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
  return null
}

