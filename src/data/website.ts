import type { ArcadeSettings } from './types'

export const defaultSettings: ArcadeSettings = {
  title: 'ITRIPLE ARCADE',
  eventName: 'NEXTGEN ENGINEERS',
  homepageTitle: 'ITRIPLE ARCADE',
  homepageSubtitle: 'PLAY. THINK. WIN.',
  welcomeMessage: 'أهلًا بك في عالم التحديات!',
  description: 'اختبر سرعة تفكيرك وذاكرتك، واختر تحدّيك الأول لتبدأ المغامرة.',
  callToAction: 'ابدأ اللعب',
  footerText: 'جمعية علوم الحاسوب · IEEE',
  contact: '', socialUrl: '', registrationEnabled: true, maintenanceMode: false, profileVisible: true,
  soundEffects: false, boothMode: false, idleSeconds: 90, leaderboardVisible: true,
}

export function resolveSettings(value: unknown): ArcadeSettings {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return { ...defaultSettings }
  const result = { ...defaultSettings }
  const input = value as Record<string, unknown>
  for (const key of Object.keys(defaultSettings) as (keyof ArcadeSettings)[]) {
    const candidate = input[key]
    if (typeof candidate === typeof defaultSettings[key]) Object.assign(result, { [key]: candidate })
  }
  result.idleSeconds = Math.max(10, Math.min(3600, Math.floor(result.idleSeconds) || 90))
  return result
}

export function normalizePlayerName(name: string) {
  return name.trim().replace(/\s+/gu, ' ')
}

