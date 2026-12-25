import { useEffect, useRef, useState } from 'react'
import { GameLayout, GameHeader, GameInstructions, GameResults, GameTimer, GameProgress, ScoreBadge } from '../shared/GameUI'
import { useGameSession } from '../shared/useGameSession'
import { useDeadline } from '../shared/useDeadline'
import { useGameSetup } from '../shared/useGameSetup'
import { GameSetupNotice } from '../shared/GameSetupNotice'
import { arcadeAudio } from '../../audio/player'
import { CatalogNotice, useGameCatalog } from '../../data/catalog'
import type { MemoryLevelConfig } from './data'
import { makeCards, memoryScore, memorySettings, catalogMemory } from './data'

interface MemoryStats { levelsCompleted: number; matchedPairs: number; mistakes: number; completion: number }
interface LevelOutcome { won: boolean; matched: number; mistakes: number }

function MemoryLevel({ level, levels, onEnd }: { level: number; levels: readonly MemoryLevelConfig[]; onEnd: (outcome: LevelOutcome) => void }) {
  const settings = levels[level]
  const [cards] = useState(() => makeCards(settings.pairs))
  const [preview, setPreview] = useState(true)
  const [open, setOpen] = useState<number[]>([])
  const [matched, setMatched] = useState<number[]>([])
  const [mistakes, setMistakes] = useState(0)
  const openRef = useRef<number[]>([])
  const matchedRef = useRef<number[]>([])
  const mistakesRef = useRef(0)
  const locked = useRef(false)
  const ended = useRef(false)
  const delay = useRef<number | undefined>(undefined)
  useEffect(() => () => clearTimeout(delay.current), [])

  function end(won: boolean) {
    if (ended.current) return
    ended.current = true
    if (won) arcadeAudio.effect('roundComplete')
    clearTimeout(delay.current)
    onEnd({ won, matched: matchedRef.current.length / 2, mistakes: mistakesRef.current })
  }
  const previewClock = useDeadline(settings.previewMs ?? memorySettings.previewMs, preview, level, () => setPreview(false))
  const clock = useDeadline(settings.seconds * 1000, !preview, level, () => end(false))

  function reveal(index: number) {
    if (preview || locked.current || ended.current || matchedRef.current.includes(index) || openRef.current.includes(index)) return
    if (clock.getRemaining() <= 0) { end(false); return }
    const next = [...openRef.current, index]
    arcadeAudio.effect('flip')
    openRef.current = next
    setOpen(next)
    if (next.length !== 2) return
    locked.current = true
    const [a, b] = next
    if (cards[a] === cards[b]) {
      arcadeAudio.effect('match')
      const found = [...matchedRef.current, a, b]
      matchedRef.current = found
      setMatched(found)
      openRef.current = []; setOpen([])
      locked.current = false
      if (found.length === cards.length) end(true)
    } else {
      arcadeAudio.effect('mismatch')
      mistakesRef.current++
      setMistakes(mistakesRef.current)
      delay.current = window.setTimeout(() => {
        openRef.current = []; setOpen([]); locked.current = false
        if (mistakesRef.current > settings.mistakes) end(false)
      }, memorySettings.mismatchMs)
    }
  }
  return <section className="game-panel">
    <div className="game-status"><GameProgress label="المستوى" value={level + 1} max={3} />
      <GameTimer remaining={preview ? previewClock.remaining : clock.remaining} total={preview ? (settings.previewMs ?? memorySettings.previewMs) : settings.seconds * 1000} />
      <ScoreBadge score={memoryScore(level, levels)} /></div>
    <h2 className="question-title">{preview ? 'احفظ مواقع البطاقات' : 'اعثر على الأزواج المتطابقة'}</h2>
    <div className="round-meta"><span>الأزواج · {matched.length / 2} / {settings.pairs}</span>
      <span>الأخطاء · {mistakes}</span><span>المتبقي المسموح · {Math.max(0, settings.mistakes - mistakes)}</span></div>
    <div className="memory-grid">{cards.map((value, index) => {
      const found = matched.includes(index)
      const visible = preview || found || open.includes(index)
      const mismatch = open.length === 2 && open.includes(index)
      return <button key={index} type="button" onClick={() => reveal(index)} disabled={preview || found}
        aria-label={visible ? 'البطاقة ' + (index + 1) + '، الرقم ' + value : 'بطاقة مخفية ' + (index + 1)}
        className={'memory-card' + (visible ? ' face-up' : '') + (found ? ' matched' : '') + (mismatch ? ' mismatch' : '')}>
        <span className="card-turn"><span className="card-back">✦</span><span className="card-face">{value}</span></span>
      </button>
    })}</div>
    <p role="status" className="game-feedback feedback-bad">{open.length === 2 ? 'الزوج غير متطابق.' : ''}</p>
  </section>
}

export function MemoryGame() {
  const session = useGameSession<MemoryStats>('memory')
  const catalog = useGameCatalog('memory_content')
  const setup = useGameSetup('memory')
  const [levels, setLevels] = useState<readonly MemoryLevelConfig[]>(memorySettings.levels)
  const [level, setLevel] = useState(0)
  const totals = useRef({ matched: 0, mistakes: 0 })
  async function start() {
    await session.start(() => {
      totals.current = { matched: 0, mistakes: 0 }; setLevel(0)
      const levels = (catalog.data && catalogMemory(catalog.data)) || memorySettings.levels
      setLevels(levels.map(level => ({ ...level, seconds: Math.max(1, Math.round(level.seconds * setup.config.timeScale)),
        previewMs: Math.max(250, Math.round((('previewMs' in level ? level.previewMs : undefined) ?? memorySettings.previewMs) * setup.config.previewScale)),
        points: Math.round(level.points * setup.config.pointsScale) })))
    })
  }
  function onEnd(outcome: LevelOutcome) {
    totals.current.matched += outcome.matched
    totals.current.mistakes += outcome.mistakes
    const completed = level + (outcome.won ? 1 : 0)
    if (outcome.won && completed < 3) { setLevel(completed); return }
    session.finish(memoryScore(completed, levels), { levelsCompleted: completed, matchedPairs: totals.current.matched,
      mistakes: totals.current.mistakes, completion: Math.round(completed / 3 * 100) })
  }
  const stats = session.result?.stats
  return <GameLayout tone="violet"><GameHeader title={setup.record?.name_ar || 'اختبر ذاكرتك'} />
    {session.phase === 'intro' && <GameInstructions description={setup.description || 'احفظ الأرقام ثم اقلب البطاقات للعثور على كل زوج متطابق.'}
      rules={['ستظهر البطاقات لوقت قصير قبل إخفائها.', 'اقلب بطاقتين في كل محاولة، وطابق الأرقام قبل انتهاء الوقت.', 'تزداد صعوبة المستويات مع التقدم.']}
      onStart={start} startState={session.startState} disabled={catalog.isLoading || setup.loading || setup.unavailable ||
        (setup.customInstance && (!catalog.data || !catalogMemory(catalog.data)))}>
      <GameSetupNotice unavailable={setup.unavailable} fallback={setup.error} />
      {setup.config.instructions && <p>{setup.config.instructions}</p>}
      <CatalogNotice required={setup.customInstance} fallback={Boolean(catalog.isError || (catalog.data && !catalogMemory(catalog.data)))} />
    </GameInstructions>}
    {session.phase === 'playing' && <MemoryLevel key={level} level={level} levels={levels} onEnd={onEnd} />}
    {session.phase === 'results' && session.result && stats && <GameResults saveStatus={session.saveStatus} onRetrySave={session.retrySave} score={session.result.score}
      message={stats.levelsCompleted === 3 ? 'أكملت مستويات الذاكرة كلها!' : 'انتهى التحدي، أحسنت المحاولة.'}
      rows={[{ label: 'المستويات المكتملة', value: stats.levelsCompleted }, { label: 'الأزواج المطابقة', value: stats.matchedPairs },
        { label: 'الأخطاء', value: stats.mistakes }, { label: 'نسبة الإكمال', value: stats.completion + '٪' }]}
      onReplay={session.replay} />}
  </GameLayout>
}




