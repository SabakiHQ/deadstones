const {test} = require('node:test')
const assert = require('node:assert/strict')
const deadstones = require('..')
const data = require('./data')

test('should not mutate board data', async () => {
  let boardJSON = JSON.stringify(data.finished)
  await deadstones.guess(data.finished, {finished: true})

  assert.equal(JSON.stringify(data.finished), boardJSON)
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

test('should not call a stone dead on a tie', async () => {
  // Without playouts nothing is known about any stone, of either color.
  for (let finished of [false, true]) {
    let board = [
      [1, 0, -1],
      [0, 0, 0],
      [-1, 0, 1],
    ]

    assert.deepEqual(
      await deadstones.guess(board, {finished, iterations: 0}),
      [],
    )
  }
})
