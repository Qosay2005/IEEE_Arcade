import { Link, Navigate, useNavigate } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import { Gamepad2, Trophy, LogOut, UserRound } from 'lucide-react'
import { ArcadeFrame } from '../components/layout/ArcadeFrame'
import { PlayerPortrait } from '../components/ui/PlayerPortrait'
import { GameCard } from '../components/ui/GameCard'
import { games } from '../config/games'
import { clearPlayerName, getPlayerName } from '../lib/player-session'
import { useGames, useSettings } from '../data/queries'
import { gameConfiguration } from '../data/gameConfiguration'
import type { GameId } from '../features/shared/types'

export function HubPage() {
  const name = getPlayerName()
  const navigate = useNavigate()
  const reduceMotion = useReducedMotion()
  const catalog = useGames()
  const settings = useSettings()
  if (!name) return <Navigate to="/" replace />
  if (settings.data?.maintenanceMode) return <ArcadeFrame><section className="data-panel">
    <h1>المنصة تحت الصيانة حاليًا</h1><Link to="/" className="outline-button">صفحة الترحيب</Link>
  </section></ArcadeFrame>

  function changePlayer() {
    clearPlayerName()
    navigate('/', { replace: true })
  }

  return (
    <ArcadeFrame>
      <motion.section className="hub-welcome"
        initial={reduceMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <div>
          <div className="eyebrow"><Gamepad2 size={18} /> مركز اللاعبين</div>
          <h1>أهلًا بك، <bdi>{name}</bdi>!</h1>
          <p>جاهز للتحدي؟ اختر لعبتك التالية من هنا.</p>
          <button type="button" className="change-player" onClick={changePlayer}><LogOut size={16} /> تغيير اللاعب</button>
        </div>
        <PlayerPortrait compact />
      </motion.section>
      <section className="games-section" aria-labelledby="games-title">
        <div className="section-heading">
          <div><p className="section-kicker">اختر مسارك</p><h2 id="games-title">التحديات المتاحة</h2></div>
                    <div className="row-actions">
            {settings.data?.profileVisible !== false && <Link to="/profile" className="outline-button"><UserRound size={19} /> ملفي</Link>}
            {settings.data?.leaderboardVisible !== false && <Link to="/leaderboard" className="outline-button"><Trophy size={19} /> لوحة المتصدرين</Link>}
          </div>
        </div>
        <div className="game-grid">
                    {games.filter(game => !catalog.data || catalog.data.some(g => g.id === game.slug && g.is_active && gameConfiguration(g.id as GameId, g.configuration).visible))
            .sort((a, b) => (catalog.data?.find(g => g.id === a.slug)?.display_order ?? 0) - (catalog.data?.find(g => g.id === b.slug)?.display_order ?? 0))
            .map((game, index) => {
              const record = catalog.data?.find(g => g.id === game.slug)
              return <GameCard key={game.slug} game={record ? { ...game, title: record.name_en, arabicTitle: record.name_ar, description: record.description } : game} index={index} />
            })}
        </div>
      </section>
    </ArcadeFrame>
  )
}

