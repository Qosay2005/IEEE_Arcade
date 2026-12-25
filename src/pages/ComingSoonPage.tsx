import { Link, Navigate, useParams } from 'react-router-dom'
import { ArrowRight, Clock3 } from 'lucide-react'
import { ArcadeFrame } from '../components/layout/ArcadeFrame'
import { games } from '../config/games'
import { getPlayerName } from '../lib/player-session'

export function ComingSoonPage({ leaderboard = false }: { leaderboard?: boolean }) {
  const { slug } = useParams()
  const game = games.find(item => item.slug === slug)
  if (!getPlayerName()) return <Navigate to="/" replace />
  if (!leaderboard && !game) return <Navigate to="/hub" replace />
  return (
    <ArcadeFrame>
      <section className="placeholder-panel">
        <span className="placeholder-icon"><Clock3 size={28} /></span>
        <h1>{leaderboard ? 'لوحة المتصدرين' : game?.arabicTitle}</h1>
        <p>هذا القسم قيد التجهيز. ترقّب المزيد قريبًا.</p>
        <Link className="outline-button" to="/hub"><ArrowRight size={18} /> العودة إلى التحديات</Link>
      </section>
    </ArcadeFrame>
  )
}
