import { lazy, Suspense } from 'react'
import type { ReactNode } from 'react'
import { createBrowserRouter, Navigate } from 'react-router-dom'
import { ArabicLayout } from '../components/layout/ArabicLayout'
import { WelcomePage } from '../pages/WelcomePage'
import { HubPage } from '../pages/HubPage'






import { getPlayerName } from '../lib/player-session'

const LeaderboardPage = lazy(() => import('../pages/LeaderboardPage').then(m => ({ default: m.LeaderboardPage })))
const ProfilePage = lazy(() => import('../pages/ProfilePage').then(m => ({ default: m.ProfilePage })))
const BrainRush = lazy(() => import('../features/brain-rush/BrainRush').then(m => ({ default: m.BrainRush })))
const ReactionGame = lazy(() => import('../features/reaction/ReactionGame').then(m => ({ default: m.ReactionGame })))
const MemoryGame = lazy(() => import('../features/memory/MemoryGame').then(m => ({ default: m.MemoryGame })))
const EscapeRoom = lazy(() => import('../features/escape-room/EscapeRoom').then(m => ({ default: m.EscapeRoom })))
const loading = <p className="data-state" role="status">جارٍ التحميل...</p>

// Development workspace only. This is not access control.
const AdminWorkspace = import.meta.env.DEV
  ? lazy(() => import('../features/admin/AdminWorkspace').then(module => ({ default: module.AdminWorkspace })))
  : null

function PlayerRoute({ children }: { children: ReactNode }) {
  return getPlayerName() ? <Suspense fallback={loading}>{children}</Suspense> : <Navigate to="/" replace />
}

export const router = createBrowserRouter([
  {
    element: <ArabicLayout />,
    children: [
      { path: '/', element: <WelcomePage /> },
      { path: '/hub', element: <HubPage /> },
      { path: '/games/brain-rush', element: <PlayerRoute><BrainRush /></PlayerRoute> },
      { path: '/games/reaction', element: <PlayerRoute><ReactionGame /></PlayerRoute> },
      { path: '/games/memory', element: <PlayerRoute><MemoryGame /></PlayerRoute> },
      { path: '/games/escape-room', element: <PlayerRoute><EscapeRoom /></PlayerRoute> },
      { path: '/leaderboard', element: <Suspense fallback={loading}><LeaderboardPage /></Suspense> },
      { path: '/leaderboard/:gameId', element: <Suspense fallback={loading}><LeaderboardPage /></Suspense> },
      { path: '/profile', element: <PlayerRoute><ProfilePage /></PlayerRoute> },
      ...(AdminWorkspace ? [{ path: '/admin/*', element: <Suspense fallback={<p role="status">جارٍ التحميل...</p>}><AdminWorkspace /></Suspense> }] : []),
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])

