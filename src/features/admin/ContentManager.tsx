import { Link } from 'react-router-dom'
import { DataState, EmptyState } from '../../components/ui/DataState'
import { useGames } from '../../data/queries'
import { isBuiltin, templateOf } from '../../games/registry'

export function ContentManager({ timers = false }: { timers?: boolean }) {
  const games = useGames()
  return <><h2>{timers ? 'الوقت والنقاط' : 'الأسئلة والتحديات'}</h2>
    <DataState loading={games.isLoading} error={games.isError} retry={() => void games.refetch()}>
      {!games.data?.length ? <EmptyState>لا توجد ألعاب.</EmptyState> : <ul className="activity-list">
        {games.data.filter(g => templateOf(g) !== 'custom').map(g => <li key={g.id}>
          <strong>{g.name_ar}</strong><Link className="outline-button" to={timers ? '/admin/games/' + g.id + '?tab=rules' :
            isBuiltin(g.id) ? '/admin/' + g.id : '/admin/games/' + g.id + '/content'}>{timers ? 'تعديل الوقت والنقاط' : 'إدارة المحتوى'}</Link>
        </li>)}</ul>}
    </DataState></>
}
