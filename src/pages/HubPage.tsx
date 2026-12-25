import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useEffect } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Gamepad2, Trophy, LogOut, UserRound } from 'lucide-react'
import { ArcadeFrame } from '../components/layout/ArcadeFrame'
import { EventIdentity } from '../components/ui/EventIdentity'
import { GameCard } from '../components/ui/GameCard'
import { games, gameCardInfo } from '../config/games'
import { clearPlayerName, getPlayerName } from '../lib/player-session'
import { useGames, useSettings } from '../data/queries'
import { isPublicGame } from '../games/registry'
import { useBoothConfig } from '../features/booth/config'
import { useParticipation } from '../data/participation'
import { forgetRememberedPlayer, rememberPlayer } from '../lib/remembered-player'

export function HubPage() {
  const name = getPlayerName()
  const navigate = useNavigate()
  const reduceMotion = useReducedMotion()
  const catalog = useGames()
  const settings = useSettings()
  const booth = useBoothConfig()
  const participation = useParticipation()
  useEffect(() => {
    if (booth.enabled) forgetRememberedPlayer()
    else if (settings.isSuccess) rememberPlayer()
  }, [booth.enabled, settings.isSuccess])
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
        <EventIdentity name="NEXTGEN ENGINEERS" />
      </motion.section>
      <section className="games-section" aria-labelledby="games-title">
        <div className="section-heading">
          <div><p className="section-kicker">اختر مسارك</p><h2 id="games-title">التحديات المتاحة</h2></div>
                    <div className="row-actions">
            {settings.data?.profileVisible !== false && <Link to="/profile" className="outline-button"><UserRound size={19} /> ملفي</Link>}
            {settings.data?.leaderboardVisible !== false && <Link to="/leaderboard" className="outline-button"><Trophy size={19} /> لوحة المتصدرين</Link>}
          </div>
        </div>
        {participation.isError && <p role="alert" className="data-note">تعذّر التحقق من التحديات المتاحة. <button type="button" onClick={() => void participation.refetch()}>إعادة المحاولة</button></p>}
        <div className="game-grid">
          {(catalog.data ? catalog.data.filter(g => isPublicGame(g) && (!booth.enabled || g.configuration.boothAvailable !== false))
            .map(gameCardInfo) : games).map((game, index) => <GameCard key={game.slug} game={game} index={index} played={participation.data?.includes(game.slug)} />)}
        </div>
      </section>
    </ArcadeFrame>
  )
}

