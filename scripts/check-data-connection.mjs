import { existsSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'

if (existsSync('.env.local')) process.loadEnvFile('.env.local')
const url = process.env.VITE_SUPABASE_URL
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY
if (!url || !key) {
  console.log('Configuration: missing URL or public client key.')
  process.exitCode = 1
} else {
  try {
    const db = createClient(url, key)
    const { error, status } = await db.from('games').select('id').limit(1)
    if (error) {
      console.log('Catalog read failed. HTTP status:', status, 'Database code:', error.code || 'unavailable')
      process.exitCode = 1
    } else {
      console.log('Catalog read succeeded. HTTP status:', status)
    }
  } catch {
    console.log('Client initialization or network request failed.')
    process.exitCode = 1
  }
}
