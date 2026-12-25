import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { GameLayout, GameHeader, GameInstructions, GameResults, GameTimer, GameProgress, ScoreBadge } from '../features/shared/GameUI'
import { useGameSession } from '../features/shared/useGameSession'
import { useDeadline } from '../features/shared/useDeadline'
import { useGameInstance } from './instance'
import { quizQuestion, quizRules, templateOf } from './registry'
import { useGames, useSettings } from '../data/queries'
import { listContent } from '../data/services'
import { supabase } from '../lib/supabase'
import { shuffle } from '../features/shared/utils'
import { arcadeAudio } from '../audio/player'

type QuizQuestion = NonNullable<ReturnType<typeof quizQuestion>>
function QuizRound({ question, index, total, score, onAnswer }: {
  question: QuizQuestion; index: number; total: number; score: number; onAnswer: (correct: boolean) => void
}) {
  const [answered, setAnswered] = useState<number | null>(null)
  const locked = useRef(false)
  const delay = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(delay.current), [])
  const clock = useDeadline(question.seconds * 1000, answered === null, index, () => answer(-1))
  function answer(choice: number) {
    if (locked.current) return
    locked.current = true
    const selected = clock.getRemaining() <= 0 ? -1 : choice
    setAnswered(selected)
    arcadeAudio.effect(selected === question.correct ? 'correct' : 'wrong')
    delay.current = setTimeout(() => onAnswer(selected === question.correct), 650)
  }
  return <section className="game-panel"><div className="game-status">
    <GameProgress label="السؤال" value={index + 1} max={total} /><GameTimer remaining={clock.remaining} total={question.seconds * 1000} /><ScoreBadge score={score} />
  </div><h2 className="question-title">{question.prompt}</h2>
    <div className="answer-grid">{question.options.map((option, i) => <button key={i} disabled={answered !== null}
      className={'answer-button ' + (answered !== null && i === question.correct ? 'answer-correct' : answered !== null && i === answered ? 'answer-muted' : '')}
      onClick={() => answer(i)}>{option}</button>)}</div>
    {answered !== null && <p role="status" className={'game-feedback ' + (answered === question.correct ? 'feedback-good' : 'feedback-bad')}>
      {answered === -1 ? 'انتهى الوقت' : answered === question.correct ? 'إجابة صحيحة' : 'إجابة خاطئة'}</p>}
  </section>
}
export function QuizGame() {
  const id = useGameInstance('quiz')
  const games = useGames()
  const settings = useSettings()
  const game = games.data?.find(g => g.id === id)
  const rules = quizRules(game?.configuration ?? {})
  const binary = game && templateOf(game) === 'true-false'
  const catalog = useQuery({ queryKey: ['arcade-data', 'quiz', id], queryFn: () => listContent('brain_rush_questions', 0, 1000, '', '', id),
    enabled: Boolean(supabase), staleTime: 30000 })
  const session = useGameSession<{ correct: number; wrong: number; quizCompleted: boolean }>(id)
  const [questions, setQuestions] = useState<QuizQuestion[]>([])
  const [index, setIndex] = useState(0)
  const [correct, setCorrect] = useState(0)
  const [score, setScore] = useState(0)
  const [runPenalty, setRunPenalty] = useState(0)
  const answers = useRef<boolean[]>([])
  const available = (catalog.data ?? []).flatMap(row => {
    const question = quizQuestion(row, Boolean(binary), rules)
    return question ? [question] : []
  })
  async function start() {
    if (available.length < rules.rounds) return
    await session.start(() => {
      answers.current = []; setIndex(0); setCorrect(0); setScore(0)
      setRunPenalty(rules.penalty)
      setQuestions(shuffle(available).slice(0, rules.rounds))
    })
  }
  function answer(ok: boolean) {
    if (answers.current.length !== index) return
    answers.current.push(ok)
    const delta = ok ? questions[index].points : -runPenalty
    const total = score + delta
    const count = correct + Number(ok)
    setScore(total); setCorrect(count)
    if (index === questions.length - 1) session.finish(total, { correct: count, wrong: answers.current.length - count, quizCompleted: true })
    else setIndex(index + 1)
  }
  return <GameLayout><GameHeader title={game?.name_ar ?? 'التحدي'} />
    {session.phase === 'intro' && <GameInstructions description={game?.description ?? ''} rules={['اختر إجابة واحدة لكل سؤال قبل انتهاء الوقت.']}
      onStart={start} startState={session.startState} disabled={catalog.isLoading || settings.isLoading || settings.data?.maintenanceMode === true || available.length < rules.rounds}>
      {settings.data?.maintenanceMode && <p className="data-note">المنصة تحت الصيانة حاليًا.</p>}
      {rules.instructions && <p>{rules.instructions}</p>}
      {catalog.isError ? <p role="alert" className="data-note">تعذّر تحميل الأسئلة.</p> :
        !catalog.isLoading && available.length < rules.rounds && <p className="data-note">لا توجد أسئلة نشطة كافية لهذه اللعبة.</p>}
    </GameInstructions>}
    {session.phase === 'playing' && questions[index] && <QuizRound key={index} question={questions[index]} index={index} total={questions.length} score={score} onAnswer={answer} />}
    {session.phase === 'results' && session.result && <GameResults score={session.result.score} message="أحسنت إكمال التحدي!"
      rows={[{ label: 'الإجابات الصحيحة', value: session.result.stats.correct }, { label: 'الإجابات الخاطئة', value: session.result.stats.wrong }]}
      onReplay={session.replay} saveStatus={session.saveStatus} onRetrySave={session.retrySave} />}
  </GameLayout>
}
