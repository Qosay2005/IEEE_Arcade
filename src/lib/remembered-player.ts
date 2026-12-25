const KEY = 'itriple-remembered-player'
const NAME = 'itriple-arcade-player'
const ID = 'itriple-database-player'

export function restorePlayer() {
  if (sessionStorage.getItem(NAME) || sessionStorage.getItem(ID)) return
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (!value || typeof value !== 'object' || !('name' in value) || !('id' in value)) return
    if (typeof value.name !== 'string' || !value.name.trim() || typeof value.id !== 'string' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value.id)) return
    sessionStorage.setItem(NAME, value.name)
    sessionStorage.setItem(ID, value.id)
  } catch { /* Storage may be unavailable. */ }
}
export function rememberPlayer() {
  const name = sessionStorage.getItem(NAME)
  const id = sessionStorage.getItem(ID)
  if (name && id) try { localStorage.setItem(KEY, JSON.stringify({ name, id })) } catch { /* Optional persistence. */ }
}
export function forgetRememberedPlayer() {
  try { localStorage.removeItem(KEY) } catch { /* Storage may be unavailable. */ }
}
