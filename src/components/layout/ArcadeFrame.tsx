import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { BrandMark } from '../ui/BrandMark'
import { useSettings } from '../../data/queries'
import { defaultSettings } from '../../data/website'

export function ArcadeFrame({ children }: { children: ReactNode }) {
  const settings = useSettings()
  const content = settings.data ?? defaultSettings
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
          <span className="header-tag" dir="auto">{content.homepageSubtitle}</span>
        </div>
      </header>
      <div className="frame-width page-content">{children}</div>
      <footer className="site-footer">
        <div className="frame-width footer-inner">
          <span>{content.footerText}</span>
          {content.contact && <span dir="auto">{content.contact}</span>}
          {/^https?:\/\//i.test(content.socialUrl) && <a href={content.socialUrl} target="_blank" rel="noreferrer">التواصل الاجتماعي</a>}
          <BrandMark />
        </div>
      </footer>
    </div>
  )
}

