export const audioEvents = ['click','navigation','modalOpen','modalClose','notification','gameStart','countdown','correct','wrong','victory','failure','completed','achievement','bonus','ready','signal','flip','match','mismatch','roundComplete','puzzleSolved','incorrectCode','clue','doorUnlocked'] as const
export type AudioEvent = typeof audioEvents[number]
export interface AudioAsset { id: string; name: string; path: string; kind: 'music' | 'effect'; category: string; duration_seconds: number | null; is_active: boolean }
export interface AudioProfile {
  musicEnabled: boolean; trackId: string; musicVolume: number; loop: boolean; fadeInMs: number; fadeOutMs: number
  start: 'menu' | 'playing'; results: 'continue' | 'pause'; effectsEnabled: boolean; effectsVolume: number
  effects: Partial<Record<AudioEvent, string>>
}
export const defaultAudio: AudioProfile = { musicEnabled: false, trackId: '', musicVolume: .35, loop: true,
  fadeInMs: 600, fadeOutMs: 500, start: 'menu', results: 'continue', effectsEnabled: true, effectsVolume: .5, effects: {} }
export function audioProfile(raw: unknown): AudioProfile {
  const r = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {}
  const number = (key: string, fallback: number, max: number) => typeof r[key] === 'number' && Number.isFinite(r[key]) ?
    Math.max(0, Math.min(max, r[key] as number)) : fallback
  return { musicEnabled: typeof r.musicEnabled === 'boolean' ? r.musicEnabled : false,
    trackId: typeof r.trackId === 'string' ? r.trackId : '', musicVolume: number('musicVolume', .35, 1),
    loop: typeof r.loop === 'boolean' ? r.loop : true, fadeInMs: number('fadeInMs', 600, 10000),
    fadeOutMs: number('fadeOutMs', 500, 10000), start: r.start === 'playing' ? 'playing' : 'menu',
    results: r.results === 'pause' ? 'pause' : 'continue', effectsEnabled: r.effectsEnabled !== false,
    effectsVolume: number('effectsVolume', .5, 1), effects: r.effects && typeof r.effects === 'object' ? r.effects as AudioProfile['effects'] : {} }
}
export interface AudioProfileRow { scope: string; configuration: unknown }
export interface AudioLibrary { assets: AudioAsset[]; profiles: AudioProfileRow[] }

