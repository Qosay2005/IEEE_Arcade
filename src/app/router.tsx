import { lazy, Suspense } from 'react'
import type { ReactNode } from 'react'
import { createBrowserRouter, Navigate } from 'react-router-dom'
import { ArabicLayout } from '../components/layout/ArabicLayout'
import { WelcomePage } from '../pages/WelcomePage'
import { HubPage } from '../pages/HubPage'






import { getPlayerName } from '../lib/player-session'
import { GameRoute } from '../games/GameRoute'

const LeaderboardPage = lazy(() => import('../pages/LeaderboardPage').then(m => ({ default: m.LeaderboardPage })))
const ProfilePage = lazy(() => import('../pages/ProfilePage').then(m => ({ default: m.ProfilePage })))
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
      { path: '/games/:gameId', element: <PlayerRoute><GameRoute /></PlayerRoute> },
      { path: '/leaderboard', element: <Suspense fallback={loading}><LeaderboardPage /></Suspense> },
      { path: '/leaderboard/:gameId', element: <Suspense fallback={loading}><LeaderboardPage /></Suspense> },
      { path: '/profile', element: <PlayerRoute><ProfilePage /></PlayerRoute> },
      ...(AdminWorkspace ? [{ path: '/admin/*', element: <Suspense fallback={<p role="status">جارٍ التحميل...</p>}><AdminWorkspace /></Suspense> }] : []),
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])

