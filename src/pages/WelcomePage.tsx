import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowLeft, Gamepad2, UserRound } from 'lucide-react'
import { ArcadeFrame } from '../components/layout/ArcadeFrame'
import { PlayerPortrait } from '../components/ui/PlayerPortrait'
import { getPlayerName, setPlayerName } from '../lib/player-session'
import { supabase } from '../lib/supabase'
import { createPlayer } from '../data/services'
import { useSettings } from '../data/queries'
import { clearDatabasePlayer, getDatabasePlayer, setDatabasePlayer } from '../data/pending'

export function WelcomePage() {
  const settings = useSettings()
  const [name, setName] = useState(() => getPlayerName() ?? '')
  const [error, setError] = useState(false)
  const [busy, setBusy] = useState(false)
  const [connectionError, setConnectionError] = useState(false)
  const navigate = useNavigate()
  const reduceMotion = useReducedMotion()

  function enterLocally() {
    clearDatabasePlayer()
    setPlayerName(name)
    navigate('/hub')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    if (!name.trim()) { setError(true); return }
    setConnectionError(false)
    if (getPlayerName() !== name.trim()) clearDatabasePlayer()
    if (supabase && !getDatabasePlayer()) {
      setBusy(true)
      try {
        const player = await createPlayer(name)
        setDatabasePlayer(player.id)
      } catch {
        setConnectionError(true)
        return
      } finally { setBusy(false) }
    }
    setPlayerName(name)
    navigate('/hub')
  }
  return (
    <ArcadeFrame>
      <motion.section className="welcome-panel"
        initial={reduceMotion ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
        <div className="welcome-copy">
          <div className="eyebrow"><Gamepad2 size={18} /> بوابة اللاعبين</div>
          <h1 className="hero-title" dir="ltr">{settings.data?.title && settings.data.title !== 'ITRIPLE ARCADE' ? settings.data.title : <>ITRIPLE <span>ARCADE</span></>}</h1>
          <p className="hero-tagline" dir="ltr">PLAY. THINK. WIN.</p>
          <p className="welcome-description">{settings.data?.welcomeMessage || 'أهلًا بك في عالم التحديات! اختبر سرعة تفكيرك وذاكرتك، واختر تحدّيك الأول لتبدأ المغامرة.'}</p>
          <form onSubmit={handleSubmit} className="player-form" noValidate>
            <label htmlFor="player-name">اسم اللاعب</label>
            <div className="input-wrap">
              <UserRound size={20} aria-hidden="true" />
              <input id="player-name" name="playerName" autoComplete="nickname" maxLength={40}
                placeholder="اكتب اسمك هنا" value={name}
                aria-invalid={error} aria-describedby={error ? 'name-error' : undefined}
                onChange={event => { setName(event.target.value); setError(false) }} />
            </div>
            {error && <p id="name-error" role="alert" className="form-error">يرجى إدخال اسم اللاعب للمتابعة.</p>}
                        <button className="primary-button" type="submit" disabled={busy}>{busy ? 'جارٍ إنشاء الملف...' : 'ابدأ اللعب'} <ArrowLeft size={20} /></button>
            {connectionError && <div className="form-error" role="alert">
              <p>تعذّر إنشاء الملف في قاعدة البيانات. تحقق من الاتصال وإعداد قاعدة البيانات.</p>
              <button className="outline-button" type="button" onClick={enterLocally}>المتابعة محليًا</button>
            </div>}
          </form>
        </div>
        <PlayerPortrait />
      </motion.section>
    </ArcadeFrame>
  )
}


