import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { GameLayout, GameHeader, GameInstructions, GameResults, GameTimer, GameProgress, ScoreBadge } from '../shared/GameUI'
import { useGameSession } from '../shared/useGameSession'
import { useDeadline } from '../shared/useDeadline'
import { useGameSetup } from '../shared/useGameSetup'
import { GameSetupNotice } from '../shared/GameSetupNotice'
import { arcadeAudio } from '../../audio/player'
import { gameConfiguration } from '../../data/gameConfiguration'
import { CatalogNotice, useGameCatalog } from '../../data/catalog'
import { colorNames, shapeNames, makeChallenge, reactionScore, catalogChallenges } from './data'
import type { Challenge, Choice } from './data'

interface ReactionStats {
  highestCompletedLevel: number; successfulRounds: number; failedAttempts: number
  averageReactionMs: number; bestReactionMs: number; completionBonus: number
}
function ShapeButton({ choice, timing, ready, disabled, onClick }: {
  choice: Choice; timing: boolean; ready: boolean; disabled: boolean; onClick: () => void
}) {
  return <button className={'reaction-choice color-' + (timing && !ready ? 'waiting' : choice.color)}
    type="button" disabled={disabled} onClick={onClick}>
    {timing ? (ready ? 'الآن!' : 'انتظر الإشارة') : <>
      <span className={'shape shape-' + choice.shape}>{choice.number}</span>
      <small>{shapeNames[choice.shape]} · {colorNames[choice.color]}</small>
    </>}
  </button>
}
function ReactionRound({ challenge, index, score, onSuccess, onFail, onNext }: {
  challenge: Challenge; index: number; score: number; onSuccess: (ms: number) => void; onFail: () => void; onNext: () => void
}) {
  const [ready, setReady] = useState(!challenge.timing)
  const [feedback, setFeedback] = useState<{ success: boolean; ms: number; timeout: boolean } | null>(null)
  const locked = useRef(false)
  const started = useRef(0)
  const delay = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(delay.current), [])
  useEffect(() => {
    if (!challenge.timing) return
    const timer = window.setTimeout(() => { setReady(true); arcadeAudio.effect('signal') }, 900 + Math.random() * 1400)
    return () => clearTimeout(timer)
  }, [challenge])
  useLayoutEffect(() => { if (ready) started.current = performance.now() }, [ready])
  const clock = useDeadline(challenge.windowMs, ready && !feedback, index, () => resolve(null))

  function resolve(id: number | null) {
    if (locked.current) return
    locked.current = true
    const timeout = id === null || (ready && clock.getRemaining() <= 0)
    const success = !timeout && ready && id === challenge.target
    const ms = Math.max(0, Math.round(performance.now() - started.current))
    setFeedback({ success, ms, timeout })
    arcadeAudio.effect(success ? 'correct' : 'wrong')
    if (success) onSuccess(ms)
    else onFail()
    delay.current = window.setTimeout(onNext, 800)
  }
  return <section className="game-panel">
    <div className="game-status"><GameProgress label="المستوى" value={Math.floor(index / 3) + 1} max={10} />
      <span className="round-pill">الجولة {index % 3 + 1} / 3</span>
      <GameTimer remaining={ready ? clock.remaining : challenge.windowMs} total={challenge.windowMs} /><ScoreBadge score={score} /></div>
    <h2 className="question-title">{challenge.instruction}</h2>
    <div className="reaction-grid">{challenge.choices.map(choice =>
      <ShapeButton key={choice.id} choice={choice} timing={challenge.timing} ready={ready} disabled={!!feedback} onClick={() => resolve(choice.id)} />)}</div>
    <p role="status" className={'game-feedback ' + (feedback?.success ? 'feedback-good' : 'feedback-bad')}>
      {feedback ? feedback.success ? 'صحيح! زمن الاستجابة ' + feedback.ms + ' مللي ثانية' : feedback.timeout ? 'انتهى الوقت.' : 'اختيار خاطئ أو مبكر.' : ''}
    </p>
  </section>
}

export function ReactionGame() {
  const session = useGameSession<ReactionStats>('reaction')
  const catalog = useGameCatalog('reaction_challenges')
  const setup = useGameSetup('reaction')
  const [rules, setRules] = useState(() => gameConfiguration('reaction'))
  const [levelPoints, setLevelPoints] = useState<number[] | undefined>()
  const [challenges, setChallenges] = useState<Challenge[]>([])
  const [index, setIndex] = useState(0)
  const times = useRef<number[]>([])
  const failed = useRef(0)
  const [, refresh] = useState(0)
  async function start() {
    await session.start(() => {
      times.current = []; failed.current = 0; setIndex(0)
      const remote = catalog.data ? catalogChallenges(catalog.data) : null
      setRules(setup.config)
      setLevelPoints(remote?.levelPoints)
      const selected = remote?.challenges ?? Array.from({ length: 30 }, (_, i) => makeChallenge(Math.floor(i / 3) + 1, i % 3))
      setChallenges(selected.map(c => ({ ...c, windowMs: Math.max(250, Math.round(c.windowMs * setup.config.timeScale)) })))
    })
  }
  function finish() {
    const completed = Math.floor(times.current.length / 3)
    const average = times.current.length ? Math.round(times.current.reduce((a, b) => a + b, 0) / times.current.length) : 0
    session.finish(reactionScore(completed, times.current, levelPoints, rules), {
      highestCompletedLevel: completed, successfulRounds: times.current.length, failedAttempts: failed.current,
      averageReactionMs: average, bestReactionMs: times.current.length ? Math.min(...times.current) : 0,
      completionBonus: completed === 10 ? rules.completionBonus : 0,
    })
  }
  function next() {
    if (failed.current || index === 29) finish()
    else setIndex(index + 1)
  }
  const stats = session.result?.stats
  return <GameLayout tone="orange"><GameHeader title={setup.record?.name_ar || 'لا تكبس الغلط!'} />
    {session.phase === 'intro' && <GameInstructions description={setup.description || 'اختبر سرعة استجابتك عبر عشرة مستويات من التعليمات المتغيرة.'}
      rules={['أكمل ثلاث جولات في كل مستوى لتنتقل إلى التالي.', 'أي اختيار خاطئ أو انتهاء للوقت ينهي التحدي.', 'تُضاف نقاط المستوى عند إكماله ومكافأة عند إنهاء جميع المستويات.']}
      onStart={start} startState={session.startState} disabled={catalog.isLoading || setup.loading || setup.unavailable ||
        (setup.customInstance && (!catalog.data || !catalogChallenges(catalog.data)))}>
      <GameSetupNotice unavailable={setup.unavailable} fallback={setup.error} />
      {setup.config.instructions && <p>{setup.config.instructions}</p>}
      <CatalogNotice required={setup.customInstance} fallback={Boolean(catalog.isError || (catalog.data && !catalogChallenges(catalog.data)))} />
      <div className="example-box"><strong>مثال على التحدي</strong><p>اضغط على الزر الأخضر وتجنب الأحمر.</p>
        <div className="example-colors"><span className="color-green">أخضر</span><span className="color-red">أحمر</span></div></div>
    </GameInstructions>}
    {session.phase === 'playing' && challenges[index] && <ReactionRound key={index} challenge={challenges[index]} index={index}
      score={reactionScore(Math.floor(times.current.length / 3), times.current, levelPoints, rules)}
      onSuccess={ms => { times.current.push(ms); refresh(n => n + 1) }}
      onFail={() => { failed.current = 1 }} onNext={next} />}
    {session.phase === 'results' && session.result && stats && <GameResults saveStatus={session.saveStatus} onRetrySave={session.retrySave} score={session.result.score}
      message={stats.highestCompletedLevel === 10 ? 'أكملت جميع المستويات!' : 'انتهى التحدي، جرّب مرة أخرى.'}
      rows={[{ label: 'المستويات المكتملة', value: stats.highestCompletedLevel }, { label: 'الجولات الناجحة', value: stats.successfulRounds },
        { label: 'المحاولات الفاشلة', value: stats.failedAttempts }, { label: 'متوسط الاستجابة', value: stats.averageReactionMs + ' مللي ثانية' },
        { label: 'أفضل استجابة', value: stats.bestReactionMs + ' مللي ثانية' }, { label: 'مكافأة الإكمال', value: stats.completionBonus }]}
      onReplay={session.replay} />}
  </GameLayout>
}





