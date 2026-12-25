import { useGames, useSettings } from '../../data/queries'
import { gameConfiguration } from '../../data/gameConfiguration'
import type { BuiltinGameId } from './types'
import { useGameInstance } from '../../games/instance'

export function useGameSetup(templateId: BuiltinGameId) {
  const id = useGameInstance(templateId)
  const games = useGames()
  const settings = useSettings()
  const record = games.data?.find(game => game.id === id)
  const full = record?.configuration.fullDescription
  return { record, description: typeof full === 'string' && full.trim() ? full : id !== templateId ? record?.description : undefined,
    customInstance: id !== templateId, config: gameConfiguration(templateId, record?.configuration), loading: games.isLoading || settings.isLoading,
    unavailable: record?.is_active === false || settings.data?.maintenanceMode === true, error: games.isError }
}
