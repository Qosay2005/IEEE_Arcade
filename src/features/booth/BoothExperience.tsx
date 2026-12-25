import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Maximize2, Minimize2, Home } from 'lucide-react'
import { clearPlayerName } from '../../lib/player-session'
import { useBoothConfig } from './config'

export function BoothExperience() {
  const boothConfig = useBoothConfig(true)
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const lastActivity = useRef(Date.now())
  const [fullscreen, setFullscreen] = useState(Boolean(document.fullscreenElement))
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!boothConfig.enabled) return
    function update() { setFullscreen(Boolean(document.fullscreenElement)) }
    document.addEventListener('fullscreenchange', update)
    return () => document.removeEventListener('fullscreenchange', update)
  }, [boothConfig.enabled])

  useEffect(() => {
    // Never run an idle redirect on a game route or on the welcome screen.
    if (!boothConfig.enabled || !(pathname === '/hub' || pathname === '/profile' || pathname.startsWith('/leaderboard'))) return
    const duration = boothConfig.idleSeconds * 1000
    lastActivity.current = Date.now()
    let timer: number
    function activity() { lastActivity.current = Date.now() }
    function checkIdle() {
      const remaining = duration - (Date.now() - lastActivity.current)
      if (remaining > 0) { timer = window.setTimeout(checkIdle, remaining); return }
      clearPlayerName()
      navigate('/', { replace: true })
    }
    timer = window.setTimeout(checkIdle, duration)
    window.addEventListener('pointerdown', activity)
    window.addEventListener('pointermove', activity, { passive: true })
    window.addEventListener('keydown', activity)
    window.addEventListener('scroll', activity, { passive: true })
    return () => {
      clearTimeout(timer)
      window.removeEventListener('pointerdown', activity)
      window.removeEventListener('pointermove', activity)
      window.removeEventListener('keydown', activity)
      window.removeEventListener('scroll', activity)
    }
  }, [pathname, navigate, boothConfig.enabled, boothConfig.idleSeconds])

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen()
      else { setMessage('ملء الشاشة غير متاح في هذا المتصفح.'); return }
      setMessage('')
    } catch {
      setMessage('تعذّر تغيير وضع ملء الشاشة في هذا المتصفح.')
    }
  }

  if (!boothConfig.enabled) return null
  return <div className="booth-toolbar">
    <div className="frame-width booth-toolbar-inner">
      <strong>وضع منصة اللعب</strong>
      {pathname.startsWith('/games/') && <Link to="/hub"><Home size={18} /> مركز اللاعبين</Link>}
      <button type="button" onClick={toggleFullscreen}>
        {fullscreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
        {fullscreen ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'}
      </button>
    </div>
    {message && <p className="frame-width booth-message" role="status">{message}</p>}
  </div>
}


