import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { DataState, EmptyState, Pagination } from '../../components/ui/DataState'
import { deleteContent, listContent, saveContent } from '../../data/services'
import type { ContentRecord } from '../../data/types'
import { dataKeys } from '../../data/queries'

type Draft = { id?: string; title: string; options: string[]; correct: number; seconds: number | null; points: number | null; active: boolean; order: number }
export function QuizEditor({ gameId, binary }: { gameId: string; binary: boolean }) {
  const [page, setPage] = useState(0)
  const [search, setSearch] = useState('')
  const [draft, setDraft] = useState<Draft | null>(null)
  const [message, setMessage] = useState('')
  const qc = useQueryClient()
  const query = useQuery({ queryKey: [...dataKeys.all, 'quiz-editor', gameId, page, search],
    queryFn: () => listContent('brain_rush_questions', page, 20, search, '', gameId) })
  async function refresh() { await qc.invalidateQueries({ queryKey: dataKeys.all }) }
  const save = useMutation({ mutationFn: async (d: Draft) => saveContent('brain_rush_questions', {
    id: d.id, title: d.title.trim(), is_active: d.active, display_order: d.order,
    data: { options: d.options, correctIndex: d.correct, seconds: d.seconds, points: d.points }
  }, gameId), onSuccess: async () => { await refresh(); setDraft(null); setMessage('تم حفظ السؤال.') }, onError: () => setMessage('تعذّر حفظ السؤال.') })
  const remove = useMutation({ mutationFn: (id: string) => deleteContent('brain_rush_questions', id),
    onSuccess: async () => { await refresh(); setMessage('تم حذف السؤال.') }, onError: () => setMessage('تعذّر حذف السؤال.') })
  function open(row?: ContentRecord, copy = false) {
    setMessage('')
    setDraft(row ? { id: copy ? undefined : row.id, title: row.title + (copy ? ' — نسخة' : ''),
      options: binary ? ['صح','خطأ'] : Array.isArray(row.data.options) ? row.data.options.map(String) : ['', '', '', ''],
      correct: Number(row.data.correctIndex ?? 0), seconds: row.data.seconds == null ? null : Number(row.data.seconds),
      points: row.data.points == null ? null : Number(row.data.points),
      active: row.is_active, order: row.display_order + Number(copy) } :
      { title: '', options: binary ? ['صح','خطأ'] : ['', '', '', ''], correct: 0, seconds: null, points: null, active: true, order: 0 })
  }
  function submit(d: Draft) {
    if (!d.title.trim() || d.options.some(o => !o.trim()) || new Set(d.options.map(o => o.trim())).size !== d.options.length ||
      d.correct < 0 || d.correct >= d.options.length) { setMessage('أكمل السؤال وخياراته وحدد الإجابة الصحيحة.'); return }
    save.mutate(d)
  }
  return <><div className="data-heading"><h2>أسئلة اللعبة</h2><button className="primary-button" onClick={() => open()}>إضافة سؤال</button></div>
    <Link className="outline-button" to={'/admin/games/' + gameId}>إعدادات اللعبة</Link>
    <label className="data-field">البحث<input value={search} onChange={e => { setSearch(e.target.value); setPage(0) }} /></label>
    <p role="status">{message}</p>
    <DataState loading={query.isPending} error={query.isError} retry={() => void query.refetch()}>
      {!query.data?.length ? <EmptyState>لا توجد أسئلة.</EmptyState> : <ul className="activity-list">{query.data.map(row => <li key={row.id}>
        <span>{row.title} · {row.is_active ? 'نشط' : 'متوقف'}</span><div className="row-actions">
          <button className="outline-button" onClick={() => open(row)}>تعديل</button>
          <button className="outline-button" onClick={() => open(row, true)}>نسخ</button>
          <button className="outline-button" onClick={() => { if (window.confirm('حذف السؤال؟')) remove.mutate(row.id) }}>حذف</button>
        </div></li>)}</ul>}
      <Pagination page={page} onPage={setPage} hasNext={(query.data?.length ?? 0) === 20} />
    </DataState>
    {draft && <form className="data-panel edit-form" onSubmit={e => { e.preventDefault(); submit(draft) }}>
      <label className="data-field">السؤال<input required value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })} /></label>
      {draft.options.map((option, i) => <label key={i} className="data-field">الخيار {i + 1}<input required readOnly={binary} value={option}
        onChange={e => setDraft({ ...draft, options: draft.options.map((o, j) => i === j ? e.target.value : o) })} /></label>)}
      <label className="data-field">الإجابة الصحيحة<select value={draft.correct} onChange={e => setDraft({ ...draft, correct: Number(e.target.value) })}>
        {draft.options.map((o, i) => <option key={i} value={i}>{o || 'الخيار ' + (i + 1)}</option>)}</select></label>
      {([['seconds','الوقت بالثواني (فارغ لاستخدام الافتراضي)',1],['points','النقاط (فارغ لاستخدام الافتراضي)',0],['order','الترتيب',0]] as const).map(([key,label,min]) =>
        <label className="data-field" key={key}>{label}<input type="number" min={min} required={key === 'order'} value={draft[key] ?? ''}
          onChange={e => setDraft({ ...draft, [key]: e.target.value === '' ? null : Number(e.target.value) })} /></label>)}
      <label className="editor-check"><input type="checkbox" checked={draft.active} onChange={e => setDraft({ ...draft, active: e.target.checked })} /> نشط</label>
      <div className="row-actions"><button className="primary-button" disabled={save.isPending}>حفظ</button>
        <button type="button" className="outline-button" onClick={() => setDraft(null)}>إلغاء</button></div>
    </form>}
  </>
}
