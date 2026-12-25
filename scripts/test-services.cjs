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
      for (const method of ['select','eq','order','range','ilike','upsert','insert','update','delete','single','maybeSingle']) {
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
