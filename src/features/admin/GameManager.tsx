import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { DataState, EmptyState } from '../../components/ui/DataState'
import { dataKeys, useGames } from '../../data/queries'
import { createGame, listContent, updateGame } from '../../data/services'
import { gameConfigFields, gameConfiguration, validateGameConfiguration } from '../../data/gameConfiguration'
import type { GameRecord } from '../../data/types'
import { gameIcons } from '../../config/games'
import { isBuiltin, lifecycleOf, quizQuestion, quizRules, templateContentTable, templateNames, templateOf, validSlug } from '../../games/registry'
import type { TemplateId, Lifecycle } from '../../games/registry'
import { catalogQuestions } from '../brain-rush/data'
import { catalogChallenges } from '../reaction/data'
import { catalogMemory } from '../memory/data'
import { catalogEscape } from '../escape-room/puzzles'

export function GameManager({ id }: { id?: string }) {
  const query = useGames()
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('')
  const game = query.data?.find(g => g.id === id)
  if (id === 'new') return <NewGame />
  return <><div className="data-heading"><h2>إدارة الألعاب</h2>{!id && <Link className="primary-button" to="/admin/games/new">إضافة لعبة</Link>}</div>
    <DataState loading={query.isLoading} error={query.isError} retry={() => void query.refetch()}>
      {!id ? <>
        <label className="data-field">البحث<input value={search} onChange={e => setSearch(e.target.value)} /></label>
        <label className="data-field">الحالة<select value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="">الكل</option><option value="draft">مسودة</option><option value="published">منشورة</option><option value="archived">مؤرشفة</option>
        </select></label>
        <div className="achievement-grid">{query.data?.filter(g => (!filter || lifecycleOf(g) === filter) &&
          (g.name_ar + ' ' + g.name_en + ' ' + g.id).toLowerCase().includes(search.toLowerCase())).map(g => <div className="achievement-card" key={g.id}>
          <h3>{g.name_ar}</h3><p>{g.description}</p><small>{statusLabel(lifecycleOf(g))} · {g.is_active ? 'مفعلة' : 'معطلة'}</small>
          <Link className="outline-button" to={'/admin/games/' + g.id}>إعدادات اللعبة</Link>
        </div>)}</div>
      </> : game ? <GameEditor key={game.id} game={game} /> : <EmptyState>اللعبة غير موجودة.</EmptyState>}
    </DataState></>
}
function statusLabel(status: Lifecycle) { return ({ draft: 'مسودة', published: 'منشورة', archived: 'مؤرشفة' })[status] }
function NewGame() {
  const [slug, setSlug] = useState('')
  const [name, setName] = useState('')
  const [english, setEnglish] = useState('')
  const [description, setDescription] = useState('')
  const [template, setTemplate] = useState<TemplateId>('quiz')
  const [preview, setPreview] = useState(false)
  const [message, setMessage] = useState('')
  const qc = useQueryClient()
  const navigate = useNavigate()
  const save = useMutation({ mutationFn: createGame, onSuccess: async () => {
    await qc.invalidateQueries({ queryKey: dataKeys.games }); navigate('/admin/games/' + slug)
  }, onError: e => setMessage(e instanceof Error ? e.message : 'تعذّر إنشاء اللعبة.') })
  return <><h2>إضافة لعبة</h2><form className="edit-form" onSubmit={e => {
    e.preventDefault()
    if (!validSlug(slug)) { setMessage('استخدم حروفًا إنجليزية صغيرة وأرقامًا وشرطات في المعرّف.'); return }
    save.mutate({ id: slug, name_ar: name.trim(), name_en: english.trim(), description, is_active: false, display_order: 0,
      configuration: { ...(isBuiltin(template) ? gameConfiguration(template) : quizRules({})),
        templateId: template, lifecycle: 'draft', visible: true } })
  }}>
    <label className="data-field">المعرّف<input dir="ltr" required maxLength={64} value={slug} onChange={e => setSlug(e.target.value)} /></label>
    <label className="data-field">الاسم العربي<input required value={name} onChange={e => setName(e.target.value)} /></label>
    <label className="data-field">الاسم الإنجليزي<input required dir="ltr" value={english} onChange={e => setEnglish(e.target.value)} /></label>
    <label className="data-field">الوصف<input required value={description} onChange={e => setDescription(e.target.value)} /></label>
    <label className="data-field">القالب<select value={template} onChange={e => setTemplate(e.target.value as TemplateId)}>
      <option value="quiz">{templateNames.quiz}</option><option value="true-false">{templateNames['true-false']}</option>
      {(['brain-rush','reaction','memory','escape-room'] as const).map(t => <option key={t} value={t}>{templateNames[t]}</option>)}
      <option value="custom">{templateNames.custom}</option></select></label>
    {template === 'custom' && <p className="data-note">يتطلب هذا النوع تنفيذًا برمجيًا قبل النشر.</p>}
    <button type="button" className="outline-button" onClick={() => setPreview(!preview)}>معاينة البطاقة</button>
    {preview && <div className="data-panel"><h3>{name}</h3><p>{english}</p><p>{description}</p></div>}
    <button className="primary-button" disabled={save.isPending}>إنشاء مسودة</button>
    {message && <p role="status" className="data-note">{message}</p>}
  </form></>
}
function GameEditor({ game }: { game: GameRecord }) {
  const [params] = useSearchParams()
  const template = templateOf(game)
  const builtin = isBuiltin(template) ? template : null
  const [draft, setDraft] = useState<GameRecord>(() => ({ ...game, configuration: { ...game.configuration,
    ...(builtin ? gameConfiguration(builtin, game.configuration) : quizRules(game.configuration)) } }))
  const [message, setMessage] = useState('')
  const [preview, setPreview] = useState(false)
  const [tab, setTab] = useState<'details' | 'rules'>(params.get('tab') === 'rules' ? 'rules' : 'details')
  const qc = useQueryClient()
  function field(key: string, value: number | boolean | string) {
    setDraft(d => ({ ...d, configuration: { ...d.configuration, [key]: value } })); setMessage('')
  }
  const save = useMutation({ mutationFn: async (value: GameRecord) => {
    if (lifecycleOf(value) === 'published' && !isBuiltin(game.id)) {
      const table = templateContentTable(template)
      if (!table) throw new Error('يلزم تنفيذ القالب قبل النشر.')
      const rows = (await listContent(table, 0, 1000, '', '', game.id)).filter(r => r.is_active)
      const rules = quizRules(value.configuration)
      const valid = template === 'quiz' || template === 'true-false'
        ? rows.filter(r => quizQuestion(r, template === 'true-false', rules)).length >= rules.rounds
        : template === 'brain-rush' ? [...new Set(rows.map(r => String(r.data.category)))].some(c => Boolean(catalogQuestions(rows, c))) :
          template === 'reaction' ? Boolean(catalogChallenges(rows)) : template === 'memory' ? Boolean(catalogMemory(rows)) :
            template === 'escape-room' ? Boolean(catalogEscape(rows)) : false
      if (!valid) throw new Error('أضف محتوى نشطًا صالحًا وكافيًا لهذا القالب قبل النشر.')
    }
    if (builtin) {
      if (!validateGameConfiguration(builtin, value.configuration)) throw new Error('إعدادات اللعبة غير صالحة.')
    } else {
      for (const [key, min, max] of [['rounds',1,50],['seconds',1,600],['points',0,1000],['penalty',0,1000]] as const) {
        const n = value.configuration[key]
        if (typeof n !== 'number' || !Number.isInteger(n) || n < min || n > max) throw new Error('إعدادات التحدي غير صالحة.')
      }
    }
    await updateGame(value)
  }, onSuccess: async () => { await qc.invalidateQueries({ queryKey: dataKeys.games }); setMessage('تم حفظ إعدادات اللعبة.') },
    onError: e => setMessage(e instanceof Error ? e.message : 'تعذّر الحفظ.') })
  function archive() {
    if (!window.confirm('أرشفة «' + game.name_ar + '»؟ ستُخفى اللعبة وتبقى الأسئلة والنتائج في السجل.')) return
    const value = { ...draft, is_active: false, configuration: { ...draft.configuration, lifecycle: 'archived' } }
    setDraft(value); save.mutate(value)
  }
  const fields = builtin ? gameConfigFields[builtin] : [
    { key: 'rounds', label: 'عدد الأسئلة في الجولة', min: 1, max: 50 },
    { key: 'seconds', label: 'وقت السؤال بالثواني', min: 1, max: 600 },
    { key: 'points', label: 'نقاط الإجابة الافتراضية', min: 0, max: 1000 },
    { key: 'penalty', label: 'خصم الإجابة الخاطئة', min: 0, max: 1000 },
  ]
  return <form className="edit-form" onSubmit={e => { e.preventDefault(); save.mutate(draft) }}>
    <div className="row-actions"><Link className="outline-button" to="/admin/games">كل الألعاب</Link>
      <Link className="outline-button" to={'/admin/audio?scope=' + encodeURIComponent('game:' + game.id)}>صوت اللعبة</Link>
      {isBuiltin(game.id) ? <Link className="outline-button" to={'/admin/' + game.id}>إدارة المحتوى</Link> :
        template !== 'custom' && <Link className="outline-button" to={'/admin/games/' + game.id + '/content'}>إدارة المحتوى</Link>}</div>
    <div className="row-actions"><button type="button" className="outline-button" onClick={() => setTab('details')}>البيانات</button>
      <button type="button" className="outline-button" onClick={() => setTab('rules')}>الوقت والنقاط</button></div>
    <div hidden={tab !== 'details'}>
      <label className="data-field">الاسم العربي<input required value={draft.name_ar} onChange={e => setDraft({ ...draft, name_ar: e.target.value })} /></label>
      <label className="data-field">الاسم الإنجليزي<input required dir="ltr" value={draft.name_en} onChange={e => setDraft({ ...draft, name_en: e.target.value })} /></label>
      <label className="data-field">الوصف القصير<textarea required value={draft.description} onChange={e => setDraft({ ...draft, description: e.target.value })} /></label>
      {([['fullDescription','الوصف الكامل'],['instructions','التعليمات'],['category','الفئة'],['difficulty','الصعوبة'],['coverUrl','رابط صورة الغلاف']] as const).map(([key,label]) =>
        <label className="data-field" key={key}>{label}<input value={String(draft.configuration[key] ?? '')} onChange={e => field(key, e.target.value)} /></label>)}
      <label className="data-field">أيقونة<select value={String(draft.configuration.icon ?? 'game')} onChange={e => field('icon', e.target.value)}>
        {Object.keys(gameIcons).map(k => <option key={k} value={k}>{k}</option>)}</select></label>
      <label className="data-field">المدة المقدرة بالدقائق<input type="number" min={1} value={Number(draft.configuration.estimatedMinutes ?? 5)}
        onChange={e => field('estimatedMinutes', Number(e.target.value))} /></label>
      <label className="data-field">ترتيب العرض<input type="number" value={draft.display_order} onChange={e => setDraft({ ...draft, display_order: Number(e.target.value) })} /></label>
      <label className="data-field">حالة النشر<select value={lifecycleOf(draft)} disabled={template === 'custom'}
        onChange={e => field('lifecycle', e.target.value)}>{(['draft','published','archived'] as const).map(s => <option key={s} value={s}>{statusLabel(s)}</option>)}</select></label>
      <label className="editor-check"><input type="checkbox" checked={draft.is_active} onChange={e => setDraft({ ...draft, is_active: e.target.checked })} /> تفعيل اللعبة</label>
      {([['visible','إظهار في المركز'],['boothAvailable','متاحة في وضع المنصة']] as const).map(([key,label]) =>
        <label className="editor-check" key={key}><input type="checkbox" checked={draft.configuration[key] !== false} onChange={e => field(key, e.target.checked)} /> {label}</label>)}
      <p className="data-note">القالب: {templateNames[template]}{template === 'custom' && ' · يتطلب تنفيذًا برمجيًا'}</p>
    </div>
    <div hidden={tab !== 'rules'}>{fields.map(f => <label className="data-field" key={f.key}>{f.label}
      <input type="number" min={f.min} max={f.max} step={'step' in f ? f.step : 1} required
        value={Number(draft.configuration[f.key] ?? ('initial' in f ? f.initial : 0))}
        onChange={e => field(f.key, Number(e.target.value))} /></label>)}</div>
    <button type="button" className="outline-button" onClick={() => setPreview(!preview)}>معاينة البطاقة</button>
    {preview && <div className="data-panel"><h3>{draft.name_ar}</h3><p>{draft.description}</p></div>}
    <div className="row-actions"><button className="primary-button" disabled={save.isPending}>حفظ التغييرات</button>
      <button type="button" className="outline-button" disabled={save.isPending} onClick={archive}>أرشفة اللعبة</button></div>
    {message && <p role="status" className="data-note">{message}</p>}
  </form>
}
