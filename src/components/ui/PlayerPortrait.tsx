import { motion, useReducedMotion } from 'motion/react'
import { Sparkles } from 'lucide-react'
import photo from '../../../assets/my_photo.jpeg'

export function PlayerPortrait({ compact = false }: { compact?: boolean }) {
  const reduceMotion = useReducedMotion()
  return (
    <div className={compact ? 'portrait-stage portrait-compact' : 'portrait-stage'}>
      <div className="portrait-orbit orbit-one" aria-hidden="true" />
      <div className="portrait-orbit orbit-two" aria-hidden="true" />
      <motion.div
        className="portrait-frame"
        initial={reduceMotion ? false : { opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1, y: reduceMotion ? 0 : [0, -7, 0] }}
        transition={{ opacity: { duration: 0.45 }, scale: { duration: 0.45 }, y: { duration: 4, repeat: Infinity, ease: 'easeInOut' } }}
      >
        <img src={photo} alt="صورة شخصية اللاعب" />
      </motion.div>
      <span className="portrait-spark" aria-hidden="true"><Sparkles size={23} /></span>
    </div>
  )
}
