const {test} = require('node:test')
const assert = require('node:assert/strict')
const deadstones = require('..')

// Five columns, three rows: a white stone in an area that Black has walled
// off
const board = [
  [0, 0, 1, 0, 0],
  [-1, 0, 1, 0, 0],
  [0, 0, 1, 0, 0],
]

test('should handle boards that are not square', async () => {
  let dimensions = (grid) => grid.map((row) => row.length)

  assert.deepEqual(await deadstones.getFloatingStones(board), [[0, 1]])
  assert.deepEqual(await deadstones.guess(board, {finished: true}), [[0, 1]])

  let finished = await deadstones.playTillEnd(board, 1)
  let map = await deadstones.getProbabilityMap(board, 20)

  assert.deepEqual(dimensions(finished), [5, 5, 5])
  assert.deepEqual(dimensions(map), [5, 5, 5])
  assert.ok(finished.flat().every((x) => x === 1 || x === -1))
  assert.ok(map.flat().every((x) => -1 <= x && x <= 1))

  // Nothing is left to play on a board without empty points, so it has to
  // come back as it is, point for point
  let full = [
    [1, 1, -1, -1, 1],
    [-1, 1, 1, -1, -1],
    [1, -1, -1, 1, 1],
  ]

  assert.deepEqual(await deadstones.playTillEnd(full, -1), full)
  assert.deepEqual(await deadstones.getProbabilityMap(full, 4), full)
})

test('should handle boards without points', async () => {
  for (let empty of [[], [[]], [[], []]]) {
    assert.deepEqual(await deadstones.guess(empty), [])
    assert.deepEqual(await deadstones.guess(empty, {finished: true}), [])
    assert.deepEqual(await deadstones.getFloatingStones(empty), [])
    assert.deepEqual(await deadstones.playTillEnd(empty, 1), empty)
    assert.deepEqual(await deadstones.getProbabilityMap(empty, 10), empty)
  }
})
