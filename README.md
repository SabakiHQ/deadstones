# @sabaki/deadstones [![CI](https://github.com/SabakiHQ/deadstones/actions/workflows/ci.yml/badge.svg)](https://github.com/SabakiHQ/deadstones/actions/workflows/ci.yml)

Simple Monte Carlo algorithm to determine dead stones on a Go board.

## Installation

Use npm to install:

```
$ npm install @sabaki/deadstones
```

To use this module, require it as follows:

```js
const deadstones = require('@sabaki/deadstones')
```

ESM is also supported:

```js
import * as deadstones from '@sabaki/deadstones'
// or: import {guess, useFetch} from '@sabaki/deadstones'
```

In the browser the WASM file is loaded via `fetch` instead of the file system.
Bundle with a tool like webpack and, right after `import`/`require`, point the
loader at the `.wasm` file. Loading is lazy, so this just needs to run before
the first call:

```js
deadstones.useFetch('./path/to/deadstones_bg.wasm')
```

The file is `wasm/deadstones_bg.wasm` in this package. It is loaded once, on the
first call of any of the functions below; if that fails, the call rejects and
the next one tries again.

## Building

Make sure you have the Rust toolchain installed via `rustup`. This project uses
the native WASM target which you can acquire with:

```
$ rustup target add wasm32-unknown-unknown
```

Make sure you have [`wasm-pack`](https://wasm-bindgen.github.io/wasm-pack/), a
current Node.js LTS, and npm installed. Clone this repository and install its
dependencies with npm:

```sh
$ git clone https://github.com/SabakiHQ/deadstones
$ cd deadstones
$ npm install
```

To build WASM binaries and to start tests, use the following commands:

```
$ npm run build
$ npm test
```

## API

### Board Data

The board arrangement is represented by an array of arrays. Each of those
subarrays represent one row, all containing the same number of integers. `-1`
denotes a white stone, `1` a black stone, and `0` represents an empty vertex

#### Example

```js
;[
  [0, 0, 1, 0, -1, -1, 1, 0, 0],
  [1, 0, 1, -1, -1, 1, 1, 1, 0],
  [0, 0, 1, -1, 0, 1, -1, -1, 0],
  [1, 1, 1, -1, -1, -1, 1, -1, 0],
  [1, -1, 1, 1, -1, 1, 1, 1, 0],
  [-1, -1, -1, -1, -1, 1, 0, 0, 0],
  [0, -1, -1, 0, -1, 1, 1, 1, 1],
  [0, 0, 0, 0, 0, -1, -1, -1, 1],
  [0, 0, 0, 0, 0, 0, 0, -1, 0],
]
```

### Vertex

Board positions are represented by an array of the form `[x, y]` where `x` and
`y` are non-negative integers, zero-based coordinates of the vertex. `[0, 0]`
denotes the top left position of the board.

This module exposes four functions:

### `async deadstones.guess(data[, options])`

- `data` - [Board data](#board-data)
- `options` `<Object>` _(optional)_
  - `finished` `<boolean>` _(optional)_ - Default: `false`

    If set `true`, deadstones will assume that player areas have been completely
    surrounded, yielding better results.

  - `iterations` `<integer>` _(optional)_ - Default: `100`

    The number of random playthroughs to make. Anything that is not a positive
    number counts as `0`.

Returns an array of vertices that Sabaki thinks are dead: the stones whose
points ended up with the other color in more than half of the playthroughs.

This is a guess. In particular, stones in seki are not recognized as alive: in a
seki every move loses stones, and the random playthroughs make those moves all
the same.

### `async deadstones.getProbabilityMap(data, iterations)`

- `data` - [Board data](#board-data)
- `iterations` `<integer>` - The number of random playthroughs to make. Anything
  that is not a positive number counts as `0`.

Returns an array of arrays of the same size as `data`. Each entry is a number
between `-1` and `1` and corresponds to a vertex. A number closer to `-1` is
more likely controlled by white and a number closer to `1` is more likely
controlled by black.

### `async deadstones.playTillEnd(data, sign)`

- `data` - [Board data](#board-data)
- `sign` `-1` | `1` - White player corresponds to `-1`, black player is
  represented by `1`.

Makes random alternating moves, starting with the player determined by sign,
until only eye filling moves can be made. Then all eyes that are left will be
filled with the corresponding color. This final board arrangement data will be
returned.

### `async deadstones.getFloatingStones(data)`

- `data` - [Board data](#board-data)

A fast function that returns an array of vertices of stones that are inside
enemy territory and do not surround more than one point of territory themselves.
