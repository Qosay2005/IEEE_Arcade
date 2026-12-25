import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { DataState, EmptyState } from '../../components/ui/DataState'
import { dataKeys, useGames } from '../../data/queries'
import { updateGame } from '../../data/services'
import { gameConfigFields, gameConfiguration, validateGameConfiguration } from '../../data/gameConfiguration'
import type { GameRecord } from '../../data/types'

export function GameManager({ id }: { id?: string }) {
  const query = useGames()
  const game = query.data?.find(g => g.id === id)
  return <><h2>إدارة الألعاب</h2>
    <DataState loading={query.isLoading} error={query.isError} retry={() => void query.refetch()}>
      {!id ? <div className="achievement-grid">{query.data?.map(g => <div className="achievement-card" key={g.id}>
        <h3>{g.name_ar}</h3><p>{g.description}</p><small>{g.is_active ? 'نشطة' : 'متوقفة'}</small>
        <Link className="outline-button" to={'/admin/games/' + g.id}>إعدادات اللعبة</Link>
      </div>)}</div> : game ? <GameEditor key={game.id} game={game} /> : <EmptyState>اللعبة غير موجودة.</EmptyState>}
    </DataState></>
}
function GameEditor({ game }: { game: GameRecord }) {
  const [draft, setDraft] = useState(() => ({ ...game, configuration: gameConfiguration(game.id, game.configuration) }))
  const [message, setMessage] = useState('')
  const [preview, setPreview] = useState(false)
  const qc = useQueryClient()
  const save = useMutation({ mutationFn: (value: GameRecord) => updateGame(value), onSuccess: async () => {
    await qc.invalidateQueries({ queryKey: dataKeys.games }); setMessage('تم حفظ إعدادات اللعبة.')
  }, onError: () => setMessage('تعذّر حفظ إعدادات اللعبة.') })
  function field(key: string, value: number | boolean | string) {
    setDraft({ ...draft, configuration: { ...draft.configuration, [key]: value } }); setMessage('')
  }
  return <form className="edit-form" onSubmit={e => {
    e.preventDefault()
    if (!validateGameConfiguration(game.id, { ...draft.configuration })) { setMessage('إعدادات اللعبة غير صالحة.'); return }
    save.mutate({ ...draft, configuration: { ...game.configuration, ...draft.configuration } })
  }}>
    <div className="row-actions"><Link className="outline-button" to="/admin/games">كل الألعاب</Link>
      <Link className="outline-button" to={'/admin/' + game.id}>إدارة المحتوى</Link></div>
    <label className="data-field">الاسم العربي<input required value={draft.name_ar} onChange={e => setDraft({ ...draft, name_ar: e.target.value })} /></label>
    <label className="data-field">الاسم الإنجليزي<input required dir="ltr" value={draft.name_en} onChange={e => setDraft({ ...draft, name_en: e.target.value })} /></label>
    <label className="data-field">الوصف<textarea required value={draft.description} onChange={e => setDraft({ ...draft, description: e.target.value })} /></label>
    <label className="data-field">التعليمات الإضافية<textarea value={draft.configuration.instructions} onChange={e => field('instructions', e.target.value)} /></label>
    <label className="data-field">ترتيب العرض<input type="number" value={draft.display_order} onChange={e => setDraft({ ...draft, display_order: Number(e.target.value) })} /></label>
    <label className="editor-check"><input type="checkbox" checked={draft.is_active} onChange={e => setDraft({ ...draft, is_active: e.target.checked })} /> تفعيل اللعبة</label>
    <label className="editor-check"><input type="checkbox" checked={draft.configuration.visible} onChange={e => field('visible', e.target.checked)} /> إظهار اللعبة في المركز</label>
    <h3>الوقت والنقاط</h3>
    {gameConfigFields[game.id].map(f => <label className="data-field" key={f.key}>{f.label}
      <input type="number" required min={f.min} max={f.max} step={f.step ?? 1}
        value={Number(draft.configuration[f.key as keyof typeof draft.configuration])}
        onChange={e => field(f.key, Number(e.target.value))} /></label>)}
    <button type="button" className="outline-button" onClick={() => setPreview(!preview)}>{preview ? 'إخفاء المعاينة' : 'معاينة'}</button>
    {preview && <div className="data-panel"><h3>{draft.name_ar}</h3><p>{draft.description}</p><p>{draft.configuration.instructions}</p></div>}
    <button className="primary-button" disabled={save.isPending}>حفظ إعدادات اللعبة</button>
    {message && <p className="data-note" role="status">{message}</p>}
  </form>
}
