const {test} = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

// js/wasm.js is written by hand after the glue that wasm-pack generates into
// wasm/deadstones.js, which is not shipped. The two have to agree on how the
// module is set up, and that changes between versions of wasm-bindgen.

const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8')

// The body of the first function of that name, without whitespace and
// semicolons
function getBody(source, name) {
  let start = source.indexOf('{', source.indexOf(name))
  let depth = 0

  for (let i = start; i < source.length; i++) {
    if (source[i] === '{') depth++
    if (source[i] === '}' && --depth === 0) {
      return source.slice(start + 1, i).replace(/[\s;]/g, '')
    }
  }
}

test('the loader should set up the externref table like the generated glue', () => {
  let name = '__wbindgen_init_externref_table'
  let generated = getBody(read('wasm/deadstones.js'), name)

  assert.ok(generated.includes('table.set('), generated)
  assert.equal(getBody(read('js/wasm.js'), name), generated)
})

test('the loader should provide every import of the wasm, and no other', () => {
  let module = new WebAssembly.Module(
    fs.readFileSync(path.join(__dirname, '..', 'wasm', 'deadstones_bg.wasm')),
  )

  assert.deepEqual(
    WebAssembly.Module.imports(module).map((x) => `${x.module} ${x.name}`),
    ['./deadstones_bg.js __wbindgen_init_externref_table'],
  )
})
