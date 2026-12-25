import { useGames, useSettings } from '../../data/queries'
import { gameConfiguration } from '../../data/gameConfiguration'
import type { GameId } from './types'

export function useGameSetup(id: GameId) {
  const games = useGames()
  const settings = useSettings()
  const record = games.data?.find(game => game.id === id)
  return { record, config: gameConfiguration(id, record?.configuration), loading: games.isLoading || settings.isLoading,
    unavailable: record?.is_active === false || settings.data?.maintenanceMode === true, error: games.isError }
}
