import { colorNames, shapeNames } from '../reaction/data'
import type { Choice } from '../reaction/data'

export function ChoicesEditor({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  let choices: Choice[] = []
  try { const parsed: unknown = JSON.parse(value); if (Array.isArray(parsed)) choices = parsed as Choice[] } catch { /* Invalid input starts empty. */ }
  function save(next: Choice[]) { onChange(JSON.stringify(next)) }
  function change(index: number, patch: Partial<Choice>) { save(choices.map((c, i) => i === index ? { ...c, ...patch } : c)) }
  return <span className="option-editor">{choices.map((choice, index) => <span className="choice-editor" key={index}>
    <span>زر {choice.id}</span>
    <select aria-label="اللون" value={choice.color} onChange={e => change(index, { color: e.target.value as Choice['color'] })}>
      {Object.entries(colorNames).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>
    <select aria-label="الشكل" value={choice.shape} onChange={e => change(index, { shape: e.target.value as Choice['shape'] })}>
      {Object.entries(shapeNames).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>
    <input aria-label="الرقم" type="number" value={choice.number} onChange={e => change(index, { number: Number(e.target.value) })} />
    <button type="button" className="outline-button" onClick={() => save(choices.filter((_, i) => i !== index))}>إزالة</button>
  </span>)}
  <button type="button" className="outline-button" disabled={choices.length >= 6} onClick={() =>
    save([...choices, { id: Math.max(-1, ...choices.map(c => c.id)) + 1, color: 'green', shape: 'circle', number: 1 }])}>إضافة زر</button></span>
}
