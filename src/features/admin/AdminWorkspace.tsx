import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BarChart3, Settings, Users, Gamepad2, Trophy, BrainCircuit, Zap, Layers3, DoorOpen } from 'lucide-react'
import { ArcadeFrame } from '../../components/layout/ArcadeFrame'
import { DataState, EmptyState, Pagination } from '../../components/ui/DataState'
import { dataKeys, useGames, useSettings } from '../../data/queries'
import { dashboardTotals, deleteContent, getPlayer, leaderboard, listContent, listPlayers, playerSummary, recentAttempts,
  saveContent, saveSettings, updateGame, gameName } from '../../data/services'
import { supabase } from '../../lib/supabase'
import type { ArcadeSettings, ContentRecord, ContentTable, GameRecord } from '../../data/types'
import type { GameId } from '../shared/types'
import { checkContent, contentFields, contentRoutes, initialContent } from './contentFields'

const nav = [
  { path: '', label: 'نظرة عامة', icon: BarChart3 }, { path: '/players', label: 'اللاعبون', icon: Users },
  { path: '/games', label: 'الألعاب', icon: Gamepad2 }, { path: '/brain-rush', label: 'أسئلة الدماغ', icon: BrainCircuit },
  { path: '/reaction', label: 'تحديات الاستجابة', icon: Zap }, { path: '/memory', label: 'محتوى الذاكرة', icon: Layers3 },
  { path: '/escape-room', label: 'ألغاز الغرفة', icon: DoorOpen }, { path: '/leaderboard', label: 'الترتيب', icon: Trophy },
  { path: '/settings', label: 'الإعدادات', icon: Settings },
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

function Players() {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [selected, setSelected] = useState<string | null>(null)
  const q = useQuery({ queryKey: [...dataKeys.all, 'players', search, page], queryFn: () => listPlayers(search, page, 20) })
  const detail = useQuery({ queryKey: [...dataKeys.all, 'player', selected], queryFn: () => getPlayer(selected!), enabled: Boolean(selected) })
  const summary = useQuery({ queryKey: [...dataKeys.all, 'summary', selected], queryFn: () => playerSummary(selected!), enabled: Boolean(selected) })
  return <><h2>اللاعبون</h2><label className="data-field">البحث بالاسم<input value={search} onChange={e => { setSearch(e.target.value); setPage(0) }} /></label>
    <DataState loading={q.isPending} error={q.isError} retry={() => void q.refetch()}>
      {!q.data?.length ? <EmptyState>لا يوجد لاعبون مطابقون.</EmptyState> : <div className="table-scroll"><table className="data-table">
        <thead><tr><th>الاسم</th><th>المعرّف</th><th>التفاصيل</th></tr></thead><tbody>{q.data.map(p => <tr key={p.id}>
          <td>{p.display_name}</td><td dir="ltr">{p.id.slice(0, 8)}</td><td><button className="outline-button" onClick={() => setSelected(p.id)}>عرض</button></td></tr>)}</tbody>
      </table></div>}<Pagination page={page} onPage={setPage} hasNext={(q.data?.length ?? 0) === 20} />
    </DataState>
    {selected && <section className="data-panel"><button className="outline-button" onClick={() => setSelected(null)}>إغلاق</button>
      <DataState loading={detail.isPending || summary.isPending} error={detail.isError || summary.isError} retry={() => { void detail.refetch(); void summary.refetch() }}>
        <h3>{detail.data?.display_name}</h3><p>المحاولات · {summary.data?.attempts ?? 0}</p>
        <ul className="activity-list">{summary.data?.recent.map(a => <li key={a.id}>{gameName(a.game_id)} · {a.score}</li>)}</ul>
      </DataState></section>}
  </>
}

function Games() {
  const q = useGames()
  const refresh = useRefresh()
  const [edit, setEdit] = useState<GameRecord | null>(null)
  const [configText, setConfigText] = useState('{}')
  const [configError, setConfigError] = useState(false)
  const mutation = useMutation({ mutationFn: updateGame, onSuccess: async () => { await refresh(); setEdit(null) } })
  return <><h2>إدارة الألعاب</h2><DataState loading={q.isPending} error={q.isError} retry={() => void q.refetch()}>
    <div className="achievement-grid">{q.data?.map(g => <div className="achievement-card" key={g.id}><h3>{g.name_ar}</h3>
      <p>{g.description}</p><small>{g.is_active ? 'نشطة' : 'غير نشطة'}</small>
      <button className="outline-button" onClick={() => { mutation.reset(); setEdit({ ...g }); setConfigText(JSON.stringify(g.configuration, null, 2)); setConfigError(false) }}>تعديل</button></div>)}</div>
  </DataState>
  {edit && <form className="data-panel edit-form" onSubmit={e => {
    e.preventDefault()
    try {
      const configuration: unknown = JSON.parse(configText)
      if (!configuration || typeof configuration !== 'object' || Array.isArray(configuration)) throw new Error()
      setConfigError(false); mutation.mutate({ ...edit, configuration: configuration as Record<string, unknown> })
    } catch { setConfigError(true) }
  }}>
    <h3>تعديل اللعبة</h3><label className="data-field">الاسم<input required value={edit.name_ar} onChange={e => setEdit({ ...edit, name_ar: e.target.value })} /></label>
    <label className="data-field">الوصف<textarea value={edit.description} onChange={e => setEdit({ ...edit, description: e.target.value })} /></label>
    <label className="data-field">الترتيب<input type="number" value={edit.display_order} onChange={e => setEdit({ ...edit, display_order: Number(e.target.value) })} /></label>
    <label className="data-field">إعدادات اللعبة بصيغة JSON<textarea dir="ltr" value={configText} onChange={e => setConfigText(e.target.value)} /></label>
    {configError && <p role="alert">صيغة الإعدادات غير صحيحة.</p>}
    <label><input type="checkbox" checked={edit.is_active} onChange={e => setEdit({ ...edit, is_active: e.target.checked })} /> نشطة</label>
    <div className="game-actions"><button className="primary-button" disabled={mutation.isPending}>حفظ</button><button type="button" className="outline-button" onClick={() => setEdit(null)}>إلغاء</button></div>
    <Notice>{mutation.isError ? 'تعذّر حفظ التغييرات.' : ''}</Notice>
  </form>}</>
}

function ContentEditor({ table }: { table: ContentTable }) {
  const [page, setPage] = useState(0)
  const [edit, setEdit] = useState<Partial<ContentRecord> | null>(null)
  const [jsonText, setJsonText] = useState<Record<string, string>>({})
  const [message, setMessage] = useState('')
  const refresh = useRefresh()
  const q = useQuery({ queryKey: [...dataKeys.all, 'content', table, page], queryFn: () => listContent(table, page, 20) })
  const save = useMutation({ mutationFn: (r: Omit<ContentRecord, 'id'> & { id?: string }) => saveContent(table, r),
    onSuccess: async () => { await refresh(); setEdit(null); setMessage('تم حفظ التغييرات.') },
    onError: () => setMessage('تعذّر حفظ التغييرات.') })
  const remove = useMutation({ mutationFn: (id: string) => deleteContent(table, id),
    onSuccess: async () => { await refresh(); setMessage('تم حذف العنصر.') }, onError: () => setMessage('تعذّر حذف العنصر.') })
  function open(record?: ContentRecord) {
    const value = record ? { ...record, data: { ...record.data } } : { title: '', data: initialContent(table), is_active: true, display_order: 0 }
    setEdit(value); setMessage('')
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
    <DataState loading={q.isPending} error={q.isError} retry={() => void q.refetch()}>
      {!q.data?.length ? <EmptyState>لا يوجد محتوى مسجّل.</EmptyState> : <div className="table-scroll"><table className="data-table">
        <thead><tr><th>العنوان</th><th>الحالة</th><th>الإجراءات</th></tr></thead><tbody>{q.data.map(r => <tr key={r.id}>
          <td>{r.title}</td><td>{r.is_active ? 'نشط' : 'غير نشط'}</td><td><div className="row-actions">
            <button className="outline-button" onClick={() => open(r)}>تعديل</button>
            <button className="outline-button" onClick={() => { if (window.confirm('هل تريد حذف هذا العنصر؟')) remove.mutate(r.id) }}>حذف</button>
          </div></td></tr>)}</tbody></table></div>}
      <Pagination page={page} onPage={setPage} hasNext={(q.data?.length ?? 0) === 20} />
    </DataState>
    {edit && <form className="data-panel edit-form" onSubmit={e => { e.preventDefault(); submit() }}>
      <h3>{edit.id ? 'تعديل العنصر' : 'عنصر جديد'}</h3>
      <label className="data-field">العنوان<input required value={edit.title ?? ''} onChange={e => setEdit({ ...edit, title: e.target.value })} /></label>
      {contentFields[table].map(f => <label className="data-field" key={f.key}>{f.label}
        {f.type === 'json' ? <textarea dir="ltr" value={jsonText[f.key] ?? ''} onChange={e => setJsonText({ ...jsonText, [f.key]: e.target.value })} /> :
          f.type === 'long' ? <textarea value={String(edit.data?.[f.key] ?? '')} onChange={e => setEdit({ ...edit, data: { ...edit.data, [f.key]: e.target.value } })} /> :
          <input type={f.type === 'number' ? 'number' : 'text'} value={String(edit.data?.[f.key] ?? '')}
            onChange={e => setEdit({ ...edit, data: { ...edit.data, [f.key]: f.type === 'number' ? Number(e.target.value) : e.target.value } })} />}
      </label>)}
      <label className="data-field">الترتيب<input type="number" value={edit.display_order ?? 0} onChange={e => setEdit({ ...edit, display_order: Number(e.target.value) })} /></label>
      <label><input type="checkbox" checked={edit.is_active ?? true} onChange={e => setEdit({ ...edit, is_active: e.target.checked })} /> نشط</label>
      <div className="game-actions"><button className="primary-button" disabled={save.isPending}>حفظ</button>
        <button type="button" className="outline-button" onClick={() => setEdit(null)}>إلغاء</button></div>
    </form>}
  </>
}

function Rankings() {
  const [game, setGame] = useState<GameId | ''>('')
  const [page, setPage] = useState(0)
  const q = useQuery({ queryKey: [...dataKeys.all, 'leaderboard', game || null, page], queryFn: () => leaderboard(game || null, page, 20) })
  return <><h2>الترتيب غير الموثّق</h2><label className="data-field">اللعبة<select value={game} onChange={e => { setGame(e.target.value as GameId | ''); setPage(0) }}>
    <option value="">الترتيب العام</option>{nav.filter(n => n.path in contentRoutes).map(n => <option key={n.path} value={n.path.slice(1)}>{n.label}</option>)}</select></label>
    <DataState loading={q.isPending} error={q.isError} retry={() => void q.refetch()}>
      {!q.data?.length ? <EmptyState>لا توجد نتائج.</EmptyState> : <div className="table-scroll"><table className="data-table"><thead><tr><th>الترتيب</th><th>اللاعب</th><th>النقاط</th></tr></thead>
        <tbody>{q.data.map(r => <tr key={r.player_id}><td>{r.rank}</td><td>{r.display_name}</td><td>{r.score}</td></tr>)}</tbody></table></div>}
      <Pagination page={page} onPage={setPage} hasNext={(q.data?.length ?? 0) === 20} />
    </DataState>
  </>
}
function SettingsEditor() {
  const q = useSettings()
  const refresh = useRefresh()
  const [edit, setEdit] = useState<ArcadeSettings | null>(null)
  const [message, setMessage] = useState('')
  const save = useMutation({ mutationFn: saveSettings, onSuccess: async () => { await refresh(); setEdit(null); setMessage('تم حفظ الإعدادات.') },
    onError: () => setMessage('تعذّر حفظ الإعدادات.') })
  const value = edit ?? q.data
  return <><h2>إعدادات المنصة</h2><DataState loading={q.isPending} error={q.isError} retry={() => void q.refetch()}>
    {value && <form className="edit-form" onSubmit={e => { e.preventDefault(); save.mutate(value) }}>
      <label className="data-field">العنوان<input required value={value.title} onChange={e => setEdit({ ...value, title: e.target.value })} /></label>
      <label className="data-field">رسالة الترحيب<input value={value.welcomeMessage} onChange={e => setEdit({ ...value, welcomeMessage: e.target.value })} /></label>
      <label className="data-field">مهلة الخمول بالثواني<input type="number" min={10} max={3600} value={value.idleSeconds}
        onChange={e => setEdit({ ...value, idleSeconds: Number(e.target.value) })} /></label>
      {([['boothMode','وضع المنصة'],['soundEffects','المؤثرات الصوتية'],['leaderboardVisible','إظهار الترتيب']] as const).map(([key,label]) =>
        <label key={key}><input type="checkbox" checked={value[key]} onChange={e => setEdit({ ...value, [key]: e.target.checked })} /> {label}</label>)}
      <button className="primary-button" disabled={save.isPending}>حفظ الإعدادات</button><Notice>{message}</Notice>
    </form>}
  </DataState></>
}
export function AdminWorkspace() {
  const { pathname } = useLocation()
  const path = pathname.replace(/^\/admin/, '').replace(/\/$/, '')
  if (path === '/login') return <Navigate to="/admin" replace />
  const table = contentRoutes[path.slice(1)]
  return <ArcadeFrame>
    <p className="data-note">مساحة تطوير غير مقيّدة بالصلاحيات. ليست لوحة إدارة للإنتاج.</p>
    {!supabase ? <EmptyState>اتصال قاعدة البيانات غير مُعدّ.</EmptyState> :
      <div className="admin-layout"><aside className="admin-nav"><h2>إدارة المنصة</h2>
        {nav.map(n => <Link key={n.path} to={'/admin' + n.path} className={path === n.path ? 'active' : ''}><n.icon size={18} />{n.label}</Link>)}</aside>
        <section className="data-panel admin-content">
          {path === '' ? <Overview /> : path === '/players' ? <Players /> : path === '/games' ? <Games /> :
            path === '/leaderboard' ? <Rankings /> : path === '/settings' ? <SettingsEditor /> :
              table ? <ContentEditor key={table} table={table} /> : <Navigate to="/admin" replace />}
        </section></div>}
  </ArcadeFrame>
}

