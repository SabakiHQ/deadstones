const {test} = require('node:test')
const assert = require('node:assert/strict')
const deadstones = require('..')
const data = require('./data')

test('should not mutate board data', async () => {
  let boardJSON = JSON.stringify(data.finished)
  await deadstones.getFloatingStones(data.finished)

  assert.equal(JSON.stringify(data.finished), boardJSON)
})

test('finished game', async () => {
  let floatingStones = await deadstones.getFloatingStones(data.finished)

  assert.deepEqual(floatingStones.sort(), [
    [10, 5],
    [13, 13],
    [13, 14],
    [14, 7],
    [18, 13],
    [2, 13],
    [2, 14],
    [5, 13],
    [6, 13],
    [9, 3],
    [9, 5],
  ])
})

test('unfinished game', async () => {
  assert.deepEqual(await deadstones.getFloatingStones(data.unfinished), [
    [0, 1],
  ])
})
