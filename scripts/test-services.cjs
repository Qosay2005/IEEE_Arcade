const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')

function setup(response = { data: [], error: null }) {
  const calls = []
  const db = {
    from(table) {
      calls.push(['from', table])
      const chain = {}
      for (const method of ['select','eq','is','not','order','range','ilike','upsert','insert','update','delete','single','maybeSingle']) {
        chain[method] = (...args) => { calls.push([method, ...args]); return chain }
      }
      chain.then = (resolve, reject) => Promise.resolve(response).then(resolve, reject)
      return chain
    },
    rpc(name, args) { calls.push(['rpc', name, args]); return Promise.resolve(response) },
  }
  const source = fs.readFileSync(path.join(__dirname, '../src/data/services.ts'), 'utf8')
  const js = ts.transpile(source, { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 })
  const exports = {}
  new Function('require', 'exports', js)(name => {
    if (name === '../lib/supabase') return { supabase: db }
    if (name === './website') {
      const source = fs.readFileSync(path.join(__dirname, '../src/data/website.ts'), 'utf8')
      const output = ts.transpile(source, { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 })
      const module = {}
      new Function('exports', output)(module)
      return module
    }
    throw new Error('Unexpected import ' + name)
  }, exports)
  return { service: exports, calls }
}

test('player list requests a bounded page and applies search', async () => {
  const { service, calls } = setup()
  await service.listPlayers('لاعب', 2, 20)
  assert.ok(calls.some(c => c[0] === 'range' && c[1] === 40 && c[2] === 59))
  assert.ok(calls.some(c => c[0] === 'ilike' && c[1] === 'display_name'))
  assert.ok(calls.some(c => c[0] === 'is' && c[1] === 'archived_at' && c[2] === null))
})
test('archiving updates only the player status and never deletes history', async () => {
  const { service, calls } = setup({ data: { id: 'player' }, error: null })
  await service.setPlayerArchived('player', true)
  assert.ok(calls.some(c => c[0] === 'update' && typeof c[1].archived_at === 'string'))
  assert.ok(calls.some(c => c[0] === 'eq' && c[1] === 'id' && c[2] === 'player'))
  assert.ok(!calls.some(c => c[0] === 'delete'))
})
test('restoring and listing archived players use the archived status', async () => {
  const { service, calls } = setup({ data: { id: 'player' }, error: null })
  await service.setPlayerArchived('player', false)
  assert.ok(calls.some(c => c[0] === 'update' && c[1].archived_at === null))
  await service.listPlayers('', 0, 20, true)
  assert.ok(calls.some(c => c[0] === 'not' && c[1] === 'archived_at'))
})
test('leaderboard uses the requested game and page', async () => {
  const { service, calls } = setup()
  await service.leaderboard('memory', 1, 20)
  assert.deepEqual(calls[0], ['rpc', 'arcade_leaderboard', { p_game: 'memory', p_limit: 20, p_offset: 20 }])
})
test('result storage uses a stable session identifier on both writes', async () => {
  const { service, calls } = setup()
  await service.saveResult({ sessionId: 'session', playerId: 'player', gameId: 'memory', score: 30,
    startedAt: 'start', completedAt: 'end', durationMs: 2000, stats: { levelsCompleted: 1 } })
  const writes = calls.filter(c => c[0] === 'upsert')
  assert.equal(writes.length, 2)
  assert.equal(writes[0][1].id, 'session')
  assert.equal(writes[1][1].session_id, 'session')
  assert.equal(writes[1][1].outcome, 'failed')
  assert.equal(writes[1][2].onConflict, 'session_id')
})
test('database errors are surfaced to the caller', async () => {
  const { service } = setup({ data: null, error: { code: 'PGRST205' } })
  await assert.rejects(() => service.listGames(), /PGRST205/)
})
test('leaderboard reset sends the selected scope without deleting attempts', async () => {
  const { service, calls } = setup()
  await service.resetLeaderboard('memory', ['player'])
  assert.deepEqual(calls, [['rpc', 'arcade_reset_leaderboard', { p_game: 'memory', p_players: ['player'] }]])
})

function participationService(response) {
  const calls = []
  const source = fs.readFileSync(path.join(__dirname, '../src/data/participation.ts'), 'utf8')
  const output = ts.transpile(source.replaceAll('import.meta.env.DEV', 'false'), { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 })
  const exports = {}
  new Function('require', 'exports', output)(name => {
    if (name === '../lib/supabase') return { supabase: { rpc(rpc, args) {
      calls.push([rpc, args]); return { single: async () => response }
    } } }
    if (name === '@tanstack/react-query' || name === './pending' || name === './queries') return {}
    throw new Error('Unexpected import ' + name)
  }, exports)
  return { service: exports, calls }
}

test('game start uses the database session and selected game', async () => {
  const { service, calls } = participationService({ data: { session_id: 'session', started_at: '2026-12-27T12:00:00Z' }, error: null })
  assert.deepEqual(await service.startGame('player', 'memory'), { sessionId: 'session', startedAt: '2026-12-27T12:00:00Z' })
  assert.deepEqual(calls, [['arcade_start_game', { p_player: 'player', p_game: 'memory' }]])
})
test('duplicate starts and invalid responses are distinguished without exposing database errors', async () => {
  await assert.rejects(() => participationService({ data: null, error: { message: 'GAME_ALREADY_PLAYED' } }).service.startGame('p', 'g'), /GAME_ALREADY_PLAYED/)
  await assert.rejects(() => participationService({ data: null, error: { message: 'database detail' } }).service.startGame('p', 'g'), /START_UNAVAILABLE/)
  await assert.rejects(() => participationService({ data: { session_id: 's', started_at: 'invalid' }, error: null }).service.startGame('p', 'g'), /START_UNAVAILABLE/)
})

function selectionHelpers() {
  const source = fs.readFileSync(path.join(__dirname, '../src/features/admin/leaderboardSelection.ts'), 'utf8')
  const output = ts.transpile(source, { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 })
  const exports = {}
  new Function('exports', output)(exports)
  return exports
}
test('leaderboard selection retains other pages and deduplicates individual and page changes', () => {
  const { updateSelection, pageSelectionState } = selectionHelpers()
  let selected = updateSelection([], ['a', 'b'], true)
  selected = updateSelection(selected, ['b', 'c'], true)
  assert.deepEqual(selected, ['a', 'b', 'c'])
  assert.deepEqual(pageSelectionState(['b', 'd'], selected), { all: false, partial: true })
  selected = updateSelection(selected, ['b', 'd'], false)
  assert.deepEqual(selected, ['a', 'c'])
  assert.deepEqual(pageSelectionState(['a', 'c'], selected), { all: true, partial: false })
})
test('select all collects every page without duplicates and propagates page failures', async () => {
  const { collectSelection } = selectionHelpers()
  const calls = []
  const ids = await collectSelection(async (page, size) => {
    calls.push([page, size])
    return page === 0 ? Array.from({ length: 100 }, (_, i) => ({ player_id: String(i) })) : [{ player_id: '99' }, { player_id: '100' }]
  })
  assert.equal(ids.length, 101)
  assert.deepEqual(calls, [[0, 100], [1, 100]])
  await assert.rejects(() => collectSelection(async () => { throw new Error('unavailable') }), /unavailable/)
})
