import { useSettings } from '../../data/queries'

const seconds = Number(import.meta.env.VITE_BOOTH_IDLE_SECONDS ?? 90)
const localSeconds = Number.isFinite(seconds) && seconds >= 10 && seconds <= 3600 ? seconds : 90

export function useBoothConfig(poll = false) {
  const settings = useSettings(poll)
  const remoteSeconds = settings.data?.idleSeconds
  return {
    enabled: import.meta.env.VITE_BOOTH_MODE === 'true' || settings.data?.boothMode === true,
    idleSeconds: typeof remoteSeconds === 'number' && remoteSeconds >= 10 && remoteSeconds <= 3600
      ? remoteSeconds : localSeconds,
  }
}

