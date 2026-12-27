import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowLeft, Gamepad2, UserRound } from 'lucide-react'
import { ArcadeFrame } from '../components/layout/ArcadeFrame'
import { EventIdentity } from '../components/ui/EventIdentity'
import { getPlayerName, setPlayerName } from '../lib/player-session'
import { supabase } from '../lib/supabase'
import { createPlayer, getPlayer } from '../data/services'
import { useSettings } from '../data/queries'
import { clearDatabasePlayer, getDatabasePlayer, setDatabasePlayer } from '../data/pending'
import { defaultSettings } from '../data/website'
import { normalizePlayerName } from '../data/website'

export function WelcomePage() {
  const settings = useSettings()
  const content = settings.data ?? defaultSettings
  const [name, setName] = useState(() => getPlayerName() ?? '')
  const [error, setError] = useState(false)
  const [busy, setBusy] = useState(false)
  const [connectionError, setConnectionError] = useState(false)
  const [duplicate, setDuplicate] = useState(false)
  const navigate = useNavigate()
  const reduceMotion = useReducedMotion()

  function enterLocally() {
    clearDatabasePlayer()
    setPlayerName(name)
    navigate('/hub')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || (!content.registrationEnabled && !getDatabasePlayer()) || content.maintenanceMode) return
    if (!name.trim()) { setError(true); return }
    setConnectionError(false)
    setDuplicate(false)
    if (getPlayerName() !== normalizePlayerName(name)) clearDatabasePlayer()
    if (supabase) {
      setBusy(true)
      try {
        const storedId = getDatabasePlayer()
        if (storedId) {
          const stored = await getPlayer(storedId)
          if (!stored || stored.archived_at) clearDatabasePlayer()
        }
        if (!getDatabasePlayer()) {
          if (!content.registrationEnabled) return
          const player = await createPlayer(name)
          setDatabasePlayer(player.id)
        }
      } catch (error) {
        if (error instanceof Error && error.message.includes('مسجّل بالفعل')) setDuplicate(true)
        else setConnectionError(true)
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
          <h1 className="hero-title" dir="auto">{content.homepageTitle}</h1>
          <p className="hero-tagline" dir="auto">{content.homepageSubtitle}</p>
          <p className="welcome-description">{content.welcomeMessage} {content.description}</p>
          {content.maintenanceMode || (!content.registrationEnabled && !getDatabasePlayer()) ? <p role="status" className="data-note">
            {content.maintenanceMode ? 'المنصة تحت الصيانة حاليًا.' : 'تسجيل اللاعبين متوقف حاليًا.'}
          </p> :
          <form onSubmit={handleSubmit} className="player-form" noValidate>
            <label htmlFor="player-name">اسم اللاعب</label>
            <div className="input-wrap">
              <UserRound size={20} aria-hidden="true" />
              <input id="player-name" name="playerName" autoComplete="nickname" maxLength={40}
                placeholder="اكتب اسمك هنا" value={name}
                aria-invalid={error} aria-describedby={error ? 'name-error' : undefined}
                onChange={event => { setName(event.target.value); setError(false); setDuplicate(false) }} />
            </div>
            {error && <p id="name-error" role="alert" className="form-error">يرجى إدخال اسم اللاعب للمتابعة.</p>}
            {duplicate && <p role="alert" className="form-error">هذا الاسم مسجّل بالفعل. يرجى اختيار اسم آخر.</p>}
            <button className="primary-button" type="submit" disabled={busy || settings.isLoading}>{busy ? 'جارٍ إنشاء الملف...' : content.callToAction} <ArrowLeft size={20} /></button>
            {connectionError && <div className="form-error" role="alert">
              <p>تعذّر إنشاء الملف في قاعدة البيانات. تحقق من الاتصال وإعداد قاعدة البيانات.</p>
              <button className="outline-button" type="button" onClick={enterLocally}>المتابعة محليًا</button>
            </div>}
          </form>}
        </div>
        <EventIdentity name={content.eventName} />
      </motion.section>
    </ArcadeFrame>
  )
}


