import type { PlayerSummary } from './types'

export interface AchievementProgress { id: string; progress: number; target: number }
// Provisional display milestones based on client-submitted results.
export function achievementProgress(summary: PlayerSummary): AchievementProgress[] {
  const best = (id: string) => summary.per_game.find(game => game.game_id === id)?.best_score ?? 0
  const played = new Set(summary.per_game.map(game => game.game_id))
  const victories = best('brain-rush') >= 60 || best('reaction') >= 200 || best('memory') >= 150 || best('escape-room') >= 150
  // A recent victory is a provisional milestone, not a verified award.
  return [
    { id: 'first-victory', progress: victories ? 1 : 0, target: 1 },
    { id: 'brain-master', progress: Math.max(0, best('brain-rush')), target: 100 },
    { id: 'speed-demon', progress: Math.max(0, best('reaction')), target: 250 },
    { id: 'memory-champion', progress: Math.max(0, best('memory')), target: 150 },
    { id: 'escape-artist', progress: Math.max(0, best('escape-room')), target: 150 },
    { id: 'arcade-explorer', progress: played.size, target: 4 },
  ]
}

