![GitHub Workflow Status](https://github.com/mliebelt/pgn-writer/actions/workflows/nodejs.yml/badge.svg)
![GitHub package.json version](https://img.shields.io/github/package-json/v/mliebelt/pgn-writer?color=33aa33&label=Version&logo=npm)
![npm](https://img.shields.io/npm/dm/@mliebelt/pgn-writer?label=Downloads&logo=npm)
![GitHub](https://img.shields.io/github/license/mliebelt/pgn-writer?label=License)

# In a nutshell ...

Provides base functionality (implemented in Javascript) to write PGN to a string. The input is the parse tree produced by pgn-parser (the writer numbers the moves itself if the PGN had no move numbers). The structure used by pgn-reader (all moves in one list, linked by `index` and `next`) is accepted as well.

# Goals

* Implement the part of `modules/pgn-reader/src/pgn.js`, there `write_pgn`.
* Provide a configuration that allows different output formats / options.
* Allow to be used to do the following scenario
  1. Import a huge collection of PGN games (one file).
  1. Write info/warning/error messages on reading (not part of this library).
  1. Export those games (or a subset of it) in a standard format: This is what is provided by this library.
  1. Allow variants in writing: strip tags; strip variants; strip kind of comments (arrows and circles, time comments, ...); strip NAGs; use a different language for export (by giving the locale)
  
See the [annotated spec](https://github.com/mliebelt/pgn-spec-commented/blob/main/annotated/export.md) that should be sufficient for guiding the implementation.
    
# Usage

The following is pseudo-code, the interface is not defined completely and will change in the future. But I moved the source to typescript, and have added type annotations where necessary. Look at the annotations `PgnGame` and `PgnWriterConfiguation` which are currently the only arguments to the main function. The function `getGame(<index>)` of pgn-reader not yet exists, but will be added in the next version.

```
import {PgnReader} from '@mliebelt/pgn-reader'
import {writeGame} from '@mliebelt/pgn-writer'

let game = new PgnReader({ pgn: '1. e4 *', ... }).getGame(0)
let resultPGN = writeGame(game, { config2: 'param', ... })
```

## Configuration

### `tags`

All tags are written by default. Use `'no'` to omit them. The values `'7r'` and `'known'` are accepted by the type, but not implemented yet: they write all tags, like `'all'`.

### `notation`

Use `'long'` to write moves like `Ng1-f3`. This needs the fields `from` and `to` in each move, which only `pgn-reader` sets. For the parse tree of `pgn-parser` the short notation is written instead, without a warning.

### `comments`

The default, `'merged'`, writes adjacent comments as a single block.
Use `'separate'` when reading **and** writing to preserve each block, including
its commands. For example, with `@mliebelt/pgn-parser` 1.6.0 or newer:

```ts
const game = parseGame('1. e4 {one} {two [%csl Ra1]} *', {
    startRule: 'game', comments: 'separate'
})
writeGame(game, {tags: 'no'})                       // 1. e4 {one two [%csl Ra1]} *
writeGame(game, {tags: 'no', comments: 'separate'}) // 1. e4 {one} {two [%csl Ra1]} *
```

This applies to game comments and comments before and after moves, including
variations. Comments already merged by the reader cannot be split again.
As in the parser, merging repeated clock commands joins their values with a
space. Use `'separate'` to keep individual clock values.

### `nags`: how NAGs are written

| Value | Written as symbol | Everything else |
|---|---|---|
| `lichess` (default) | the glyphs of the NAG palette of Lichess / pgn-viewer: `! ? !! ?? !? ?!`, `□ = ∞ ⩲ ⩱ ± ∓ +- -+`, `⨀ ⟳ ↑ → =∞ ⇆ ⊕ ∆`, `N` | `$<number>` |
| `core` | only the move suffix annotations `! ? !! ?? !? ?!` (`$1` - `$6`) | `$<number>` |
| `all` | all NAGs that `pgn-parser` reads as symbols (additionally `○ ∇ ⌓ <= == RR ⇔ ⇗ ⊞ ⟫ ⟪ ✕ ⊥`) | `$<number>` |
| `standard` | none | `$<number>` (the export format of the PGN specification) |

Rules (the same for all values):

* A move suffix annotation (`$1` - `$6`) is attached directly to the move (`e4!`), but only if it is the first NAG of the move. Only one can be written this way, the others are written as `$<number>`.
* Every other NAG is separated by one space: `e4! ⩲`, `e4 $14`, `e4 ± $1`. A glyph directly behind the move could be read as a check sign (`e4+-`).
* A symbol is only used if `pgn-parser` reads it as the same NAG again. Glyphs of the Black variants (`$23` has the same glyph `⨀` as `$22`) are not used, so `$22` is written as `⨀`, but `$23` stays `$23`.
* The result is read by `pgn-parser` as the same NAGs for all values (tested for all numbers from 0 to 255).

```
writeGame(game)                       // 1. e4! ⩲ e5?? *
writeGame(game, { nags: 'core' })     // 1. e4! $14 e5?? *
writeGame(game, { nags: 'standard' }) // 1. e4 $1 $14 e5 $4 *
```

### `drawOffer`

`pgn-parser` reads a draw offer `(=)` and sets `drawOffer: true` on the move. It is written again after the move and its NAGs, before the comment, because `pgn-parser` reads it only there. `(=)` is the notation of the FIDE Laws of Chess, but not valid PGN, so other programs may not read it. Use `'no'` to omit it.

```ts
writeGame(game, { tags: 'no' })                  // 1. e4 e5 (=) {why now?} 2. Nf3 *
writeGame(game, { tags: 'no', drawOffer: 'no' }) // 1. e4 e5 {why now?} 2. Nf3 *
```

### `locale`: target language for piece letters

Sets the language used for piece letters (`K`, `Q`, `R`, `B`, `N`) in move notation (default `'en'`). Supported locales: `cs`, `da`, `de`, `en`, `es`, `et`, `fi`, `fr`, `hu`, `is`, `it`, `nb`, `nl`, `no`, `pl`, `pt`, `ro`, `sv`.

```ts
writeGame(game, { tags: 'no', locale: 'de' }) // 1. e4 e5 2. Sf3 Sc6 3. Lb5 *
```

* Region subtags and casing are normalized: `de-DE`, `fr_FR` and `DE` work as well.
* For an unknown locale, `writeGame` falls back to English without a warning. Use `isSupportedLocale(locale)` to check it first. The CLI reports an error instead.
* Standard PGN uses the English piece letters. Translated output is meant for people to read: `pgn-parser` cannot read it back (see [pgn-parser#112](https://github.com/mliebelt/pgn-parser/issues/112)), and other programs may fail as well.

## CLI

`pgn-writer` converts PGN JSON (single game or array of games, e.g. from `@mliebelt/pgn-parser`) back to PGN:

```bash
pgn-parser game.pgn | pgn-writer --locale de
pgn-writer -l fr game.json
```

See `pgn-writer --help` for all options. `--notation long` has no effect on the output of `pgn-parser` (see [`notation`](#notation)).
