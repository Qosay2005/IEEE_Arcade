import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowLeft } from 'lucide-react'
import type { GameInfo } from '../../config/games'

export function GameCard({ game, index }: { game: GameInfo; index: number }) {
  const Icon = game.icon
  const reduceMotion = useReducedMotion()
  return (
    <motion.div className={'game-card tone-' + game.tone}
      whileHover={reduceMotion ? undefined : { y: -5 }} transition={{ duration: 0.18 }}>
      <Link to={'/games/' + game.slug} className="game-card-link">
        <div className="card-top">
          <span className="game-icon"><Icon size={28} strokeWidth={1.8} /></span>
          <span className="card-number" dir="ltr">0{index + 1}</span>
        </div>
        <h3>{game.arabicTitle}</h3>
        <p className="game-english" dir="ltr">{game.title}</p>
        <p className="game-description">{game.description}</p>
        <span className="card-action">استعرض التحدي <ArrowLeft size={16} /></span>
      </Link>
    </motion.div>
  )
}
