const {test} = require('node:test')
const assert = require('node:assert/strict')
const deadstones = require('..')
const data = require('./data')

test('should not mutate board data', async () => {
  let boardJSON = JSON.stringify(data.finished)
  await deadstones.playTillEnd(data.finished, -1)

  assert.equal(JSON.stringify(data.finished), boardJSON)
})

test('should not have empty vertices', async () => {
  let finished = await deadstones.playTillEnd(data.unfinished, 1)

  assert.ok(finished.every((row) => row.every((x) => x === 1 || x === -1)))
})

test('playouts that start at the same moment should not be the same', async () => {
  for (let i = 0; i < 20; i++) {
    let [first, second] = await Promise.all([
      deadstones.playTillEnd(data.unfinished, 1),
      deadstones.playTillEnd(data.unfinished, 1),
    ])

    assert.notDeepEqual(first, second)
  }
})
