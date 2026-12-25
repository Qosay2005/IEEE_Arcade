import { supabase } from '../lib/supabase'
import type { AudioAsset, AudioLibrary, AudioProfile } from './types'

const bucket = 'arcade-audio'
function db() { if (!supabase) throw new Error('اتصال قاعدة البيانات غير متاح.'); return supabase }
function check(error: unknown) { if (error) throw new Error('تعذّر تحديث مكتبة الصوت. تحقق من الاتصال وإعداد التخزين.') }
export async function readAudioLibrary(): Promise<AudioLibrary> {
  const [assets, profiles] = await Promise.all([db().from('audio_assets').select('*').order('name'), db().from('audio_profiles').select('*')])
  check(assets.error); check(profiles.error)
  return { assets: (assets.data ?? []) as AudioAsset[], profiles: profiles.data ?? [] }
}
export function audioUrl(path: string) { return db().storage.from(bucket).getPublicUrl(path).data.publicUrl }
export async function saveAudioProfile(scope: string, configuration: AudioProfile) {
  const { error } = await db().from('audio_profiles').upsert({ scope, configuration, updated_at: new Date().toISOString() })
  check(error)
}
export async function uploadAudio(file: File, name: string, kind: 'music' | 'effect') {
  const formats: Record<string, string> = { 'audio/mpeg': 'mp3', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/ogg': 'ogg', 'audio/mp4': 'm4a' }
  const ext = formats[file.type]
  if (!ext || file.size > 10 * 1024 * 1024 || !file.size || !name.trim()) throw new Error('اختر ملفًا صوتيًا مدعومًا لا يتجاوز ١٠ ميغابايت وأدخل اسمًا.')
  const path = crypto.randomUUID() + '.' + ext
  const upload = await db().storage.from(bucket).upload(path, file, { contentType: file.type })
  check(upload.error)
  const record = await db().from('audio_assets').insert({ name: name.trim(), kind, path })
  if (record.error) {
    await db().storage.from(bucket).remove([path])
    check(record.error)
  }
}
export async function updateAudioAsset(id: string, name: string, active: boolean) {
  const { error } = await db().from('audio_assets').update({ name: name.trim(), is_active: active }).eq('id', id)
  check(error)
}
export async function deleteAudioAsset(asset: AudioAsset) {
  const library = await readAudioLibrary()
  if (library.profiles.some(p => JSON.stringify(p.configuration).includes(asset.id))) throw new Error('الملف مستخدم في إعدادات الصوت. أزل التعيين أولًا.')
  const removed = await db().from('audio_assets').delete().eq('id', asset.id)
  check(removed.error)
  const storage = await db().storage.from(bucket).remove([asset.path])
  if (storage.error) throw new Error('حُذف السجل وتعذّر حذف الملف من التخزين.')
}

