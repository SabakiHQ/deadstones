// Run by `npm version`: gives the crate the version package.json has just got.
const fs = require('fs')
const path = require('path')
const {version} = require('../package.json')

for (let file of ['Cargo.toml', 'Cargo.lock']) {
  let filename = path.join(__dirname, '..', file)
  let pattern = /^(name = "deadstones"\nversion = ")[^"]*"/m
  let text = fs.readFileSync(filename, 'utf8')

  if (!pattern.test(text)) throw new Error(`No version to update in ${file}`)

  fs.writeFileSync(filename, text.replace(pattern, `$1${version}"`))
}
