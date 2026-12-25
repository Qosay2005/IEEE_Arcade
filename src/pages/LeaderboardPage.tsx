import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { ArrowRight, Trophy } from 'lucide-react'
import { ArcadeFrame } from '../components/layout/ArcadeFrame'
import { DataState, EmptyState, Pagination } from '../components/ui/DataState'
import { games } from '../config/games'
import { useGames, useLeaderboard } from '../data/queries'
import { supabase } from '../lib/supabase'
import type { GameId } from '../features/shared/types'
import { getDatabasePlayer } from '../data/pending'
import { StatisticsList } from '../components/ui/StatisticsList'
import { useSettings } from '../data/queries'

export function LeaderboardPage() {
  const { gameId } = useParams()
  const [page, setPage] = useState(0)
  const catalog = useGames()
  const choices = catalog.data?.map(g => ({ slug: g.id, arabicTitle: g.name_ar })) ?? games
  const valid = !gameId || choices.some(g => g.slug === gameId)
  const game = valid && gameId ? gameId as GameId : null
  const query = useLeaderboard(game, page)
  const settings = useSettings()
  if (settings.data?.leaderboardVisible === false) return <ArcadeFrame><EmptyState>لوحة المتصدرين غير متاحة حاليًا.</EmptyState><Link to="/hub" className="outline-button">العودة إلى المركز</Link></ArcadeFrame>
  if (catalog.isLoading) return <ArcadeFrame><p role="status">جارٍ تحميل الألعاب...</p></ArcadeFrame>
  if (!valid) return <Navigate to="/leaderboard" replace />
  const player = getDatabasePlayer()
  return <ArcadeFrame>
    <div className="data-heading"><div><p className="section-kicker">ترتيب اللاعبين</p><h1><Trophy size={28} /> لوحة المتصدرين</h1></div>
      <Link to="/hub" className="outline-button"><ArrowRight size={18} /> العودة إلى المركز</Link></div>
    <p className="data-note">الترتيب مبني على نتائج يرسلها اللاعبون ولم تُوثّق بصورة مستقلة.</p>
    <nav className="data-tabs" aria-label="اختيار الترتيب">
      <Link className={!game ? 'active' : ''} to="/leaderboard" onClick={() => setPage(0)}>الترتيب العام</Link>
      {choices.map(g => <Link key={g.slug} className={game === g.slug ? 'active' : ''} to={'/leaderboard/' + g.slug} onClick={() => setPage(0)}>{g.arabicTitle}</Link>)}
    </nav>
    <section className="data-panel">
      {!supabase ? <EmptyState>اتصال قاعدة البيانات غير مُعدّ بعد.</EmptyState> :
        <DataState loading={query.isPending} error={query.isError} retry={() => void query.refetch()}>
          {!query.data?.length ? <EmptyState>لا توجد نتائج في هذه الصفحة بعد.</EmptyState> :
            <div className="table-scroll"><table className="data-table"><thead><tr><th>الترتيب</th><th>اللاعب</th><th>النقاط</th><th>الألعاب</th><th>المحاولات</th>{game && <th>تفاصيل أفضل نتيجة</th>}</tr></thead>
              <tbody>{query.data.map(row => <tr key={row.player_id} className={row.player_id === player ? 'current-row' : row.rank <= 3 ? 'top-row' : ''}>
                <td>{row.rank}</td><td>{row.display_name}{row.player_id === player && ' · أنت'}</td><td>{row.score}</td><td>{row.games_played}</td><td>{row.attempts}</td>{game && <td><details><summary>التفاصيل</summary><StatisticsList statistics={row.statistics} /></details></td>}
              </tr>)}</tbody></table></div>}
          <Pagination page={page} onPage={setPage} hasNext={(query.data?.length ?? 0) === 20} />
        </DataState>}
    </section>
  </ArcadeFrame>
}

