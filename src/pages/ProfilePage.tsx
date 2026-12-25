import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Award, BrainCircuit, Compass, KeyRound, Layers3, Trophy, Zap, ArrowRight } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { ArcadeFrame } from '../components/layout/ArcadeFrame'
import { DataState, EmptyState } from '../components/ui/DataState'
import { StatisticsList } from '../components/ui/StatisticsList'
import { getDatabasePlayer, pendingResults } from '../data/pending'
import { useAchievements, usePlayerSummary, useSettings } from '../data/queries'
import { achievementProgress } from '../data/achievements'
import { getPlayer, gameName } from '../data/services'
import { persistResult } from '../data/persist'
import { supabase } from '../lib/supabase'
import { getPlayerName } from '../lib/player-session'

const icons = { trophy: Trophy, brain: BrainCircuit, zap: Zap, memory: Layers3, key: KeyRound, compass: Compass }
export function ProfilePage() {
  const settings = useSettings()
  const id = getDatabasePlayer()
  const player = useQuery({ queryKey: ['arcade-data', 'player', id], queryFn: () => getPlayer(id!), enabled: Boolean(id && supabase) })
  const summary = usePlayerSummary(id)
  const achievements = useAchievements()
  const [retryMessage, setRetryMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [pending, setPending] = useState(() => pendingResults().filter(r => r.playerId === id))
  async function retryPending() {
    if (busy) return
    setBusy(true)
    try {
      for (const result of pending) await persistResult(result)
      setRetryMessage('تم حفظ النتائج المعلّقة.')
    } catch { setRetryMessage('تعذّر حفظ بعض النتائج. يمكنك إعادة المحاولة.') }
    finally { setPending(pendingResults().filter(r => r.playerId === id)); setBusy(false) }
  }
  const data = summary.data
  const favorite = data?.per_game.reduce<(typeof data.per_game)[number] | null>((best, g) => !best || g.attempts > best.attempts ? g : best, null)
  const progress = data ? achievementProgress(data) : []
  if (settings.data?.profileVisible === false) return <ArcadeFrame><section className="data-panel">
    <EmptyState>الملف الشخصي غير متاح حاليًا.</EmptyState><Link to="/hub" className="outline-button">العودة إلى المركز</Link>
  </section></ArcadeFrame>
  return <ArcadeFrame>
    <div className="data-heading"><div><p className="section-kicker">ملف اللاعب</p><h1>{player.data?.display_name ?? getPlayerName() ?? 'الملف الشخصي'}</h1></div>
      <Link to="/hub" className="outline-button"><ArrowRight size={18} /> العودة إلى المركز</Link></div>
    {!supabase || !id ? <section className="data-panel"><EmptyState>لا يوجد ملف قاعدة بيانات مرتبط بهذه الجلسة المحلية.</EmptyState>
      <Link className="outline-button" to="/">العودة إلى الترحيب</Link></section> :
      <DataState loading={player.isPending || summary.isPending} error={player.isError || summary.isError} retry={() => { void player.refetch(); void summary.refetch() }}>
        {data && <>
          <p className="data-note">النتائج والإنجازات مبنية على بيانات غير موثّقة.</p>
          <div className="stat-grid">
            <div><span>إجمالي المحاولات</span><strong>{data.attempts}</strong></div>
            <div><span>الألعاب المختلفة</span><strong>{data.games_played}</strong></div>
            <div><span>مجموع أفضل النتائج</span><strong>{data.global_score}</strong></div>
            <div><span>اللعبة المفضلة</span><strong>{favorite ? gameName(favorite.game_id) : '—'}</strong></div>
          </div>
          <section className="data-panel"><h2>إحصاءات الألعاب</h2>
            {!data.per_game.length ? <EmptyState>لم تُسجّل محاولات بعد.</EmptyState> :
              <div className="table-scroll"><table className="data-table"><thead><tr><th>اللعبة</th><th>أفضل نتيجة</th><th>المحاولات</th></tr></thead>
                <tbody>{data.per_game.map(g => <tr key={g.game_id}><td>{gameName(g.game_id)}</td><td>{g.best_score}</td><td>{g.attempts}</td></tr>)}</tbody></table></div>}
          </section>
          <section className="data-panel"><h2>الإنجازات</h2>
            <DataState loading={achievements.isPending} error={achievements.isError} retry={() => void achievements.refetch()}>
              <div className="achievement-grid">{achievements.data?.map(a => {
                const Icon = icons[a.icon as keyof typeof icons] ?? Award
                const p = progress.find(item => item.id === a.id)
                const award = data.achievements.find(item => item.achievement_id === a.id)
                return <div className="achievement-card" key={a.id}><Icon size={26} /><h3>{a.name_ar}</h3><p>{a.description_ar}</p>
                  <small>{award ? 'فُتح في ' + new Date(award.unlocked_at).toLocaleDateString('ar') : 'مقفل'}</small>
                  {p && <progress max={p.target} value={Math.min(p.target, p.progress)} aria-label={a.name_ar} />}</div>
              })}</div>
            </DataState>
          </section>
          <section className="data-panel"><h2>النشاط الأخير</h2>
            {!data.recent.length ? <EmptyState>لا يوجد نشاط مسجّل.</EmptyState> :
              <ul className="activity-list">{data.recent.map(a => <li key={a.id}><span>{gameName(a.game_id)}</span><b>{a.score}</b>
                <time>{new Date(a.completed_at).toLocaleDateString('ar')}</time><details><summary>التفاصيل</summary><StatisticsList statistics={a.statistics} /></details></li>)}</ul>}
          </section>
        </>}
      </DataState>}
    {pending.length > 0 && <section className="data-panel"><h2>نتائج معلّقة</h2><p>{pending.length} نتيجة بانتظار الحفظ.</p>
      <button className="outline-button" disabled={busy} onClick={() => void retryPending()}>إعادة الحفظ</button><p role="status">{retryMessage}</p></section>}
  </ArcadeFrame>
}

