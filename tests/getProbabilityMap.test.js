const {test} = require('node:test')
const assert = require('node:assert/strict')
const deadstones = require('..')
const data = require('./data')

test('should not mutate board data', async () => {
  let boardJSON = JSON.stringify(data.finished)
  await deadstones.getProbabilityMap(data.finished, 50)

  assert.equal(JSON.stringify(data.finished), boardJSON)
})

test('should contain values between -1 and 1', async () => {
  let map = await deadstones.getProbabilityMap(data.unfinished, 50)

  assert.ok(map.every((row) => row.every((x) => -1 <= x && x <= 1)))
})
