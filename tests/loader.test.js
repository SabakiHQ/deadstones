const {test} = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const http = require('node:http')
const path = require('node:path')
const data = require('./data')

const wasmPath = path.join(__dirname, '..', 'wasm', 'deadstones_bg.wasm')

// The loader keeps what it has loaded, so every test gets a copy of the
// module that hasn't loaded anything yet.
function load() {
  for (let file of ['main.js', 'wasm.js']) {
    delete require.cache[require.resolve(`../js/${file}`)]
  }

  return require('..')
}

function countInstantiations(t) {
  let counter = {count: 0}

  for (let name of ['instantiate', 'instantiateStreaming']) {
    let original = WebAssembly[name]

    WebAssembly[name] = function (...args) {
      counter.count++
      return original.apply(this, args)
    }

    t.after(() => (WebAssembly[name] = original))
  }

  return counter
}

// Serves the wasm file under /wasm and /plain (the latter with a content
// type that streaming compilation refuses), something that is no wasm under
// /broken, and nothing else.
async function serve(t) {
  let server = http.createServer((request, response) => {
    let types = {'/wasm': 'application/wasm', '/plain': 'text/plain'}

    if (request.url === '/broken') {
      response.writeHead(200, {'Content-Type': 'application/wasm'})
      response.end('not wasm')
    } else if (types[request.url] == null) {
      response.writeHead(404, {'Content-Type': 'text/html'})
      response.end('<h1>Not Found</h1>')
    } else {
      response.writeHead(200, {'Content-Type': types[request.url]})
      response.end(fs.readFileSync(wasmPath))
    }
  })

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(() => server.close())

  return `http://127.0.0.1:${server.address().port}`
}

test('should load the wasm once, however many calls come first', async (t) => {
  let counter = countInstantiations(t)
  let deadstones = load()

  let [dead, floating] = await Promise.all([
    deadstones.guess(data.finished, {finished: true}),
    deadstones.getFloatingStones(data.finished),
    deadstones.playTillEnd(data.finished, 1),
    deadstones.getProbabilityMap(data.finished, 2),
  ])

  await deadstones.guess(data.unfinished)

  assert.equal(counter.count, 1)
  assert.ok(dead.length >= floating.length && floating.length > 0)
})

test('should load the wasm from the path given to useFetch', async (t) => {
  let url = await serve(t)

  for (let file of ['/wasm', '/plain']) {
    let counter = countInstantiations(t)
    let deadstones = load()

    assert.equal(deadstones.useFetch(url + file), deadstones)
    assert.deepEqual(await deadstones.getFloatingStones(data.unfinished), [
      [0, 1],
    ])
    assert.ok(counter.count >= 1)
  }
})

test('should say so if the wasm cannot be fetched, and try again next time', async (t) => {
  let url = await serve(t)
  let deadstones = load().useFetch(url + '/missing')

  await assert.rejects(deadstones.guess(data.unfinished), (err) => {
    assert.ok(err.message.includes('404'), err.message)
    assert.ok(err.message.includes(url + '/missing'), err.message)
    return true
  })

  deadstones.useFetch(url + '/wasm')

  assert.deepEqual(await deadstones.getFloatingStones(data.unfinished), [
    [0, 1],
  ])
})

test('should report what is wrong with a file that is not wasm', async (t) => {
  let url = await serve(t)
  let deadstones = load().useFetch(url + '/broken')

  await assert.rejects(
    deadstones.guess(data.unfinished),
    WebAssembly.CompileError,
  )
})
