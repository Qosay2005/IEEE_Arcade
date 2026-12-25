import { useRef, useState } from 'react'
import { Lightbulb, KeyRound } from 'lucide-react'
import { GameLayout, GameHeader, GameInstructions, GameResults, GameTimer, GameProgress, ScoreBadge } from '../shared/GameUI'
import { useGameSession } from '../shared/useGameSession'
import { useDeadline } from '../shared/useDeadline'
import { CatalogNotice, useGameCatalog } from '../../data/catalog'
import { useGameSetup } from '../shared/useGameSetup'
import { GameSetupNotice } from '../shared/GameSetupNotice'
import { arcadeAudio } from '../../audio/player'
import { RoomScene } from './RoomScene'
import type { RoomObject } from './RoomScene'
import { PuzzlePanel } from './PuzzlePanel'
import type { Panel } from './PuzzlePanel'
import type { RoomCatalog, RoomOptions } from './puzzles'
import { clueText, escapeScore, hints, solveCode, solveNumber, catalogEscape, roomOptions } from './puzzles'

interface EscapeStats { escaped: boolean; puzzlesSolved: number; timeRemainingMs: number; hintsUsed: number }

function RoomPlay({ onEnd, catalog, options }: { onEnd: (score: number, stats: EscapeStats) => void; catalog: RoomCatalog | null; options: RoomOptions }) {
  const [stage, setStage] = useState(0)
  const [panel, setPanel] = useState<Panel>(null)
  const [exposed, setExposed] = useState(false)
  const [hintCount, setHintCount] = useState(0)
  const [hintText, setHintText] = useState('')
  const stageRef = useRef(0)
  const hintsRef = useRef(0)
  const ended = useRef(false)
  const clock = useDeadline(options.seconds * 1000, true, 'room', () => finish(false))

  function finish(escaped: boolean) {
    if (ended.current) return
    ended.current = true
    const left = Math.round(clock.getRemaining())
    const success = escaped && left > 0 && stageRef.current === 5
    onEnd(escapeScore(stageRef.current, success, catalog?.points, options.escapeBonus) - hintsRef.current * options.hintPenalty, { escaped: success, puzzlesSolved: stageRef.current,
      timeRemainingMs: left, hintsUsed: hintsRef.current })
  }
  function canAct() {
    if (ended.current) return false
    if (clock.getRemaining() <= 0) { finish(false); return false }
    return true
  }
  function advance(expected: number) {
    if (!canAct() || stageRef.current !== expected) return false
    stageRef.current++
    arcadeAudio.effect(stageRef.current === 5 ? 'doorUnlocked' : stageRef.current === 1 ? 'clue' : 'puzzleSolved')
    setStage(stageRef.current)
    setPanel('clue')
    return true
  }
  function inspect(id: RoomObject) {
    if (!canAct()) return
    const current = stageRef.current
    if (id === 'picture' && current === 0) { setExposed(true); setPanel('paper'); return }
    if (id === 'paper' && current === 0 && exposed) { setPanel('paper'); return }
    if (id === 'door' && current === 5) { finish(true); return }
    setPanel(id)
  }
  function useHint() {
    if (!canAct() || hintsRef.current >= options.hints) return
    hintsRef.current++
    setHintCount(hintsRef.current)
    setHintText(catalog?.hints[stageRef.current] || hints[stageRef.current])
    setPanel('hint')
  }
  function answerNumber(value: string) {
    const normalized = value.trim().replace(/[٠-٩]/g, digit => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
    const expected = catalog?.answers[stageRef.current]
    if ((panel !== 'clock' && panel !== 'drawer') || !(expected ? normalized === expected : solveNumber(stageRef.current, value))) { arcadeAudio.effect('wrong'); return false }
    return advance(stageRef.current)
  }
  function answerCode(value: string) {
    if (panel !== 'box' || stageRef.current !== 3 || !(catalog?.answers[3] ? value === catalog.answers[3] : solveCode(value))) { arcadeAudio.effect('incorrectCode'); return false }
    return advance(3)
  }
  function collect() {
    if (panel === 'paper' && exposed && stageRef.current === 0) advance(0)
    else if (panel === 'shelf' && stageRef.current === 4) advance(4)
  }
  return <section className="game-panel">
    <div className="game-status"><GameProgress label="الألغاز المحلولة" value={stage} max={5} />
      <GameTimer remaining={clock.remaining} total={options.seconds * 1000} /><ScoreBadge score={escapeScore(stage, false, catalog?.points, options.escapeBonus) - hintCount * options.hintPenalty} /></div>
    <div className="room-toolbar"><h2>الغرفة الغامضة</h2>
      <button type="button" className="outline-button" disabled={hintCount >= options.hints} onClick={useHint}>
        <Lightbulb size={18} /> تلميح · {options.hints - hintCount}</button></div>
    <div className="room-workspace"><RoomScene exposed={exposed} active={panel && panel !== 'clue' && panel !== 'hint' ? panel : null} onObject={inspect} />
      <PuzzlePanel key={panel + ':' + stage} panel={panel} stage={stage} hint={hintText} description={catalog?.descriptions[stage]} clue={catalog?.clues[stage - 1]} onClose={() => setPanel(null)}
        pattern={catalog?.patterns[stage]} onCollect={collect} onNumber={answerNumber} onCode={answerCode} onOpenDrawer={() => setPanel('drawer')} /></div>
    <div className="inventory"><strong><KeyRound size={18} /> الأدلة والمقتنيات</strong>
      {stage === 0 ? <span>لا توجد أدلة بعد.</span> : <ul>{(catalog?.clues ?? clueText).slice(0, stage).map(clue => <li key={clue}>{clue}</li>)}</ul>}</div>
    {stage === 5 && <p role="status" className="feedback-good">المفتاح معك! اضغط الباب للخروج.</p>}
  </section>
}

export function EscapeRoom() {
  const session = useGameSession<EscapeStats>('escape-room')
  const catalog = useGameCatalog('escape_room_content')
  const setup = useGameSetup('escape-room')
  const [options, setOptions] = useState<RoomOptions>(() => roomOptions())
  const [roomCatalog, setRoomCatalog] = useState<RoomCatalog | null>(null)
  const remoteCatalog = catalog.data ? catalogEscape(catalog.data) : null
  const stats = session.result?.stats
  return <GameLayout tone="teal"><GameHeader title={setup.record?.name_ar || 'اهرب من الغرفة'} />
    {session.phase === 'intro' && <GameInstructions
      description={setup.description || 'أنت محبوس داخل غرفة غامضة! قدامك دقيقتين تكتشف الأسرار وتحل الألغاز وتلاقي المفتاح. هل بتقدر تهرب قبل ما يخلص الوقت؟'}
      rules={['تفحّص الأشياء واجمع الأدلة بالترتيب لحل خمسة ألغاز مترابطة.', 'استخدم التلميحات المتاحة عند الحاجة.', 'تجمع نقاطًا عند حل الألغاز والخروج من الغرفة.']}
      startState={session.startState}
      onStart={() => { void session.start(() => { setRoomCatalog(remoteCatalog); setOptions(roomOptions(setup.record?.configuration)) }) }}
      disabled={catalog.isLoading || setup.loading || setup.unavailable || (setup.customInstance && !remoteCatalog)}>
      <GameSetupNotice unavailable={setup.unavailable} fallback={setup.error} />
      {setup.config.instructions && <p>{setup.config.instructions}</p>}
      <CatalogNotice required={setup.customInstance} fallback={Boolean(catalog.isError || (catalog.data && !remoteCatalog))} />
    </GameInstructions>}
    {session.phase === 'playing' && <RoomPlay onEnd={session.finish} catalog={roomCatalog} options={options} />}
    {session.phase === 'results' && session.result && stats && <GameResults saveStatus={session.saveStatus} onRetrySave={session.retrySave} score={session.result.score}
      message={stats.escaped ? 'نجحت في الهروب من الغرفة!' : 'انتهى الوقت قبل الهروب.'}
      rows={[{ label: 'الألغاز المحلولة', value: stats.puzzlesSolved + ' / 5' },
        { label: 'الوقت المتبقي', value: Math.ceil(stats.timeRemainingMs / 1000) + ' ثانية' },
        { label: 'التلميحات المستخدمة', value: stats.hintsUsed }]}
      onReplay={session.replay} />}
  </GameLayout>
}






