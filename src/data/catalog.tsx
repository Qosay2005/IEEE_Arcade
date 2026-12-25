import { useQuery } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { defaultContentGames, listContent } from './services'
import { dataKeys } from './queries'
import type { ContentTable } from './types'
import { useGameInstance } from '../games/instance'

export function useGameCatalog(table: ContentTable) {
  const gameId = useGameInstance(defaultContentGames[table])
  return useQuery({
    queryKey: [...dataKeys.all, 'active-catalog', table, gameId],
    queryFn: async () => {
      const rows = await listContent(table, 0, 1000, '', '', gameId)
      return rows.filter(row => row.is_active)
    },
    enabled: Boolean(supabase),
    staleTime: 60000,
    retry: 1,
  })
}
export function CatalogNotice({ fallback, required = false }: { fallback: boolean; required?: boolean }) {
  return fallback ? <p className="data-note">{required ? 'محتوى اللعبة غير متاح أو غير مكتمل.' : 'يُستخدم محتوى اللعبة المحلي لهذه الجولة.'}</p> : null
}
