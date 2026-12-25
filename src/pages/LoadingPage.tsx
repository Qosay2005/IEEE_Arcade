import { motion, useReducedMotion } from 'motion/react'
import { BrandMark } from '../components/ui/BrandMark'

export function LoadingPage() {
  const reducedMotion = useReducedMotion()

  return (
    <section className="flex min-h-screen items-center justify-center px-6 py-12">
      <div role="status" aria-live="polite" className="flex flex-col items-center gap-5 text-center">
        <BrandMark />
        <h1 dir="ltr" className="text-3xl font-bold tracking-wide text-primary-dark sm:text-4xl">
          ITRIPLE ARCADE
        </h1>
        <p className="text-base text-text-secondary">جارٍ تجهيز المنصة...</p>
        <div aria-hidden="true" className="h-1.5 w-48 overflow-hidden rounded-full bg-border">
          <motion.div
            className="h-full w-1/3 rounded-full bg-accent"
            animate={reducedMotion ? { x: '100%' } : { x: ['-100%', '300%'] }}
            transition={reducedMotion ? { duration: 0 } : { duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
          />
        </div>
      </div>
    </section>
  )
}
