export function updateSelection(previous: string[], ids: string[], checked: boolean): string[] {
  const next = new Set(previous)
  for (const id of ids) {
    if (checked) next.add(id)
    else next.delete(id)
  }
  return [...next]
}

export function pageSelectionState(ids: string[], selected: string[]) {
  const chosen = new Set(selected)
  const count = ids.filter(id => chosen.has(id)).length
  return { all: ids.length > 0 && count === ids.length, partial: count > 0 && count < ids.length }
}

export async function collectSelection(fetchPage: (page: number, size: number) => Promise<{ player_id: string }[]>) {
  const ids = new Set<string>()
  const size = 100
  for (let page = 0; ; page++) {
    const rows = await fetchPage(page, size)
    rows.forEach(row => ids.add(row.player_id))
    if (rows.length < size) return [...ids]
  }
}
