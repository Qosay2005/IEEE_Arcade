const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')
const cache = new Map()

function load(file) {
  const full = path.resolve(__dirname, '..', file)
  if (cache.has(full)) return cache.get(full)
  const source = fs.readFileSync(full, 'utf8')
  const js = ts.transpile(source, { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 })
  const exports = {}
  cache.set(full, exports)
  const localRequire = name => load(path.relative(path.resolve(__dirname, '..'), path.resolve(path.dirname(full), name + '.ts')))
  new Function('require', 'exports', js)(localRequire, exports)
  return exports
}
const brain = load('src/features/brain-rush/data.ts')
const memory = load('src/features/memory/data.ts')
const reaction = load('src/features/reaction/data.ts')
const room = load('src/features/escape-room/puzzles.ts')
const awards = load('src/data/achievements.ts')
const website = load('src/data/website.ts')
const configuration = load('src/data/gameConfiguration.ts')
const editor = load('src/features/admin/contentFields.ts')
const registry = load('src/games/registry.ts')
const audio = load('src/audio/types.ts')

test('game lifecycle only lists published implemented games', () => {
  const game = { id: 'new-quiz', is_active: true, configuration: { templateId: 'quiz', lifecycle: 'published' } }
  assert.equal(registry.isPublicGame(game), true)
  assert.equal(registry.isPublicGame({ ...game, configuration: { templateId: 'custom', lifecycle: 'draft' } }), false)
  assert.equal(registry.isPublicGame({ ...game, configuration: { ...game.configuration, lifecycle: 'archived' } }), false)
  assert.equal(registry.validSlug('new'), false)
  assert.equal(registry.validSlug('my-quiz'), true)
  assert.equal(registry.quizRules({ rounds: -1 }).rounds, 5)
  assert.equal(registry.templateContentTable('memory'), 'memory_content')
  assert.equal(registry.templateContentTable('custom'), null)
})
test('quiz questions use defaults and reject incomplete choices', () => {
  const row = { title: 'سؤال', is_active: true, data: { options: ['أ','ب','ج','د'], correctIndex: 1 } }
  const rules = registry.quizRules({ seconds: 12, points: 25 })
  assert.equal(registry.quizQuestion(row, false, rules).seconds, 12)
  assert.equal(registry.quizQuestion(row, false, rules).points, 25)
  assert.equal(registry.quizQuestion({ ...row, data: { ...row.data, options: ['أ','أ','ج','د'] } }, false, rules), null)
  assert.equal(registry.quizQuestion({ ...row, data: { correctIndex: 1 } }, true, rules).options.length, 2)
})
test('audio profiles bound volumes and transition durations', () => {
  const p = audio.audioProfile({ musicVolume: 5, effectsVolume: -1, fadeInMs: 20000, musicEnabled: true })
  assert.equal(p.musicVolume, 1)
  assert.equal(p.effectsVolume, 0)
  assert.equal(p.fadeInMs, 10000)
  assert.equal(p.musicEnabled, true)
})

test('website defaults preserve saved settings and normalize names', () => {
  assert.equal(website.defaultSettings.eventName, 'NEXTGEN ENGINEERS')
  assert.equal(website.normalizePlayerName('  Ahmad   Ali  '), 'Ahmad Ali')
  const settings = website.resolveSettings({ title: 'IEEE ARCADE', boothMode: true, idleSeconds: -1 })
  assert.equal(settings.title, 'IEEE ARCADE')
  assert.equal(settings.boothMode, true)
  assert.equal(settings.idleSeconds, 10)
  assert.equal(settings.eventName, 'NEXTGEN ENGINEERS')
})
test('game configuration uses bounded per-game defaults', () => {
  const brainConfig = configuration.gameConfiguration('brain-rush', { timeScale: 2, pointsScale: 99 })
  assert.equal(brainConfig.timeScale, 2)
  assert.equal(brainConfig.pointsScale, 1)
  assert.equal(configuration.validateGameConfiguration('brain-rush', brainConfig), true)
  assert.equal(configuration.validateGameConfiguration('brain-rush', { ...brainConfig, timeScale: -1 }), false)
})
test('editors reject malformed content', () => {
  assert.ok(editor.checkContent('brain_rush_questions', { options: ['a'], correctIndex: 0 }))
  assert.ok(editor.checkContent('memory_content', { cards: 5, pairs: 3 }))
  assert.ok(editor.checkContent('reaction_challenges', { level: 1, choices: [], target: 0 }))
  assert.ok(editor.checkContent('escape_room_content', { order: 4, answer: '12', points: 20 }))
})

test('brain catalog selects five increasing difficulties with four answers', () => {
  const rows = brain.questionBank['رياضيات'].flatMap((group, i) => group.map(([title, correct, ...wrong]) => ({
    title, data: { category: 'رياضيات', difficulty: i + 1, points: brain.rounds[i].points,
      seconds: brain.rounds[i].seconds, options: [correct, ...wrong], correctIndex: 0 },
  })))
  const questions = brain.catalogQuestions(rows, 'رياضيات')
  assert.equal(questions.length, 5)
  assert.equal(questions.reduce((n, q) => n + q.round.points, 0), 100)
  assert.ok(questions.every(q => q.options.length === 4 && q.options.includes(q.correct)))
  assert.equal(brain.catalogQuestions([], 'رياضيات'), null)
})
test('memory catalog respects paired card counts and scoring', () => {
  const rows = memory.memorySettings.levels.map((l, i) => ({ data: { ...l, level: i + 1, cards: l.pairs * 2, previewMs: 4000 } }))
  const levels = memory.catalogMemory(rows)
  assert.equal(memory.memoryScore(3, levels), 150)
  rows[0].data.cards = 99
  assert.equal(memory.catalogMemory(rows), null)
})
test('reaction catalog carries levels and targets', () => {
  const rows = Array.from({ length: 30 }, (_, i) => {
    const level = Math.floor(i / 3) + 1
    const c = reaction.makeChallenge(level, i % 3)
    return { data: { level, instruction: c.instruction, choices: c.choices, target: c.target,
      type: c.timing ? 'timing' : 'choice', seconds: c.windowMs / 1000, points: 20 } }
  })
  const catalog = reaction.catalogChallenges(rows)
  assert.equal(catalog.challenges.length, 30)
  assert.equal(reaction.reactionScore(10, [], catalog.levelPoints), 250)
  assert.equal(reaction.catalogChallenges([]), null)
})
test('escape catalog and score use configured points', () => {
  const rows = Array.from({ length: 5 }, (_, i) => ({ data: { order: i + 1, description: 'وصف', hint: 'تلميح', points: 10 } }))
  const catalog = room.catalogEscape(rows)
  assert.equal(room.escapeScore(5, true, catalog.points, 50), 100)
  assert.equal(room.catalogEscape([]), null)
  assert.equal(room.roomOptions({ seconds: 60 }).seconds, 60)
})
test('provisional achievement progress reflects best scores and distinct games', () => {
  const summary = { per_game: [
    { game_id: 'brain-rush', best_score: 100 }, { game_id: 'memory', best_score: 150 },
  ] }
  const progress = awards.achievementProgress(summary)
  assert.equal(progress.find(a => a.id === 'brain-master').progress, 100)
  assert.equal(progress.find(a => a.id === 'arcade-explorer').progress, 2)
  assert.equal(progress.find(a => a.id === 'first-victory').progress, 1)
})
