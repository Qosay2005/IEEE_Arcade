import { lazy, Suspense, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArcadeFrame } from '../components/layout/ArcadeFrame'
import { useGames } from '../data/queries'
import { isBuiltin, lifecycleOf, templateOf } from './registry'
import { GameInstanceContext } from './instance'
import type { GameRecord } from '../data/types'
import { useBoothConfig } from '../features/booth/config'

const implementations = {
  'brain-rush': lazy(() => import('../features/brain-rush/BrainRush').then(m => ({ default: m.BrainRush }))),
  reaction: lazy(() => import('../features/reaction/ReactionGame').then(m => ({ default: m.ReactionGame }))),
  memory: lazy(() => import('../features/memory/MemoryGame').then(m => ({ default: m.MemoryGame }))),
  'escape-room': lazy(() => import('../features/escape-room/EscapeRoom').then(m => ({ default: m.EscapeRoom }))),
  quiz: lazy(() => import('./QuizGame').then(m => ({ default: m.QuizGame }))),
  'true-false': lazy(() => import('./QuizGame').then(m => ({ default: m.QuizGame }))),
}
export function GameRoute() {
  const { gameId = '' } = useParams()
  const games = useGames()
  const booth = useBoothConfig()
  if (games.isLoading) return <p role="status" className="data-state">جارٍ تحميل اللعبة...</p>
  return <GameReady key={gameId} gameId={gameId} game={games.data?.find(g => g.id === gameId)} offline={!games.data} booth={booth.enabled} />
}
function GameReady({ gameId, game, offline, booth }: { gameId: string; game?: GameRecord; offline: boolean; booth: boolean }) {
  const [initial] = useState(() => ({ game, offline, booth }))
  const template = initial.game ? templateOf(initial.game) : isBuiltin(gameId) && initial.offline ? gameId : 'custom'
  const available = initial.game ? initial.game.is_active && lifecycleOf(initial.game) === 'published' &&
    (!initial.booth || initial.game.configuration.boothAvailable !== false) : isBuiltin(gameId) && initial.offline
  if (!available || template === 'custom') return <ArcadeFrame><section className="data-panel">
    <h1>اللعبة غير متاحة حاليًا</h1><Link className="outline-button" to="/hub">العودة إلى المركز</Link>
  </section></ArcadeFrame>
  const Component = implementations[template]
  return <GameInstanceContext.Provider key={gameId} value={gameId}>
    <Suspense fallback={<p role="status" className="data-state">جارٍ تحميل اللعبة...</p>}><Component /></Suspense>
  </GameInstanceContext.Provider>
}

