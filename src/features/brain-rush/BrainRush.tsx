import { useEffect, useRef, useState } from 'react'
import { GameLayout, GameHeader, GameInstructions, GameResults, GameTimer, GameProgress, ScoreBadge } from '../shared/GameUI'
import { useGameSession } from '../shared/useGameSession'
import { useDeadline } from '../shared/useDeadline'
import { useGameSetup } from '../shared/useGameSetup'
import { GameSetupNotice } from '../shared/GameSetupNotice'
import { arcadeAudio } from '../../audio/player'
import { CatalogNotice, useGameCatalog } from '../../data/catalog'
import { categories, makeQuestions, catalogQuestions, questionRound } from './data'
import type { Category, Question } from './data'

interface BrainStats { correct: number; wrong: number; unanswered: number; accuracy: number; category: Category }
type Answer = 'correct' | 'wrong' | 'timeout'

function QuestionRound({ question, index, score, onAnswer, onNext }: {
  question: Question; index: number; score: number; onAnswer: (answer: Answer) => void; onNext: () => void
}) {
  const round = questionRound(question, index)
  const [feedback, setFeedback] = useState<Answer | null>(null)
  const locked = useRef(false)
  const delay = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(delay.current), [])
  const clock = useDeadline(round.seconds * 1000, feedback === null, index, () => resolve(null))

  function resolve(choice: string | null) {
    if (locked.current) return
    locked.current = true
    const answer: Answer = choice === null || clock.getRemaining() <= 0 ? 'timeout' : choice === question.correct ? 'correct' : 'wrong'
    setFeedback(answer)
    arcadeAudio.effect(answer === 'correct' ? 'correct' : answer === 'timeout' ? 'countdown' : 'wrong')
    onAnswer(answer)
    delay.current = window.setTimeout(onNext, 950)
  }

  return <section className="game-panel">
    <div className="game-status"><GameProgress label="السؤال" value={index + 1} max={5} />
      <GameTimer remaining={clock.remaining} total={round.seconds * 1000} /><ScoreBadge score={score} /></div>
    <div className="round-meta"><span>الصعوبة · {round.difficulty}</span><span>قيمة السؤال · {round.points}</span></div>
    <h2 className="question-title">{question.prompt}</h2>
    <div className="answer-grid">{question.options.map((option, i) =>
      <button key={option} disabled={feedback !== null} onClick={() => resolve(option)}
        className={'answer-button ' + (feedback && option === question.correct ? 'answer-correct' : feedback ? 'answer-muted' : '')}>
        <span className="answer-letter">{['أ', 'ب', 'ج', 'د'][i]}</span>{option}
      </button>
    )}</div>
    <p role="status" className={'game-feedback ' + (feedback === 'correct' ? 'feedback-good' : 'feedback-bad')}>
      {feedback === 'correct' ? 'إجابة صحيحة! +' + round.points : feedback === 'wrong' ? 'إجابة خاطئة · −' + (round.penalty ?? round.points) : feedback === 'timeout' ? 'انتهى الوقت · −' + (round.penalty ?? round.points) : ''}
    </p>
    {feedback && question.explanation && <p className="data-note">{question.explanation}</p>}
  </section>
}

export function BrainRush() {
  const session = useGameSession<BrainStats>('brain-rush')
  const catalog = useGameCatalog('brain_rush_questions')
  const setup = useGameSetup('brain-rush')
  const [category, setCategory] = useState<Category | null>(null)
  const [questions, setQuestions] = useState<Question[]>([])
  const [index, setIndex] = useState(0)
  const answers = useRef<Answer[]>([])
  const [score, setScore] = useState(0)
  const remoteCategories = [...new Set((catalog.data ?? []).map(row => String(row.data.category ?? '')).filter(Boolean))]
    .filter(item => [1, 2, 3, 4, 5].every(level => catalog.data!.some(row => row.data.category === item && Number(row.data.difficulty) === level)))
  const availableCategories = remoteCategories.length ? remoteCategories : categories

  async function start() {
    if (!category) return
    await session.start(() => {
      answers.current = []
      const selected = (catalog.data && catalogQuestions(catalog.data, category)) || makeQuestions(category)
      const config = setup.config
      setScore(0); setIndex(0); setQuestions(selected.map((question, i) => {
        const round = questionRound(question, i)
        const points = Math.round(round.points * config.pointsScale)
        return { ...question, round: { ...round, points, penalty: Math.round(points * config.penaltyScale),
          seconds: Math.max(1, Math.round(round.seconds * config.timeScale)) } }
      }))
    })
  }
  function record(answer: Answer) {
    if (answers.current.length !== index) return
    answers.current.push(answer)
    const round = questionRound(questions[index], index)
    setScore(previous => previous + (answer === 'correct' ? round.points : -(round.penalty ?? round.points)))
  }
  function next() {
    if (index < 4) { setIndex(index + 1); return }
    if (!category) return
    const correct = answers.current.filter(a => a === 'correct').length
    const wrong = answers.current.filter(a => a === 'wrong').length
    const unanswered = answers.current.filter(a => a === 'timeout').length
    const finalScore = answers.current.reduce((sum, a, i) => {
      const round = questionRound(questions[i], i)
      return sum + (a === 'correct' ? round.points : -(round.penalty ?? round.points))
    }, 0)
    session.finish(finalScore, { correct, wrong, unanswered, accuracy: correct * 20, category })
  }
  const stats = session.result?.stats
  return <GameLayout><GameHeader title={setup.record?.name_ar || 'تحدي سرعة الدماغ'} />
    {session.phase === 'intro' && <GameInstructions description={setup.description || 'خمسة أسئلة متدرجة تختبر سرعة تفكيرك. اختر مجال التحدي أولًا.'}
      rules={['لكل سؤال أربعة خيارات وإجابة واحدة لا يمكن تغييرها.', 'تزداد النقاط والصعوبة ويقل الوقت مع كل سؤال.', 'الإجابة الصحيحة تضيف النقاط، والخاطئة أو انتهاء الوقت تخصمها. الحد الأعلى ١٠٠ نقطة.']}
      onStart={start} startState={session.startState} disabled={!category || catalog.isLoading || setup.loading || setup.unavailable ||
        (setup.customInstance && (!catalog.data || !category || !catalogQuestions(catalog.data, category)))}>
      <GameSetupNotice unavailable={setup.unavailable} fallback={setup.error} />
      {setup.config.instructions && <p>{setup.config.instructions}</p>}
      <CatalogNotice required={setup.customInstance} fallback={Boolean(catalog.isError || (catalog.data && category && !catalogQuestions(catalog.data, category)))} />
      <fieldset className="category-picker"><legend>اختر فئة واحدة</legend>
        {availableCategories.map(item => <label key={item} className={category === item ? 'selected' : ''}>
          <input type="radio" name="category" value={item} checked={category === item} onChange={() => setCategory(item)} />{item}</label>)}
      </fieldset>
    </GameInstructions>}
    {session.phase === 'playing' && questions[index] && <QuestionRound key={index} question={questions[index]} index={index} score={score} onAnswer={record} onNext={next} />}
    {session.phase === 'results' && session.result && stats && <GameResults saveStatus={session.saveStatus} onRetrySave={session.retrySave} score={session.result.score}
      message={stats.correct >= 4 ? 'أداء رائع في تحدي الدماغ!' : 'أحسنت المحاولة، يمكنك تحسين نتيجتك.'}
      rows={[{ label: 'إجابات صحيحة', value: stats.correct }, { label: 'إجابات خاطئة', value: stats.wrong },
        { label: 'لم تُجب عنها', value: stats.unanswered }, { label: 'الدقة', value: stats.accuracy + '٪' }]}
      onReplay={() => { setCategory(null); session.replay() }} />}
  </GameLayout>
}




