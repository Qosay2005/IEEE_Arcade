import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { DataState, EmptyState, Pagination } from '../../components/ui/DataState'
import { dataKeys, useGames } from '../../data/queries'
import { resetLeaderboard, searchRankings } from '../../data/services'
import { games as defaults } from '../../config/games'
import { collectSelection, pageSelectionState, updateSelection } from './leaderboardSelection'

export function LeaderboardManager() {
  const games = useGames()
  const [game, setGame] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [selected, setSelected] = useState<string[]>([])
  const [selecting, setSelecting] = useState(false)
  const [message, setMessage] = useState('')
  const qc = useQueryClient()
  const q = useQuery({ queryKey: [...dataKeys.all, 'admin-ranking', game, search, page], queryFn: () => searchRankings(game || null, search, page, 20) })
  const reset = useMutation({ mutationFn: ({ scope, players }: { scope: string | null; players: string[] | null }) => resetLeaderboard(scope, players),
    onSuccess: async () => { setSelected([]); setMessage('تم تصفير الترتيب المحدد مع الاحتفاظ بالسجلات.'); await qc.invalidateQueries({ queryKey: dataKeys.all }) },
    onError: () => setMessage('تعذّر تصفير الترتيب.') })
  function confirmReset(scope: string | null, players: string[] | null) {
    const label = players ? 'نتائج ' + players.length + ' لاعب محدد' : scope ? 'نتائج هذه اللعبة' : 'جميع النتائج'
    if (window.confirm('تصفير ' + label + '؟ ستُستبعد النتائج السابقة من الترتيب وتبقى ملفات اللاعبين وسجلات اللعب محفوظة.')) {
      reset.mutate({ scope, players })
    }
  }
  const visibleIds = (q.data ?? []).map(row => row.player_id)
  const pageSelection = pageSelectionState(visibleIds, selected)
  function selectPage(checked: boolean) {
    setSelected(previous => updateSelection(previous, visibleIds, checked))
  }
  async function selectAllPages() {
    setSelecting(true)
    setMessage('')
    try {
      const ids = await collectSelection((index, size) => searchRankings(game || null, search, index, size))
      setSelected(ids)
      setMessage('تم تحديد النتائج المطابقة للبحث عبر جميع الصفحات.')
    } catch { setMessage('تعذّر تحديد النتائج عبر جميع الصفحات.') }
    finally { setSelecting(false) }
  }
  return <><h2>إدارة لوحة المتصدرين</h2>
    <label className="data-field">اللعبة<select disabled={selecting} value={game} onChange={e => { setGame(e.target.value); setPage(0); setSelected([]) }}>
      <option value="">الترتيب العام</option>{(games.data?.map(g => ({ id: g.id, name: g.name_ar })) ?? defaults.map(g => ({ id: g.slug, name: g.arabicTitle })))
        .map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</select></label>
    <label className="data-field">البحث باللاعب<input disabled={selecting} value={search} onChange={e => { setSearch(e.target.value); setPage(0); setSelected([]) }} /></label>
    <div className="row-actions">
      <button className="outline-button" disabled={selecting} onClick={() => void selectAllPages()}>{selecting ? 'جارٍ التحديد...' : 'تحديد الكل'}</button>
      <button className="outline-button" disabled={!selected.length || selecting} onClick={() => setSelected([])}>إلغاء التحديد</button>
      <span role="status">المحدد · {selected.length}</span>
    </div>
    <p className="data-note">تحديد الكل يشمل جميع الصفحات المطابقة للعبة والبحث الحاليين.</p>
    <div className="row-actions">
      <button className="outline-button" disabled={reset.isPending || selecting} onClick={() => confirmReset(null, null)}>تصفير الكل</button>
      <button className="outline-button" disabled={!game || reset.isPending || selecting} onClick={() => confirmReset(game, null)}>تصفير اللعبة</button>
      <button className="outline-button" disabled={!selected.length || reset.isPending || selecting} onClick={() => confirmReset(game || null, selected)}>تصفير المحددين</button>
      <button className="outline-button" onClick={() => void q.refetch()}>تحديث</button>
    </div>
    {message && <p role="status" className="data-note">{message}</p>}
    <DataState loading={q.isPending} error={q.isError} retry={() => void q.refetch()}>
      {!q.data?.length ? <EmptyState>لا توجد نتائج.</EmptyState> : <div className="table-scroll"><table className="data-table">
        <thead><tr><th><input type="checkbox" aria-label="تحديد أو إلغاء تحديد الصفحة الحالية" checked={pageSelection.all}
          ref={node => { if (node) node.indeterminate = pageSelection.partial }} disabled={selecting || q.isFetching}
          onChange={e => selectPage(e.target.checked)} /> تحديد</th><th>الترتيب</th><th>اللاعب</th><th>النقاط</th></tr></thead><tbody>{q.data.map(r => <tr key={r.player_id}>
          <td><input type="checkbox" aria-label={'تحديد ' + r.display_name} disabled={selecting} checked={selected.includes(r.player_id)}
            onChange={e => { const checked = e.target.checked; setSelected(previous => updateSelection(previous, [r.player_id], checked)) }} /></td>
          <td>{r.rank}</td><td>{r.display_name}</td><td>{r.score}</td></tr>)}</tbody></table></div>}
      <Pagination page={page} onPage={setPage} hasNext={(q.data?.length ?? 0) === 20} />
    </DataState></>
}
