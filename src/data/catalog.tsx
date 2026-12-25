import { useQuery } from '@tanstack/react-query'
import { getDatabasePlayer } from './pending'
import { supabase } from '../lib/supabase'
import { listContent } from './services'
import { dataKeys } from './queries'
import type { ContentTable } from './types'

export function useGameCatalog(table: ContentTable) {
  return useQuery({
    queryKey: [...dataKeys.all, 'active-catalog', table],
    queryFn: async () => {
      const rows = await listContent(table, 0, 1000)
      return rows.filter(row => row.is_active)
    },
    enabled: Boolean(supabase && getDatabasePlayer()),
    staleTime: 60000,
    retry: 1,
  })
}
export function CatalogNotice({ fallback }: { fallback: boolean }) {
  return fallback ? <p className="data-note">يُستخدم محتوى اللعبة المحلي لهذه الجولة.</p> : null
}
