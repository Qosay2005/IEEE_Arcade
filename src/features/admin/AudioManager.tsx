import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { DataState, EmptyState } from '../../components/ui/DataState'
import { dataKeys, useGames } from '../../data/queries'
import { deleteAudioAsset, readAudioLibrary, saveAudioProfile, updateAudioAsset, uploadAudio } from '../../audio/services'
import { audioEvents, audioProfile, defaultAudio } from '../../audio/types'
import type { AudioAsset, AudioLibrary, AudioProfile } from '../../audio/types'
import { arcadeAudio } from '../../audio/player'

const eventNames: Record<typeof audioEvents[number], string> = {
  click: 'ضغط زر', navigation: 'التنقل', modalOpen: 'فتح لوحة', modalClose: 'إغلاق لوحة', notification: 'إشعار',
  gameStart: 'بدء اللعبة', countdown: 'انتهاء الوقت', correct: 'إجابة صحيحة', wrong: 'إجابة خاطئة',
  victory: 'انتصار', failure: 'إخفاق', completed: 'اكتمال اللعبة', achievement: 'إنجاز', bonus: 'مكافأة',
  ready: 'الاستعداد', signal: 'إشارة البدء', flip: 'قلب بطاقة', match: 'تطابق', mismatch: 'عدم التطابق',
  roundComplete: 'اكتمال الجولة', puzzleSolved: 'حل لغز', incorrectCode: 'رمز خاطئ', clue: 'دليل جديد', doorUnlocked: 'فتح الباب',
}
export function AudioManager() {
  const [params, setParams] = useSearchParams()
  const scope = params.get('scope') || 'home'
  const games = useGames()
  const qc = useQueryClient()
  const query = useQuery({ queryKey: [...dataKeys.all, 'audio'], queryFn: readAudioLibrary, retry: 0 })
  const [file, setFile] = useState<File | null>(null)
  const [name, setName] = useState('')
  const [kind, setKind] = useState<'music' | 'effect'>('music')
  const [message, setMessage] = useState('')
  async function refresh() { await qc.invalidateQueries({ queryKey: [...dataKeys.all, 'audio'] }) }
  const upload = useMutation({ mutationFn: async () => {
    if (!file) throw new Error('اختر ملفًا صوتيًا.')
    await uploadAudio(file, name, kind)
  }, onSuccess: async () => { setMessage('تم رفع الملف.'); setFile(null); setName(''); await refresh() },
    onError: e => setMessage(e instanceof Error ? e.message : 'تعذّر رفع الملف.') })
  const change = useMutation({ mutationFn: async ({ asset, remove }: { asset: AudioAsset; remove: boolean }) => {
    if (remove) await deleteAudioAsset(asset)
    else await updateAudioAsset(asset.id, asset.name, asset.is_active)
  }, onSuccess: async () => { setMessage('تم تحديث المكتبة.'); await refresh() },
    onError: e => setMessage(e instanceof Error ? e.message : 'تعذّر تحديث المكتبة.') })
  return <><h2>الموسيقى والمؤثرات</h2>
    <DataState loading={query.isPending} error={query.isError} retry={() => void query.refetch()}>
      {query.data && <>
        <form className="data-panel edit-form" onSubmit={e => { e.preventDefault(); upload.mutate() }}>
          <h3>رفع ملف صوتي</h3>
          <label className="data-field">الاسم<input required value={name} onChange={e => setName(e.target.value)} /></label>
          <label className="data-field">النوع<select value={kind} onChange={e => setKind(e.target.value as 'music' | 'effect')}>
            <option value="music">موسيقى</option><option value="effect">مؤثر</option></select></label>
          <label className="data-field">الملف الصوتي<input type="file" accept="audio/mpeg,audio/wav,audio/x-wav,audio/ogg,audio/mp4"
            required={!file} onChange={e => setFile(e.target.files?.[0] ?? null)} /></label>
          <button className="primary-button" disabled={upload.isPending || !file}>رفع الملف</button>
        </form>
        <section className="data-panel"><h3>المكتبة</h3>
          {!query.data.assets.length ? <EmptyState>لا توجد ملفات صوتية بعد.</EmptyState> :
            query.data.assets.map(asset => <AssetRow key={asset.id} asset={asset} onChange={a => change.mutate({ asset: a, remove: false })}
              onDelete={() => { if (window.confirm('حذف الملف الصوتي غير المستخدم «' + asset.name + '»؟')) change.mutate({ asset, remove: true }) }} />)}
          <button className="outline-button" onClick={() => arcadeAudio.stopPreview()}>إيقاف المعاينة</button>
        </section>
        <label className="data-field">تعيين الصوت<select value={scope} onChange={e => setParams({ scope: e.target.value })}>
          <option value="global">الإعدادات العامة</option><option value="home">الصفحة الرئيسية</option><option value="hub">مركز الألعاب</option>
          {games.data?.map(g => <option key={g.id} value={'game:' + g.id}>{g.name_ar}</option>)}</select></label>
        <ProfileEditor key={scope} scope={scope} library={query.data} onSaved={refresh} />
      </>}
    </DataState>
    {message && <p className="data-note" role="status">{message}</p>}
  </>
}
function AssetRow({ asset, onChange, onDelete }: { asset: AudioAsset; onChange: (a: AudioAsset) => void; onDelete: () => void }) {
  const [name, setName] = useState(asset.name)
  return <div className="data-panel">
    <label className="data-field">اسم الملف<input value={name} onChange={e => setName(e.target.value)} /></label>
    <div className="row-actions"><button className="outline-button" onClick={() => arcadeAudio.preview(asset)}>معاينة</button>
      <button className="outline-button" disabled={!name.trim()} onClick={() => onChange({ ...asset, name })}>حفظ الاسم</button>
      <button className="outline-button" onClick={() => onChange({ ...asset, name: asset.name, is_active: !asset.is_active })}>
        {asset.is_active ? 'تعطيل' : 'تفعيل'}</button><button className="outline-button" onClick={onDelete}>حذف</button></div>
  </div>
}
function ProfileEditor({ scope, library, onSaved }: { scope: string; library: AudioLibrary; onSaved: () => Promise<void> }) {
  const initial = audioProfile(library.profiles.find(p => p.scope === scope)?.configuration)
  const [draft, setDraft] = useState<AudioProfile>(initial)
  const [message, setMessage] = useState('')
  const save = useMutation({ mutationFn: () => saveAudioProfile(scope, draft), onSuccess: async () => { await onSaved(); setMessage('تم حفظ إعدادات الصوت.') },
    onError: () => setMessage('تعذّر حفظ إعدادات الصوت.') })
  return <form className="data-panel edit-form" onSubmit={e => { e.preventDefault(); save.mutate() }}>
    <h3>إعدادات الصوت</h3>
    {scope !== 'global' && <>
      <label className="editor-check"><input type="checkbox" checked={draft.musicEnabled} onChange={e => setDraft({ ...draft, musicEnabled: e.target.checked })} /> تشغيل الموسيقى</label>
      <label className="data-field">المقطع<select value={draft.trackId} onChange={e => setDraft({ ...draft, trackId: e.target.value })}>
        <option value="">بدون مقطع</option>{library.assets.filter(a => a.kind === 'music' && a.is_active).map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
      </select></label>
      <label className="editor-check"><input type="checkbox" checked={draft.loop} onChange={e => setDraft({ ...draft, loop: e.target.checked })} /> تكرار</label>
      <label className="data-field">بدء الموسيقى<select value={draft.start} onChange={e => setDraft({ ...draft, start: e.target.value as AudioProfile['start'] })}>
        <option value="menu">عند فتح الصفحة</option><option value="playing">عند بدء اللعب</option></select></label>
      <label className="data-field">عند النتائج<select value={draft.results} onChange={e => setDraft({ ...draft, results: e.target.value as AudioProfile['results'] })}>
        <option value="continue">متابعة</option><option value="pause">إيقاف</option></select></label>
      {([['fadeInMs','مدة التلاشي عند البدء'],['fadeOutMs','مدة التلاشي عند الإيقاف']] as const).map(([key,label]) =>
        <label className="data-field" key={key}>{label}<input type="number" min={0} max={10000} value={draft[key]} onChange={e => setDraft({ ...draft, [key]: Number(e.target.value) })} /></label>)}
    </>}
    {([['musicVolume','مستوى الموسيقى'],['effectsVolume','مستوى المؤثرات']] as const).map(([key,label]) =>
      <label className="data-field" key={key}>{label} · {Math.round(draft[key] * 100)}%<input type="range" min={0} max={1} step={.05}
        value={draft[key]} onChange={e => setDraft({ ...draft, [key]: Number(e.target.value) })} /></label>)}
    <label className="editor-check"><input type="checkbox" checked={draft.effectsEnabled} onChange={e => setDraft({ ...draft, effectsEnabled: e.target.checked })} /> تفعيل المؤثرات</label>
    <details><summary>تعيين المؤثرات للأحداث</summary>{audioEvents.map(event => <label className="data-field" key={event}>{eventNames[event]}
      <select value={draft.effects[event] ?? ''} onChange={e => setDraft({ ...draft, effects: { ...draft.effects, [event]: e.target.value } })}>
        <option value="">افتراضي</option>{library.assets.filter(a => a.kind === 'effect' && a.is_active).map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
      </select></label>)}</details>
    <div className="row-actions"><button className="primary-button" disabled={save.isPending}>حفظ الصوت</button>
      <button className="outline-button" type="button" onClick={() => setDraft({ ...defaultAudio, effects: {} })}>استعادة الافتراضي</button></div>
    {message && <p role="status" className="data-note">{message}</p>}
  </form>
}
