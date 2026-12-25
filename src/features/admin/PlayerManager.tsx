import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { DataState, EmptyState, Pagination } from '../../components/ui/DataState'
import { dataKeys } from '../../data/queries'
import { setPlayerArchived, duplicateNames, getPlayer, listPlayers, playerSummary, playerAttempts, updatePlayer, gameName } from '../../data/services'
import { normalizePlayerName } from '../../data/website'

export function PlayerManager() {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [archived, setArchived] = useState(false)
  const [reviewPage, setReviewPage] = useState(0)
  const [selected, setSelected] = useState<string | null>(null)
  const [checked, setChecked] = useState<string[]>([])
  const [historyPage, setHistoryPage] = useState(0)
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')
  const qc = useQueryClient()
  const q = useQuery({ queryKey: [...dataKeys.all, 'players', search, page, archived], queryFn: () => listPlayers(search, page, 20, archived) })
  const duplicates = useQuery({ queryKey: [...dataKeys.all, 'duplicates', reviewPage], queryFn: () => duplicateNames(reviewPage, 20) })
  const detail = useQuery({ queryKey: [...dataKeys.all, 'player', selected], queryFn: () => getPlayer(selected!), enabled: Boolean(selected) })
  const summary = useQuery({ queryKey: [...dataKeys.all, 'summary', selected], queryFn: () => playerSummary(selected!), enabled: Boolean(selected) })
  const history = useQuery({ queryKey: [...dataKeys.all, 'player-history', selected, historyPage],
    queryFn: () => playerAttempts(selected!, historyPage, 20), enabled: Boolean(selected) })
  const mutation = useMutation({ mutationFn: async ({ id, action }: { id: string; action: 'save' | 'archive' | 'restore' }) => {
    if (action === 'save') await updatePlayer(id, name)
    else await setPlayerArchived(id, action === 'archive')
    return action
  }, onSuccess: async action => {
    await qc.invalidateQueries({ queryKey: dataKeys.all }); setMessage(action === 'archive' ? 'تمت أرشفة اللاعب مع حفظ سجله.' : action === 'restore' ? 'تمت استعادة اللاعب.' : 'تم حفظ بيانات اللاعب.')
    if (action !== 'save') setSelected(null)
  }, onError: error => setMessage(error instanceof Error ? error.message : 'تعذّر تحديث اللاعب.') })
  const bulk = useMutation({ mutationFn: async () => {
    const ids = [...checked]
    const results = await Promise.allSettled(ids.map(id => setPlayerArchived(id, true)))
    return { archived: results.filter(r => r.status === 'fulfilled').length, failedIds: ids.filter((_, i) => results[i].status === 'rejected') }
  }, onSuccess: async result => {
    setMessage('تمت أرشفة ' + result.archived + '، وتعذّرت أرشفة ' + result.failedIds.length + '.')
    setChecked(result.failedIds); setSelected(null); await qc.invalidateQueries({ queryKey: dataKeys.all })
  } })
  function select(id: string, displayName: string) { setSelected(id); setName(displayName); setHistoryPage(0); setMessage('') }
  return <><h2>إدارة اللاعبين</h2>
    <label className="editor-check"><input type="checkbox" checked={archived} disabled={bulk.isPending || mutation.isPending}
      onChange={e => { setArchived(e.target.checked); setPage(0); setChecked([]); setSelected(null); setMessage('') }} /> عرض اللاعبين المؤرشفين</label>
    <label className="data-field">البحث بالاسم<input value={search} onChange={e => { setSearch(e.target.value); setPage(0) }} /></label>
    {!archived && <button className="outline-button" disabled={!checked.length || bulk.isPending} onClick={() => {
      if (window.confirm('أرشفة ' + checked.length + ' لاعب؟ ستُحفظ ملفاتهم ومحاولاتهم وإنجازاتهم، ولن يتمكنوا من بدء ألعاب جديدة.')) bulk.mutate()
    }}>أرشفة المحددين · {checked.length}</button>}
    {message && <p className="data-note" role="status">{message}</p>}
    <DataState loading={q.isPending} error={q.isError} retry={() => void q.refetch()}>
      {!q.data?.length ? <EmptyState>لا يوجد لاعبون مطابقون.</EmptyState> : <div className="table-scroll"><table className="data-table">
        <thead><tr><th>تحديد</th><th>الاسم</th><th>المعرّف</th><th>التفاصيل</th></tr></thead><tbody>{q.data.map(p => <tr key={p.id}>
          <td>{!archived && <input type="checkbox" aria-label={'تحديد ' + p.display_name} disabled={bulk.isPending} checked={checked.includes(p.id)}
            onChange={e => setChecked(e.target.checked ? [...checked, p.id] : checked.filter(id => id !== p.id))} />}</td>
          <td>{p.display_name}</td><td dir="ltr">{p.id.slice(0, 8)}</td><td><button className="outline-button" onClick={() => select(p.id, p.display_name)}>عرض</button></td></tr>)}</tbody>
      </table></div>}
      <Pagination page={page} onPage={setPage} hasNext={(q.data?.length ?? 0) === 20} />
    </DataState>
    {selected && <section className="data-panel"><button className="outline-button" onClick={() => setSelected(null)}>إغلاق</button>
      <DataState loading={detail.isPending || summary.isPending} error={detail.isError || summary.isError}
        retry={() => { void detail.refetch(); void summary.refetch() }}>
        <h3>{detail.data?.display_name}</h3><p>المحاولات · {summary.data?.attempts ?? 0}</p>
        {!archived && <form className="edit-form" onSubmit={e => { e.preventDefault(); if (normalizePlayerName(name)) mutation.mutate({ id: selected, action: 'save' }) }}>
          <label className="data-field">اسم اللاعب<input required maxLength={40} value={name} onChange={e => setName(e.target.value)} /></label>
          <div className="row-actions"><button className="primary-button" disabled={mutation.isPending}>حفظ الاسم</button>
            <button type="button" className="outline-button" disabled={mutation.isPending} onClick={() => {
              if (window.confirm('أرشفة هذا اللاعب؟ ستبقى هويته ومحاولاته وإنجازاته محفوظة، ولن يتمكن من بدء ألعاب جديدة.')) mutation.mutate({ id: selected, action: 'archive' })
            }}>أرشفة اللاعب</button></div>
        </form>}
        {archived && <button className="outline-button" disabled={mutation.isPending} onClick={() => {
          if (window.confirm('استعادة هذا اللاعب؟ سيبقى سجل مشاركته السابق محفوظًا.')) mutation.mutate({ id: selected, action: 'restore' })
        }}>استعادة اللاعب</button>}
        <p className="data-note">الأرشفة تحفظ السجل. الحذف الدائم غير متاح من هذه الصفحة.</p>
        <h3>سجل المحاولات</h3>
        <DataState loading={history.isPending} error={history.isError} retry={() => void history.refetch()}>
          {!history.data?.length ? <EmptyState>لا توجد محاولات.</EmptyState> :
            <ul className="activity-list">{history.data.map(a => <li key={a.id}>{gameName(a.game_id)} · {a.score}
              <time>{new Date(a.completed_at).toLocaleDateString('ar')}</time></li>)}</ul>}
          <Pagination page={historyPage} onPage={setHistoryPage} hasNext={(history.data?.length ?? 0) === 20} />
        </DataState>
      </DataState></section>}
    <section className="data-panel"><h3>الأسماء المكررة</h3>
      <DataState loading={duplicates.isPending} error={duplicates.isError} retry={() => void duplicates.refetch()}>
        {!duplicates.data?.length ? <EmptyState>لا توجد أسماء مكررة.</EmptyState> :
          <ul className="activity-list">{duplicates.data.map(row => <li key={row.normalized_name}>
            <span>{row.normalized_name} · {row.player_count}</span>
            {row.player_ids.map(id => <button key={id} className="outline-button" onClick={() => {
              void getPlayer(id).then(p => { if (p) select(p.id, p.display_name) }).catch(() => setMessage('تعذّر فتح اللاعب.'))
            }}>{id.slice(0, 8)}</button>)}</li>)}</ul>}
        <Pagination page={reviewPage} onPage={setReviewPage} hasNext={(duplicates.data?.length ?? 0) === 20} />
      </DataState>
    </section>
  </>
}
