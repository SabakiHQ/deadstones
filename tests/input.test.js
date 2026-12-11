const {test} = require('node:test')
const assert = require('node:assert/strict')
const {execFileSync} = require('node:child_process')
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

test('should only look for floating stones in a finished game', async () => {
  // Without playouts, the floating stones are all there is to find
  assert.deepEqual(
    await deadstones.guess(board, {finished: true, iterations: 0}),
    [[0, 1]],
  )
  assert.deepEqual(
    await deadstones.guess(board, {finished: false, iterations: 0}),
    [],
  )
  assert.deepEqual(await deadstones.guess(board, {iterations: 0}), [])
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

test('should make no playouts for a number of iterations that is not a count', async () => {
  let zeros = board.map((row) => row.map((_) => 0))

  // As source text, for the script below
  for (let iterations of [
    '0',
    '-1',
    '-1.5',
    'NaN',
    'null',
    "'many'",
    'Infinity',
  ]) {
    // In a process of its own: taken as an unsigned number, -1 is some four
    // billion playouts, and they don't yield
    let output = execFileSync(
      process.execPath,
      [
        '-e',
        `require('..').getProbabilityMap(${JSON.stringify(board)}, ${iterations})
          .then(map => console.log(JSON.stringify(map)))`,
      ],
      {cwd: __dirname, encoding: 'utf8', timeout: 10000},
    )

    assert.deepEqual(JSON.parse(output), zeros, iterations)
  }

  assert.deepEqual(await deadstones.guess(board, {iterations: -1}), [])
  // A numeric string is a count, and a fraction is rounded down
  for (let iterations of ['20', 20.9]) {
    let map = await deadstones.getProbabilityMap(board, iterations)
    assert.ok(
      map.flat().some((x) => x !== 0),
      String(iterations),
    )
  }
})
