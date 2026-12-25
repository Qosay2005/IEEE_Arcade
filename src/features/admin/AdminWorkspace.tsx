import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BarChart3, Settings, Users, Gamepad2, Trophy, ListChecks, Timer, Volume2 } from 'lucide-react'
import { ArcadeFrame } from '../../components/layout/ArcadeFrame'
import { DataState, EmptyState, Pagination } from '../../components/ui/DataState'
import { dataKeys } from '../../data/queries'
import { dashboardTotals, deleteContent, listContent, recentAttempts,
  saveContent, gameName } from '../../data/services'
import { supabase } from '../../lib/supabase'
import type { ContentRecord, ContentTable } from '../../data/types'

import { GameManager } from './GameManager'
import { PlayerManager } from './PlayerManager'
import { WebsiteEditor } from './WebsiteEditor'
import { ChoicesEditor } from './ChoicesEditor'
import { QuizEditor } from './QuizEditor'
import { LeaderboardManager } from './LeaderboardManager'
import { AudioManager } from './AudioManager'
import { ContentManager } from './ContentManager'
import { isBuiltin, templateContentTable, templateOf } from '../../games/registry'
import { useGames } from '../../data/queries'
import { checkContent, contentFields, contentRoutes, initialContent } from './contentFields'

const nav = [
  { path: '', label: 'نظرة عامة', icon: BarChart3 }, { path: '/players', label: 'اللاعبون', icon: Users },
  { path: '/games', label: 'الألعاب', icon: Gamepad2 }, { path: '/content', label: 'الأسئلة والتحديات', icon: ListChecks },
  { path: '/timers', label: 'الوقت والنقاط', icon: Timer }, { path: '/leaderboard', label: 'الترتيب', icon: Trophy },
  { path: '/website', label: 'محتوى الموقع', icon: Settings }, { path: '/settings', label: 'الإعدادات العامة', icon: Settings },
  { path: '/audio', label: 'الموسيقى والمؤثرات', icon: Volume2 },
]
function useRefresh() {
  const qc = useQueryClient()
  return () => qc.invalidateQueries({ queryKey: dataKeys.all })
}
function Notice({ children }: { children: string }) { return children ? <p className="data-note" role="status">{children}</p> : null }

function Overview() {
  const q = useQuery({ queryKey: [...dataKeys.all, 'totals'], queryFn: dashboardTotals, enabled: Boolean(supabase) })
  const activity = useQuery({ queryKey: [...dataKeys.all, 'activity'], queryFn: () => recentAttempts(0, 10), enabled: Boolean(supabase) })
  return <><h2>نظرة عامة</h2><DataState loading={q.isPending} error={q.isError} retry={() => void q.refetch()}>
    {q.data && <><div className="stat-grid"><div><span>اللاعبون</span><strong>{q.data.players}</strong></div>
      <div><span>المحاولات</span><strong>{q.data.attempts}</strong></div><div><span>المكتملة</span><strong>{q.data.completed}</strong></div><div><span>متوسط النقاط</span><strong>{q.data.average_score}</strong></div></div>
      <section className="data-panel"><h3>المحاولات حسب اللعبة</h3><p>الأكثر لعبًا · {q.data.attempts ? q.data.counts[0]?.game : 'لا توجد محاولات'}</p><div className="chart-bars">
        {q.data.counts.map(c => <div key={c.game}><span>{c.game}</span><i style={{ width: (q.data.attempts ? c.count / q.data.attempts * 100 : 0) + '%' }} /><b>{c.count}</b></div>)}</div></section></>}
  </DataState><section className="data-panel"><h3>النشاط الأخير</h3>
    <DataState loading={activity.isPending} error={activity.isError} retry={() => void activity.refetch()}>
      {!activity.data?.length ? <EmptyState>لا توجد محاولات.</EmptyState> : <ul className="activity-list">{activity.data.map(a =>
        <li key={a.id}><span>{gameName(a.game_id)}</span><b>{a.score}</b><time>{new Date(a.completed_at).toLocaleDateString('ar')}</time></li>)}</ul>}
    </DataState></section></>
}

function ContentEditor({ table, gameId }: { table: ContentTable; gameId?: string }) {
  const [page, setPage] = useState(0)
  const [search, setSearch] = useState('')
  const [difficulty, setDifficulty] = useState('')
  const [category, setCategory] = useState('')
  const [preview, setPreview] = useState(false)
  const [edit, setEdit] = useState<Partial<ContentRecord> | null>(null)
  const [jsonText, setJsonText] = useState<Record<string, string>>({})
  const [message, setMessage] = useState('')
  const refresh = useRefresh()
  const q = useQuery({ queryKey: [...dataKeys.all, 'content', table, gameId, page, search, difficulty, category], queryFn: () => listContent(table, page, 20, search, difficulty, gameId, category) })
  const save = useMutation({ mutationFn: (r: Omit<ContentRecord, 'id'> & { id?: string }) => saveContent(table, r, gameId),
    onSuccess: async () => { await refresh(); setEdit(null); setMessage('تم حفظ التغييرات.') },
    onError: () => setMessage('تعذّر حفظ التغييرات.') })
  const remove = useMutation({ mutationFn: (id: string) => deleteContent(table, id),
    onSuccess: async () => { await refresh(); setMessage('تم حذف العنصر.') }, onError: () => setMessage('تعذّر حذف العنصر.') })
  function open(record?: ContentRecord, duplicate = false) {
    const value = record ? { ...record, data: { ...record.data }, ...(duplicate ? { id: undefined, title: record.title + ' — نسخة', display_order: record.display_order + 1 } : {}) } :
      { title: '', data: initialContent(table), is_active: true, display_order: 0 }
    setEdit(value); setMessage(''); setPreview(false)
    setJsonText(Object.fromEntries(contentFields[table].filter(f => f.type === 'json').map(f => [f.key, JSON.stringify(value.data[f.key] ?? [], null, 2)])))
  }
  function submit() {
    if (!edit?.title?.trim() || !edit.data) return
    const data = { ...edit.data }
    try { for (const f of contentFields[table].filter(f => f.type === 'json')) data[f.key] = JSON.parse(jsonText[f.key] || '[]') }
    catch { setMessage('صيغة JSON غير صحيحة.'); return }
    const problem = checkContent(table, data)
    if (problem) { setMessage(problem); return }
    save.mutate({ id: edit.id, title: edit.title.trim(), data, is_active: edit.is_active ?? true, display_order: edit.display_order ?? 0 })
  }
  return <><div className="data-heading"><h2>إدارة المحتوى</h2><button className="primary-button" onClick={() => open()}>إضافة عنصر</button></div>
    <Notice>{message}</Notice>
    <label className="data-field">البحث<input value={search} onChange={e => { setSearch(e.target.value); setPage(0) }} /></label>
    {table === 'brain_rush_questions' && <label className="data-field">الصعوبة<select value={difficulty}
      onChange={e => { setDifficulty(e.target.value); setPage(0) }}><option value="">الكل</option>
      {[1,2,3,4,5].map(n => <option key={n} value={n}>{n}</option>)}</select></label>}
    {table === 'brain_rush_questions' && <label className="data-field">الفئة<input value={category}
      onChange={e => { setCategory(e.target.value); setPage(0) }} /></label>}
    <DataState loading={q.isPending} error={q.isError} retry={() => void q.refetch()}>
      {!q.data?.length ? <EmptyState>لا يوجد محتوى مسجّل.</EmptyState> : <div className="table-scroll"><table className="data-table">
        <thead><tr><th>العنوان</th><th>الحالة</th><th>الإجراءات</th></tr></thead><tbody>{q.data.map(r => <tr key={r.id}>
          <td>{r.title}</td><td>{r.is_active ? 'نشط' : 'غير نشط'}</td><td><div className="row-actions">
            <button className="outline-button" onClick={() => open(r)}>تعديل</button>
            <button className="outline-button" onClick={() => open(r, true)}>نسخ</button>
            <button className="outline-button" onClick={() => { if (window.confirm('هل تريد حذف هذا العنصر؟')) remove.mutate(r.id) }}>حذف</button>
          </div></td></tr>)}</tbody></table></div>}
      <Pagination page={page} onPage={setPage} hasNext={(q.data?.length ?? 0) === 20} />
    </DataState>
    {edit && <form className="data-panel edit-form" onSubmit={e => { e.preventDefault(); submit() }}>
      <h3>{edit.id ? 'تعديل العنصر' : 'عنصر جديد'}</h3>
      <label className="data-field">العنوان<input required value={edit.title ?? ''} onChange={e => setEdit({ ...edit, title: e.target.value })} /></label>
      {contentFields[table].map(f => <label className="data-field" key={f.key}>{f.label}
        {table === 'reaction_challenges' && f.key === 'choices' ? <ChoicesEditor value={jsonText.choices ?? '[]'}
          onChange={value => setJsonText({ ...jsonText, choices: value })} /> :
          table === 'brain_rush_questions' && f.key === 'options' ? <OptionEditor value={jsonText.options ?? '[]'}
          onChange={value => setJsonText({ ...jsonText, options: value })} /> :
          table === 'brain_rush_questions' && f.key === 'correctIndex' ? <select value={Number(edit.data?.correctIndex ?? 0)}
            onChange={e => setEdit({ ...edit, data: { ...edit.data, correctIndex: Number(e.target.value) } })}>
            {[0, 1, 2, 3].map(i => <option key={i} value={i}>{readOptions(jsonText.options ?? '[]')[i] || 'الخيار ' + (i + 1)}</option>)}
          </select> :
          f.type === 'json' ? <textarea dir="ltr" value={jsonText[f.key] ?? ''} onChange={e => setJsonText({ ...jsonText, [f.key]: e.target.value })} /> :
          f.type === 'long' ? <textarea value={String(edit.data?.[f.key] ?? '')} onChange={e => setEdit({ ...edit, data: { ...edit.data, [f.key]: e.target.value } })} /> :
          <input type={f.type === 'number' ? 'number' : 'text'} value={String(edit.data?.[f.key] ?? '')}
            onChange={e => setEdit({ ...edit, data: { ...edit.data, [f.key]: f.type === 'number' ? Number(e.target.value) : e.target.value } })} />}
      </label>)}
      <label className="data-field">الترتيب<input type="number" value={edit.display_order ?? 0} onChange={e => setEdit({ ...edit, display_order: Number(e.target.value) })} /></label>
      <label><input type="checkbox" checked={edit.is_active ?? true} onChange={e => setEdit({ ...edit, is_active: e.target.checked })} /> نشط</label>
      <button type="button" className="outline-button" onClick={() => setPreview(!preview)}>{preview ? 'إخفاء المعاينة' : 'معاينة'}</button>
      {preview && <div className="data-panel"><h3>{edit.title}</h3><p>{String(edit.data?.instruction ?? edit.data?.description ?? '')}</p>
        {table === 'brain_rush_questions' && <OptionPreview value={jsonText.options ?? '[]'} />}</div>}
      <div className="game-actions"><button className="primary-button" disabled={save.isPending}>حفظ</button>
        <button type="button" className="outline-button" onClick={() => setEdit(null)}>إلغاء</button></div>
    </form>}
  </>
}

function readOptions(value: string): string[] {
  try { const parsed: unknown = JSON.parse(value); return Array.isArray(parsed) ? parsed.map(String) : [] } catch { return [] }
}
function OptionEditor({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const options = readOptions(value)
  return <span className="option-editor">{options.map((option, index) => <span key={index} className="row-actions">
    <input aria-label={'الخيار ' + (index + 1)} value={option} onChange={e => onChange(JSON.stringify(options.map((o, i) => i === index ? e.target.value : o)))} />
    <button type="button" className="outline-button" onClick={() => onChange(JSON.stringify(options.filter((_, i) => i !== index)))}>إزالة</button>
  </span>)}<button type="button" className="outline-button" disabled={options.length >= 4}
    onClick={() => onChange(JSON.stringify([...options, '']))}>إضافة خيار</button></span>
}
function OptionPreview({ value }: { value: string }) {
  return <ul>{readOptions(value).map((option, i) => <li key={i}>{option}</li>)}</ul>
}

export function AdminWorkspace() {
  const { pathname } = useLocation()
  const games = useGames()
  const path = pathname.replace(/^\/admin/, '').replace(/\/$/, '')
  if (path === '/login') return <Navigate to="/admin" replace />
  const table = contentRoutes[path.slice(1)]
  const contentId = /^\/games\/([^/]+)\/content$/.exec(path)?.[1]
  const contentGame = games.data?.find(g => g.id === contentId)
  return <ArcadeFrame>
    <p className="data-note">مساحة تطوير غير مقيّدة بالصلاحيات. ليست لوحة إدارة للإنتاج.</p>
    {!supabase ? <EmptyState>اتصال قاعدة البيانات غير مُعدّ.</EmptyState> :
      <div className="admin-layout"><aside className="admin-nav"><h2>إدارة المنصة</h2>
        {nav.map(n => <Link key={n.path} to={'/admin' + n.path} className={path === n.path ? 'active' : ''}><n.icon size={18} />{n.label}</Link>)}</aside>
        <section className="data-panel admin-content">
          {path === '' ? <Overview /> : path === '/players' ? <PlayerManager /> :
            contentId ? games.isLoading ? <p role="status">جارٍ التحميل...</p> : contentGame && ['quiz','true-false'].includes(templateOf(contentGame))
              ? <QuizEditor key={contentId} gameId={contentId} binary={templateOf(contentGame) === 'true-false'} /> :
                contentGame && isBuiltin(templateOf(contentGame)) && templateContentTable(templateOf(contentGame))
                  ? <ContentEditor key={contentId} table={templateContentTable(templateOf(contentGame))!} gameId={contentId} /> : <EmptyState>القالب غير متاح.</EmptyState> :
            (path === '/games' || path.startsWith('/games/')) ? <GameManager key={path} id={path.split('/')[2]} /> :
            path === '/content' ? <ContentManager /> : path === '/timers' ? <ContentManager timers /> :
            path === '/leaderboard' ? <LeaderboardManager /> : path === '/audio' ? <AudioManager /> : path === '/settings' ? <WebsiteEditor general /> : path === '/website' ? <WebsiteEditor /> :
              table ? <ContentEditor key={table} table={table} /> : <Navigate to="/admin" replace />}
        </section></div>}
  </ArcadeFrame>
}




