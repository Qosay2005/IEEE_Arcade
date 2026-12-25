import { useEffect, useState, useSyncExternalStore } from 'react'
import { useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Volume2 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { readAudioLibrary } from './services'
import { arcadeAudio, readPreferences } from './player'

export function AudioExperience() {
  const { pathname } = useLocation()
  const library = useQuery({ queryKey: ['arcade-data','audio'], queryFn: readAudioLibrary, enabled: Boolean(supabase),
    staleTime: 60000, retry: 0 })
  const [prefs, setPrefs] = useState(readPreferences)
  const status = useSyncExternalStore(arcadeAudio.subscribe, arcadeAudio.getStatus)
  useEffect(() => { if (library.data) arcadeAudio.configure(library.data) }, [library.data])
  useEffect(() => { arcadeAudio.navigate(pathname) }, [pathname])
  useEffect(() => {
    const unlock = () => arcadeAudio.unlock()
    const click = (event: MouseEvent) => {
      const target = event.target
      if (target instanceof Element && target.closest('a,button')) arcadeAudio.effect(target.closest('a') ? 'navigation' : 'click')
    }
    window.addEventListener('pointerdown', unlock)
    window.addEventListener('keydown', unlock)
    window.addEventListener('click', click)
    return () => {
      window.removeEventListener('pointerdown', unlock); window.removeEventListener('keydown', unlock)
      window.removeEventListener('click', click); arcadeAudio.dispose()
    }
  }, [])
  function update(next: typeof prefs) { setPrefs(next); arcadeAudio.setPreferences(next) }
  return <details className="audio-controls">
    <summary><Volume2 size={18} /> الصوت</summary>
    <div className="audio-controls-panel">
      <button className="outline-button" type="button" onClick={() => arcadeAudio.unlock()}>تفعيل التشغيل</button>
      {status === 'blocked' && <p role="status">منع المتصفح التشغيل. اضغط تفعيل التشغيل للمحاولة مجددًا.</p>}
      {status === 'missing' && <p role="status">تعذّر تحميل المقطع الصوتي.</p>}
      <label className="editor-check"><input type="checkbox" checked={prefs.music} onChange={e => update({ ...prefs, music: e.target.checked })} /> الموسيقى</label>
      <label>مستوى الموسيقى<input type="range" min="0" max="1" step=".05" value={prefs.musicVolume}
        onChange={e => update({ ...prefs, musicVolume: Number(e.target.value) })} /></label>
      <label className="editor-check"><input type="checkbox" checked={prefs.effects} onChange={e => update({ ...prefs, effects: e.target.checked })} /> المؤثرات</label>
      <label>مستوى المؤثرات<input type="range" min="0" max="1" step=".05" value={prefs.effectsVolume}
        onChange={e => update({ ...prefs, effectsVolume: Number(e.target.value) })} /></label>
    </div>
  </details>
}
