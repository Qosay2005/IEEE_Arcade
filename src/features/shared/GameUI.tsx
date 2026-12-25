import './games.css'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowRight, RotateCcw, Timer, Trophy, Play } from 'lucide-react'
import { ArcadeFrame } from '../../components/layout/ArcadeFrame'
import { getPlayerName } from '../../lib/player-session'
import { formatSeconds } from './utils'
import type { ResultRow } from './types'
import { GameSaveNotice } from './GameSaveNotice'
import type { SaveStatus } from './useGameSession'
import { useParticipation, type StartState } from '../../data/participation'
import { getDatabasePlayer } from '../../data/pending'
import { useGameInstance } from '../../games/instance'

export function GameLayout({ children, tone = 'blue' }: { children: ReactNode; tone?: string }) {
  const reduce = useReducedMotion()
  return <ArcadeFrame><motion.div className={'game-shell tone-' + tone} initial={reduce ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .25 }}>{children}</motion.div></ArcadeFrame>
}
export function GameHeader({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="game-header">
    <Link to="/hub" className="outline-button"><ArrowRight size={17} /> المركز</Link>
    <div><p className="section-kicker">تحديات اللاعبين {getPlayerName() && <>· <bdi>{getPlayerName()}</bdi></>}</p><h1>{title}</h1></div>
    <div className="game-header-extra">{children}</div>
  </div>
}
export function GameButton({ children, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className="primary-button game-button" {...props}>{children}</button>
}
export function GameTimer({ remaining, total }: { remaining: number; total: number }) {
  return <div className={'game-timer' + (remaining < 5000 ? ' timer-urgent' : '')}>
    <Timer size={19} /><span dir="ltr">{formatSeconds(remaining)}</span>
    <div className="timer-track"><i style={{ width: Math.min(100, remaining / total * 100) + '%' }} /></div>
  </div>
}
export function GameProgress({ value, max, label }: { value: number; max: number; label: string }) {
  return <div className="game-progress"><span>{label} · <bdi dir="ltr">{value} / {max}</bdi></span>
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} className="progress-track"><i style={{ width: value / max * 100 + '%' }} /></div>
  </div>
}
export function GameInstructions({ description, rules, children, onStart, disabled = false, startState = 'idle' }: {
  description: string; rules: string[]; children?: ReactNode; onStart: () => void; disabled?: boolean; startState?: StartState
}) {
  const gameId = useGameInstance('')
  const participation = useParticipation()
  const player = getDatabasePlayer()
  const played = startState === 'played' || Boolean(participation.data?.includes(gameId))
  return <section className="game-panel instructions">
    <h2>قبل أن تبدأ</h2><p>{description}</p>
    <ul>{rules.map(rule => <li key={rule}>{rule}</li>)}</ul>
    {children}
    {played && <p role="status" className="data-note">لقد لعبت هذه اللعبة مسبقاً</p>}
    {startState === 'archived' && <p role="alert" className="form-error">هذا الملف مؤرشف ولا يمكنه بدء اللعب. <Link to="/" className="outline-button">تغيير اللاعب</Link></p>}
    {!player && <p role="status" className="data-note">سجّل لاعبًا من صفحة الترحيب للبدء. <Link to="/">صفحة الترحيب</Link></p>}
    {player && participation.isError && <p role="alert" className="form-error">تعذّر التحقق من توفر التحدي. <button type="button" onClick={() => void participation.refetch()}>إعادة المحاولة</button></p>}
    {startState === 'error' && <p role="alert" className="form-error">تعذّر بدء التحدي. تحقق من الاتصال وحاول مجددًا.</p>}
    <GameButton onClick={onStart} disabled={disabled || !player || participation.isPending || participation.isError || played || startState === 'starting' || startState === 'archived'}><Play size={18} /> {startState === 'starting' ? 'جارٍ البدء...' : 'ابدأ التحدي'}</GameButton>
  </section>
}
export function GameResults({ score, rows, message, onReplay, saveStatus, onRetrySave }: { score: number; rows: ResultRow[]; message: string; onReplay: () => void; saveStatus: SaveStatus; onRetrySave: () => void }) {
  const reduce = useReducedMotion()
  return <motion.section className="game-panel results-panel" initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
    <span className="result-medal"><Trophy size={32} /></span>
    <h2>النتائج</h2><p>{getPlayerName() && <><bdi>{getPlayerName()}</bdi> · </>}{message}</p>
    <div className="final-score"><span>النتيجة النهائية</span><strong>{score}</strong></div>
    <dl className="result-grid">{rows.map(row => <div key={row.label}><dt>{row.label}</dt><dd>{row.value}</dd></div>)}</dl>
    <GameSaveNotice status={saveStatus} onRetry={onRetrySave} />
    <p className="data-note">لقد لعبت هذه اللعبة مسبقاً</p>
    <div className="game-actions"><GameButton onClick={onReplay} disabled><RotateCcw size={18} /> العب مجددًا</GameButton>
      <Link className="outline-button" to="/hub"><ArrowRight size={18} /> العودة إلى المركز</Link></div>
  </motion.section>
}
export function ScoreBadge({ score }: { score: number }) {
  return <span className="score-badge"><Trophy size={17} /> النقاط <b>{score}</b></span>
}




