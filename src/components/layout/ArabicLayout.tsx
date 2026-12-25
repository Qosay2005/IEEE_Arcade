import { Outlet } from 'react-router-dom'
import { BoothExperience } from '../../features/booth/BoothExperience'
import { useBoothConfig } from '../../features/booth/config'

export function ArabicLayout() {
  const booth = useBoothConfig()
  return (
    <main lang="ar" dir="rtl" className={'min-h-screen bg-background text-text-primary font-arabic' + (booth.enabled ? ' booth-mode' : '')}>
      <BoothExperience />
      <Outlet />
    </main>
  )
}
