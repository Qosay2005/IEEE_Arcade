import { useEffect, useRef, useState } from 'react'
import { X, KeyRound } from 'lucide-react'
import type { RoomObject } from './RoomScene'
import { clueText, solveCode, solveNumber } from './puzzles'
import { GameButton } from '../shared/GameUI'

export type Panel = RoomObject | 'clue' | 'hint' | null

export function PuzzlePanel({ panel, stage, hint, description, clue, pattern, onClose, onCollect, onNumber, onCode, onOpenDrawer }: {
  panel: Panel; stage: number; hint: string; description?: string; clue?: string; pattern?: string; onClose: () => void; onCollect: () => void
  onNumber: (value: string) => boolean; onCode: (value: string) => boolean; onOpenDrawer: () => void
}) {
  const [input, setInput] = useState('')
  const [error, setError] = useState(false)
  const panelRef = useRef<HTMLElement>(null)
  useEffect(() => {
    if (panel && window.matchMedia('(max-width: 800px)').matches) {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      panelRef.current?.scrollIntoView({ block: 'nearest', behavior: reduced ? 'instant' : 'smooth' })
    }
  }, [panel])
  if (!panel) return <aside className="puzzle-panel"><h3>استكشف الغرفة</h3><p>اضغط على أحد الأشياء لتفحّصه والعثور على الأدلة.</p></aside>

  function submitNumber() {
    const valid = onNumber(input)
    if (!valid) setError(true)
  }
  function submitCode() {
    const valid = onCode(input.replace(/[٠-٩]/g, digit => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit))))
    if (!valid) setError(true)
  }
  const numberPuzzle = (panel === 'clock' && stage === 1) || (panel === 'drawer' && stage === 2)
  const codePuzzle = panel === 'box' && stage === 3
  return <aside ref={panelRef} className="puzzle-panel" aria-live="polite">
    <button type="button" className="close-panel" onClick={onClose} aria-label="إغلاق اللوحة"><X size={18} /></button>
    {panel === 'clue' && <><h3>دليل جديد</h3><p>{clue || clueText[stage - 1]}</p></>}
    {panel === 'hint' && <><h3>تلميح</h3><p>{hint}</p></>}
    {panel === 'paper' && stage === 0 && <><h3>ورقة مخفية</h3><p>وجدت ورقة مطوية خلف الصورة. التقطها لتقرأ الدليل.</p>
      <GameButton onClick={onCollect}><KeyRound size={17} /> التقط الورقة</GameButton></>}
    {numberPuzzle && <form onSubmit={event => { event.preventDefault(); submitNumber() }}>
      <h3>{panel === 'clock' ? 'نمط الساعة' : 'لغز الدرج'}</h3>
      {panel === 'clock' ? <><p>{description || 'ما العدد التالي في النمط؟'}</p><p className="number-pattern" dir="ltr">{pattern || '٢ ، ٤ ، ٨ ، ؟'}</p></> :
        <p>{description || 'على الرف كتابان. في الدرج ثلاثة أقلام أكثر من عدد الكتب. كم قلمًا في الدرج؟'}</p>}
      <label className="puzzle-label" htmlFor="puzzle-number">إجابتك</label>
      <input id="puzzle-number" className="puzzle-input" inputMode="numeric" value={input} onChange={e => { setInput(e.target.value); setError(false) }} />
      <button className="primary-button game-button" type="submit">تحقق من الإجابة</button>
    </form>}
    {codePuzzle && <form onSubmit={event => { event.preventDefault(); submitCode() }}>
      <h3>قفل الصندوق</h3><p>{description || 'أدخل الرمز المكوّن من ثلاثة أرقام بالترتيب.'}</p>
      <input className="puzzle-input code-input" aria-label="رمز الصندوق" inputMode="numeric" maxLength={3} value={input}
        onChange={e => { setInput(e.target.value.replace(/[^0-9٠-٩]/g, '').slice(0, 3)); setError(false) }} />
      <div className="keypad" dir="ltr">{['1','2','3','4','5','6','7','8','9','مسح','0','⌫'].map(key =>
        <button key={key} type="button" onClick={() => { setError(false); setInput(old => key === 'مسح' ? '' : key === '⌫' ? old.slice(0, -1) : (old + key).slice(0, 3)) }}>{key}</button>)}</div>
      <button type="submit" className="primary-button game-button" disabled={input.length !== 3}>افتح الصندوق</button>
    </form>}
    {panel === 'shelf' && stage === 4 && <><h3>بين الكتب</h3><p>هناك شيء يلمع بين أغلفة الكتب.</p>
      <GameButton onClick={onCollect}><KeyRound size={17} /> خذ المفتاح</GameButton></>}
    {panel === 'desk' && <><h3>المكتب</h3><p>مكتب خشبي وفيه درج يمكن تفحّصه.</p>
      {stage === 2 && <GameButton onClick={onOpenDrawer}>افتح الدرج</GameButton>}</>}
    {panel && !['clue','hint','desk'].includes(panel) && !numberPuzzle && !codePuzzle &&
      !(panel === 'paper' && stage === 0) && !(panel === 'shelf' && stage === 4) &&
      <><h3>تفحّص المكان</h3><p>{objectMessage(panel, stage)}</p></>}
    {error && <p role="alert" className="feedback-bad">الإجابة غير صحيحة. حاول مجددًا.</p>}
  </aside>
}

function objectMessage(panel: RoomObject | 'clue' | 'hint', stage: number) {
  if (panel === 'door') return stage === 5 ? 'المفتاح معك. اضغط الباب لفتح القفل.' : 'الباب مقفل وتحتاج إلى مفتاح.'
  if (panel === 'picture') return 'إطار صورة قديم. يبدو أن خلفه أثرًا لورقة.'
  if (panel === 'clock') return 'على الساعة نمط من الأعداد يحتاج إلى تفسير.'
  if (panel === 'drawer') return 'الدرج يحتوي على أقلام ولغز ينتظر الحل.'
  if (panel === 'box') return 'الصندوق مقفل برمز من ثلاثة أرقام.'
  if (panel === 'shelf') return 'رف مليء بالكتب. قد تجد شيئًا هنا لاحقًا.'
  if (panel === 'paper') return 'طويت الورقة بعد تسجيل دليلها.'
  return 'تابع البحث عن الأدلة.'
}


