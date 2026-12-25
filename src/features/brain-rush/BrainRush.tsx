import { useEffect, useRef, useState } from 'react'
import { GameLayout, GameHeader, GameInstructions, GameResults, GameTimer, GameProgress, ScoreBadge } from '../shared/GameUI'
import { useGameSession } from '../shared/useGameSession'
import { useDeadline } from '../shared/useDeadline'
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
      {feedback === 'correct' ? 'إجابة صحيحة! +' + round.points : feedback === 'wrong' ? 'إجابة خاطئة · −' + round.points : feedback === 'timeout' ? 'انتهى الوقت · −' + round.points : ''}
    </p>
  </section>
}

export function BrainRush() {
  const session = useGameSession<BrainStats>('brain-rush')
  const catalog = useGameCatalog('brain_rush_questions')
  const [category, setCategory] = useState<Category | null>(null)
  const [questions, setQuestions] = useState<Question[]>([])
  const [index, setIndex] = useState(0)
  const answers = useRef<Answer[]>([])
  const [score, setScore] = useState(0)

  function start() {
    if (!category) return
    answers.current = []
    setScore(0); setIndex(0); setQuestions((catalog.data && catalogQuestions(catalog.data, category)) || makeQuestions(category)); session.start()
  }
  function record(answer: Answer) {
    if (answers.current.length !== index) return
    answers.current.push(answer)
    setScore(previous => previous + (answer === 'correct' ? 1 : -1) * questionRound(questions[index], index).points)
  }
  function next() {
    if (index < 4) { setIndex(index + 1); return }
    if (!category) return
    const correct = answers.current.filter(a => a === 'correct').length
    const wrong = answers.current.filter(a => a === 'wrong').length
    const unanswered = answers.current.filter(a => a === 'timeout').length
    const finalScore = answers.current.reduce((sum, a, i) => sum + (a === 'correct' ? 1 : -1) * questionRound(questions[i], i).points, 0)
    session.finish(finalScore, { correct, wrong, unanswered, accuracy: correct * 20, category })
  }
  const stats = session.result?.stats
  return <GameLayout><GameHeader title="تحدي سرعة الدماغ" />
    {session.phase === 'intro' && <GameInstructions description="خمسة أسئلة متدرجة تختبر سرعة تفكيرك. اختر مجال التحدي أولًا."
      rules={['لكل سؤال أربعة خيارات وإجابة واحدة لا يمكن تغييرها.', 'تزداد النقاط والصعوبة ويقل الوقت مع كل سؤال.', 'الإجابة الصحيحة تضيف النقاط، والخاطئة أو انتهاء الوقت تخصمها. الحد الأعلى ١٠٠ نقطة.']}
      onStart={start} disabled={!category || catalog.isLoading}>
      <CatalogNotice fallback={Boolean(catalog.isError || (catalog.data && category && !catalogQuestions(catalog.data, category)))} />
      <fieldset className="category-picker"><legend>اختر فئة واحدة</legend>
        {categories.map(item => <label key={item} className={category === item ? 'selected' : ''}>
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


