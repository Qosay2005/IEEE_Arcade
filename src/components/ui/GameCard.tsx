import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowLeft } from 'lucide-react'
import type { GameInfo } from '../../config/games'

export function GameCard({ game, index, played = false }: { game: GameInfo; index: number; played?: boolean }) {
  const Icon = game.icon
  const reduceMotion = useReducedMotion()
  const content = <>
    {game.cover && <img className="game-cover" src={game.cover} alt="" loading="lazy" />}
    <div className="card-top">
      <span className="game-icon"><Icon size={28} strokeWidth={1.8} /></span>
      <span className="card-number" dir="ltr">0{index + 1}</span>
    </div>
    <h3>{game.arabicTitle}</h3>
    <p className="game-english" dir="ltr">{game.title}</p>
    <p className="game-description">{game.description}</p>
    <span className="card-action">{played ? 'لقد لعبت هذه اللعبة مسبقاً' : <>استعرض التحدي <ArrowLeft size={16} /></>}</span>
  </>
  return (
    <motion.div className={'game-card tone-' + game.tone}
      whileHover={reduceMotion || played ? undefined : { y: -5 }} transition={{ duration: 0.18 }}>
      {played ? <div className="game-card-link" aria-disabled="true">{content}</div> :
        <Link to={'/games/' + game.slug} className="game-card-link">{content}</Link>}
    </motion.div>
  )
}
