import { queryClient } from '../lib/query-client'
import { achievementProgress } from './achievements'
import { playerSummary, saveResult, storeAwards } from './services'
import { removePending } from './pending'
import { dataKeys } from './queries'
import type { StoredResult } from './types'

export async function persistResult(result: StoredResult): Promise<boolean> {
  await saveResult(result)
  removePending(result.sessionId)
  await queryClient.invalidateQueries({ queryKey: dataKeys.all })
  try {
    const summary = await playerSummary(result.playerId)
    const earned = achievementProgress(summary).filter(a => a.progress >= a.target).map(a => a.id)
    await storeAwards(result.playerId, earned)
    await queryClient.invalidateQueries({ queryKey: [...dataKeys.all, 'summary'] })
    return true
  } catch {
    // The result was stored; achievement history can be refreshed on a later save.
    return false
  }
}
