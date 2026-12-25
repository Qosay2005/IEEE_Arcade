import { Howl } from 'howler'
import { audioUrl } from './services'
import { audioProfile, defaultAudio } from './types'
import type { AudioAsset, AudioEvent, AudioLibrary, AudioProfile } from './types'

export interface ListeningPreferences { music: boolean; effects: boolean; musicVolume: number; effectsVolume: number }
const initial: ListeningPreferences = { music: true, effects: true, musicVolume: 1, effectsVolume: 1 }
export function readPreferences(): ListeningPreferences {
  try { return { ...initial, ...JSON.parse(localStorage.getItem('itriple-audio') ?? '{}') } } catch { return initial }
}
export function savePreferences(p: ListeningPreferences) { localStorage.setItem('itriple-audio', JSON.stringify(p)) }

class ArcadeAudio {
  private listeners = new Set<() => void>()
  private status: 'idle' | 'playing' | 'blocked' | 'missing' = 'idle'
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener) } }
  getStatus = () => this.status
  private report(status: typeof this.status) {
    this.status = status
    for (const listener of this.listeners) listener()
  }
  private library: AudioLibrary = { assets: [], profiles: [] }
  private preferences = readPreferences()
  private scope = 'home'
  private phase: 'menu' | 'playing' | 'results' = 'menu'
  private unlocked = false
  private music: Howl | null = null
  private track = ''
  private switching: ReturnType<typeof setTimeout> | undefined
  private fadeOutMs = 500
  private effects = new Set<Howl>()
  private previews: Howl | null = null
  private profile(scope: string): AudioProfile {
    return audioProfile(this.library.profiles.find(p => p.scope === scope)?.configuration ?? defaultAudio)
  }
  private asset(id: string): AudioAsset | undefined { return this.library.assets.find(a => a.id === id && a.is_active) }
  private get current() { return this.profile(this.scope) }
  configure(library: AudioLibrary) { this.library = library; this.sync() }
  navigate(path: string) {
    const match = /^\/games\/([^/]+)/.exec(path)
    const next = match ? 'game:' + decodeURIComponent(match[1]) : path === '/' ? 'home' : 'hub'
    if (next !== this.scope) { this.scope = next; this.phase = 'menu'; this.stopEffects() }
    this.sync()
  }
  setPhase(phase: 'menu' | 'playing' | 'results') { this.phase = phase; this.sync() }
  unlock() { this.unlocked = true; this.sync() }
  setPreferences(p: ListeningPreferences) { this.preferences = p; savePreferences(p); this.sync() }
  private sync() {
    if (this.previews) return
    const p = this.current
    const asset = this.asset(p.trackId)
    const enabled = this.unlocked && this.preferences.music && p.musicEnabled && asset?.kind === 'music' &&
      !(p.start === 'playing' && this.phase === 'menu') && !(p.results === 'pause' && this.phase === 'results')
    const target = enabled && asset ? asset.id : ''
    const global = this.library.profiles.find(row => row.scope === 'global')
    const volume = p.musicVolume * this.preferences.musicVolume * (global ? audioProfile(global.configuration).musicVolume : 1)
    clearTimeout(this.switching)
    if (target === this.track && this.music) {
      this.music.loop(p.loop); this.fadeOutMs = p.fadeOutMs
      this.music.fade(this.music.volume(), volume, 100); return
    }
    const old = this.music
    const launch = () => {
      if (old) { old.stop(); old.unload() }
      this.music = null; this.track = ''
      if (!target || !asset) { this.report('idle'); return }
      const howl = new Howl({ src: [audioUrl(asset.path)], html5: true, loop: p.loop, volume: 0,
        onplay: () => { this.report('playing'); howl.fade(0, volume, p.fadeInMs) },
        onloaderror: () => { if (this.music === howl) { this.track = ''; this.music = null; this.report('missing') }; howl.unload() },
        onplayerror: () => { if (this.music === howl) { this.track = ''; this.music = null; this.report('blocked') }; howl.unload() } })
      this.music = howl; this.track = target; this.fadeOutMs = p.fadeOutMs; howl.play()
    }
    if (old && this.fadeOutMs > 0) {
      old.fade(old.volume(), 0, this.fadeOutMs)
      this.switching = setTimeout(launch, this.fadeOutMs)
    } else launch()
  }
  effect(event: AudioEvent) {
    if (!this.unlocked || !this.preferences.effects) return
    const global = this.profile('global'), p = this.current
    if (!global.effectsEnabled || !p.effectsEnabled) return
    const asset = this.asset(p.effects[event] || global.effects[event] || '')
    if (!asset || asset.kind !== 'effect') return
    const howl = new Howl({ src: [audioUrl(asset.path)], volume: global.effectsVolume * p.effectsVolume * this.preferences.effectsVolume,
      onend: () => { this.effects.delete(howl); howl.unload() },
      onloaderror: () => { this.effects.delete(howl); howl.unload() },
      onplayerror: () => { this.effects.delete(howl); howl.unload() } })
    this.effects.add(howl); howl.play()
  }
  preview(asset: AudioAsset) {
    this.stopPreview()
    clearTimeout(this.switching)
    this.music?.stop(); this.music?.unload(); this.music = null; this.track = ''
    this.previews = new Howl({ src: [audioUrl(asset.path)], volume: .5, onend: () => this.stopPreview(),
      onloaderror: () => { this.stopPreview(); this.report('missing') },
      onplayerror: () => { this.stopPreview(); this.report('blocked') } })
    this.previews.play()
  }
  stopPreview() {
    const hadPreview = Boolean(this.previews)
    this.previews?.stop(); this.previews?.unload(); this.previews = null
    if (hadPreview) this.sync()
  }
  private stopEffects() { for (const e of this.effects) e.unload(); this.effects.clear() }
  dispose() {
    clearTimeout(this.switching); this.music?.stop(); this.music?.unload(); this.music = null; this.track = ''
    this.stopEffects(); this.previews?.stop(); this.previews?.unload(); this.previews = null
  }
}
export const arcadeAudio = new ArcadeAudio()

