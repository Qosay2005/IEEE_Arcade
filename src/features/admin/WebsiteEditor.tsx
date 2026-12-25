import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { DataState } from '../../components/ui/DataState'
import { dataKeys, useSettings } from '../../data/queries'
import { saveSettings } from '../../data/services'
import type { ArcadeSettings } from '../../data/types'
import { defaultSettings } from '../../data/website'

type TextKey = 'title' | 'eventName' | 'homepageTitle' | 'homepageSubtitle' | 'welcomeMessage' | 'description' | 'callToAction' | 'footerText' | 'contact' | 'socialUrl'
const contentFields: [TextKey, string][] = [
  ['eventName','اسم الفعالية'], ['homepageTitle','عنوان الصفحة'], ['homepageSubtitle','العنوان الفرعي'],
  ['welcomeMessage','رسالة الترحيب'], ['description','الوصف'], ['callToAction','نص زر البدء'],
  ['footerText','نص التذييل'], ['contact','معلومات التواصل'], ['socialUrl','رابط التواصل الاجتماعي'],
]
export function WebsiteEditor({ general = false }: { general?: boolean }) {
  const query = useSettings()
  const qc = useQueryClient()
  const [draft, setDraft] = useState<ArcadeSettings | null>(null)
  const [preview, setPreview] = useState(false)
  const [message, setMessage] = useState('')
  const value = draft ?? query.data ?? defaultSettings
  const save = useMutation({ mutationFn: saveSettings, onSuccess: async () => {
    await qc.invalidateQueries({ queryKey: dataKeys.settings }); setDraft(null); setMessage('تم حفظ الإعدادات.')
  }, onError: () => setMessage('تعذّر حفظ الإعدادات.') })
  const fields: [TextKey, string][] = general ? [['title', 'اسم الموقع'], ['eventName', 'اسم الفعالية']] : contentFields
  function update<K extends keyof ArcadeSettings>(key: K, next: ArcadeSettings[K]) { setDraft({ ...value, [key]: next }); setMessage('') }
  return <><h2>{general ? 'الإعدادات العامة' : 'محتوى الموقع'}</h2>
    <DataState loading={query.isLoading} error={query.isError} retry={() => void query.refetch()}>
      <form className="edit-form" onSubmit={e => {
        e.preventDefault()
        if (value.socialUrl && !/^https?:\/\//i.test(value.socialUrl)) { setMessage('أدخل رابطًا يبدأ بـ https:// أو http://.'); return }
        save.mutate(value)
      }}>
        {fields.map(([key, label]) => <label key={key} className="data-field">{label}
          <input required={!['contact','socialUrl'].includes(key)} maxLength={key === 'description' ? 500 : 160}
            dir="auto" value={value[key]} onChange={e => update(key, e.target.value)} /></label>)}
        {general && <>
          <label className="data-field">مهلة الخمول بالثواني<input type="number" min={10} max={3600} required value={value.idleSeconds}
            onChange={e => update('idleSeconds', Number(e.target.value))} /></label>
          {([['maintenanceMode','وضع الصيانة عند الترحيب'], ['registrationEnabled','السماح بتسجيل لاعبين جدد'],
            ['leaderboardVisible','إظهار لوحة المتصدرين'], ['profileVisible','إظهار الملف الشخصي'],
            ['boothMode','وضع المنصة']] as const).map(([key,label]) =>
            <label className="editor-check" key={key}><input type="checkbox" checked={value[key]} onChange={e => update(key, e.target.checked)} /> {label}</label>)}
        </>}
        {!general && <button type="button" className="outline-button" onClick={() => setPreview(!preview)}>{preview ? 'إخفاء المعاينة' : 'معاينة المحتوى'}</button>}
        {preview && <div className="data-panel content-preview" dir="rtl"><small>معاينة</small><strong dir="auto">{value.eventName}</strong>
          <h3 dir="auto">{value.homepageTitle}</h3><p dir="auto">{value.homepageSubtitle}</p>
          <p dir="auto">{value.welcomeMessage} {value.description}</p><span className="primary-button">{value.callToAction}</span>
          <p dir="auto">{value.footerText} · {value.contact}</p></div>}
        <div className="row-actions"><button className="primary-button" disabled={save.isPending}>حفظ التغييرات</button>
          <button type="button" className="outline-button" onClick={() => { setDraft(null); setMessage('') }}>إلغاء التعديل</button></div>
        {message && <p className="data-note" role="status">{message}</p>}
      </form>
    </DataState></>
}
