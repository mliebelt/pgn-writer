# Change Log

All notable changes to this project will be documented in this file.
This project adheres to [Semantic Versioning](http://semver.org/).

The entries for the versions up to 1.0.5 were written later from the history of the repository.

## Not released

### Changed

### Fixed

## [1.3.0](https://www.npmjs.com/package/@mliebelt/pgn-writer/v/1.3.0) 26-12-31

### Changed

* [#4](https://github.com/mliebelt/pgn-writer/issues/4) Support `locale` configuration option to translate piece letters into target languages (`cs`, `da`, `de`, `en`, `es`, `et`, `fi`, `fr`, `hu`, `is`, `it`, `nb`, `nl`, `no`, `pl`, `pt`, `ro`, `sv`) and add the `pgn-writer` CLI script with `--locale` / `-l` (thanks to CCMKCCMK)
* [#392](https://github.com/mliebelt/pgn-writer/issues/392) The CLI option `--tags` offers only `no` and `all`, the modes that are implemented. Document the limits of `tags`, `notation: 'long'` and `locale`.
* [#387](https://github.com/mliebelt/pgn-writer/issues/387) Accept separate comment arrays from `pgn-parser` 1.6.0. Use `comments: 'separate'` to preserve comment blocks or keep the default `'merged'` output (thanks to lixiang-coder)
* [#398](https://github.com/mliebelt/pgn-writer/issues/398) Write draw offers as `(=)`, they were lost before. Use the new option `drawOffer: 'no'` (CLI: `--draw-offer no`) to omit them, because `(=)` is not valid PGN.
* Update to `pgn-types` 1.0.5, and to `pgn-parser` 1.7.0 for the tests.

### Fixed

* [#394](https://github.com/mliebelt/pgn-writer/issues/394) Escape double quotes and backslashes in tag values. Omit the blank line before the moves when no tags are written (thanks to AmberTwideite)
* [#396](https://github.com/mliebelt/pgn-writer/issues/396) Tags with the value `0` are not lost any more. `WhiteElo` and `BlackElo` are written as `-` (unrated player), other tags as `0`.

## [1.2.0](https://www.npmjs.com/package/@mliebelt/pgn-writer/v/1.2.0) 26-12-02

### Changed

* [#365](https://github.com/mliebelt/pgn-writer/issues/365) **Output of NAGs changed**: new option `nags` (`lichess` (default), `core`, `all`, `standard`). By default the NAGs are written as symbols as Lichess and pgn-viewer show them (`e4!`, `e5 ±`), with `nags: 'standard'` always as `$<number>`. A move suffix annotation (`$1` - `$6`) is attached to the move (only the first NAG), every other NAG is separated by one space (before: `e4$1$14`, now `e4! ⩲` or `e4 $1 $14`). A symbol is only written if `pgn-parser` (1.5.0) reads it as the same NAG again. Details in the README.
* Update to `pgn-parser` 1.5.0 (reads more NAG glyphs, `↑` / `→` fixed).
* Commands inside a comment (`[%csl]`, `[%cal]`, `[%clk]`, `[%egt]`, `[%emt]`, `[%mct]`, `[%eval]` and unknown ones the parser keeps) are written together with the text as **one** comment, separated by a space: `{good [%csl Gd4] [%cal Ge2e4]}` (was `{good} {[%csl Gd4][%cal Ge2e4]}`). The text is `commentAfter`, then come the commands in a fixed order (`eval` before `clk`, as Lichess writes them). A whole-number `eval` is written with one decimal (`[%eval 0.0]`, not `[%eval 0]`).

### Fixed

* [#366](https://github.com/mliebelt/pgn-writer/issues/366) Commands in comments: no empty `[%csl ]` / `[%cal ]` any more, `[%clk]`, `[%eval]`, `[%emt]` and the other commands are not lost, a game comment keeps its commands

## [1.1.0](https://www.npmjs.com/package/@mliebelt/pgn-writer/v/1.1.0) 26-11-30

### Changed

* [#362](https://github.com/mliebelt/pgn-writer/issues/362) The writer writes the parse tree of `pgn-parser` directly (including nested variations). The structure of `pgn-reader` (all moves in one list, linked by `index` and `next`) is still accepted, with identical output as before. There is no dependency on `pgn-reader` any more (not even for the tests, now `pgn-parser`), this resolves the circular dependency of the two packages (the dev dependency left over from [#6](https://github.com/mliebelt/pgn-writer/issues/6)). Also solves the root cause of [#252](https://github.com/mliebelt/pgn-writer/issues/252).
* Moves without a move number (the parser sets it only if it is in the PGN) are numbered by the writer. The start is the number of the first move, else the full move number of the tag `FEN`, else 1.
* The long notation needs `from` and `to` (only set by `pgn-reader`), for a parse tree the short notation is written.
* New type `PgnWriterMove` (`PgnMove` of `pgn-types` or `PgnReaderMove`), `PgnGame.moves` and `PgnGame.tags` accept the result of `parseGame` without cast. All former exports are kept.
* [#99](https://github.com/mliebelt/pgn-writer/issues/99) Migrated the tests from mocha/chai to uvu
* [#296](https://github.com/mliebelt/pgn-writer/issues/296) Migrated to Typescript 6
* Dependency updates

### Fixed

* [#356](https://github.com/mliebelt/pgn-writer/issues/356) `LICENSE` and the built files in `lib` are included in the npm package

## [1.0.5](https://www.npmjs.com/package/@mliebelt/pgn-writer/v/1.0.5) 23-05-20

Republished, no changes.

## [1.0.4](https://www.npmjs.com/package/@mliebelt/pgn-writer/v/1.0.4) 23-05-20

### Changed

* Use the notation of the move if available for writing the SAN

### Fixed

## [1.0.3](https://www.npmjs.com/package/@mliebelt/pgn-writer/v/1.0.3) 23-05-10

### Changed

* [#30](https://github.com/mliebelt/pgn-writer/issues/30) Writes the tags as they were read

### Fixed

## [1.0.2](https://www.npmjs.com/package/@mliebelt/pgn-writer/v/1.0.2) 23-01-28

### Changed

* [#9](https://github.com/mliebelt/pgn-writer/issues/9) Allow long notation (`notation: "long"`), the default is the short notation

### Fixed

## [1.0.1](https://www.npmjs.com/package/@mliebelt/pgn-writer/v/1.0.1) 23-01-28

### Changed

* Use the types of `pgn-types`

### Fixed

## [1.0.0](https://www.npmjs.com/package/@mliebelt/pgn-writer/v/1.0.0) 23-01-25

### Changed

* [#5](https://github.com/mliebelt/pgn-writer/issues/5) Migrated to Typescript
* [#6](https://github.com/mliebelt/pgn-writer/issues/6) Dependency turned around: the writer works with the data structure of `pgn-reader` without using its functions, so `pgn-reader` can use the writer. First version that can be used in `pgn-reader`

### Fixed

## 0.9.0

First published version.
