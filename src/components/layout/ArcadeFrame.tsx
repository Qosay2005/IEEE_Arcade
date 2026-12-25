import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { BrandMark } from '../ui/BrandMark'
import { useSettings } from '../../data/queries'

export function ArcadeFrame({ children }: { children: ReactNode }) {
  const settings = useSettings()
  return (
    <div className="arcade-frame">
      <header className="site-header">
        <div className="frame-width header-inner">
          <Link to="/" className="header-brand" aria-label="العودة إلى صفحة الترحيب">
            <BrandMark />
            <span>
              <strong dir="auto">{settings.data?.title || 'ITRIPLE ARCADE'}</strong>
              <small>جمعية علوم الحاسوب · IEEE</small>
            </span>
          </Link>
          <span className="header-tag" dir="ltr">PLAY. THINK. WIN.</span>
        </div>
      </header>
      <div className="frame-width page-content">{children}</div>
      <footer className="site-footer">
        <div className="frame-width footer-inner">
          <span>جمعية علوم الحاسوب · IEEE</span>
          <BrandMark />
        </div>
      </footer>
    </div>
  )
}

