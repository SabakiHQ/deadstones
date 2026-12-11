const {test} = require('node:test')
const assert = require('node:assert/strict')
const deadstones = require('..')
const data = require('./data')

test('should not mutate board data', async () => {
  let boardJSON = JSON.stringify(data.finished)
  await deadstones.guess(data.finished, {finished: true})

  assert.ok(JSON.stringify(data.finished), boardJSON)
})

test('should detect some dead stones from unfinished games', async () => {
  let dead = await deadstones.guess(data.unfinished)

  assert.ok(dead.length > 0)
})

test('should detect floating stones from finished games', async () => {
  let dead = await deadstones.guess(data.finished, {finished: true})
  let floating = await deadstones.getFloatingStones(data.finished)

  assert.ok(
    floating.every((v) => dead.some(([x, y]) => x === v[0] && y === v[1])),
  )
})
