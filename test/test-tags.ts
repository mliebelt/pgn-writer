import { suite } from 'uvu'
import * as assert from 'uvu/assert'
import { parseGame } from '@mliebelt/pgn-parser'
import { writeGame } from '../src'

const tags = suite('Writing PGN tag values (#394)')

for (const header of [
    String.raw`[Event "World \"Rapid\" Championship"]`,
    String.raw`[Site "A\\B"]`,
    String.raw`[White "A\\\\B"]`,
    String.raw`[Black "A\\\"B\\"]`,
]) {
    tags(`round-trips ${header} without accumulating escapes`, () => {
        const game = parseGame(header + '\n\n1. e4 *')
        const written = writeGame(game)
        assert.equal(written, header + '\n[Result "*"]\n\n1. e4 *')
        const again = parseGame(written)
        assert.equal(again.tags, game.tags)
        assert.equal(writeGame(again), written)
    })
}

tags('escapes extra tags but leaves comments, dates and ratings alone', () => {
    const pgn = String.raw`[Date "2026.12.30"]
[WhiteElo "1800"]
[Annotator "A\\nB \"C\""]

1. e4 {"note" A\B}`
    const game = parseGame(pgn)
    assert.equal(writeGame(game), pgn)
    assert.equal(writeGame(game, {tags: 'no'}), String.raw`1. e4 {"note" A\B}`)
})

tags('omits the separator when all tag values are empty', () => {
    assert.equal(writeGame(parseGame('[Event ""]\n\n1. e4')), '1. e4')
})

tags('omits the separator when only parser messages are present', () => {
    const game = parseGame('1. e4')
    game.tags!.messages = []
    assert.equal(writeGame(game), '1. e4')
})

for (const [header, expected] of [
    ['[WhiteElo "-"]', '[WhiteElo "-"]'],
    ['[BlackElo "-"]', '[BlackElo "-"]'],
    ['[WhiteElo "0"]', '[WhiteElo "-"]'],
    ['[WhiteElo ""]', '[WhiteElo "-"]'],
    ['[WhiteUSCF "0"]', '[WhiteUSCF "0"]'],
    ['[BlackUSCF "-"]', '[BlackUSCF "-"]'],
    ['[PlyCount "0"]', '[PlyCount "0"]'],
    ['[Board "0"]', '[Board "0"]'],
]) {
    tags(`writes ${header} as ${expected} (#396)`, () => {
        const written = writeGame(parseGame(header + '\n\n1. e4'))
        assert.equal(written, expected + '\n\n1. e4')
        assert.equal(writeGame(parseGame(written)), written)
    })
}

tags('still skips null and undefined values (#396)', () => {
    const game = parseGame('1. e4')
    Object.assign(game.tags!, {WhiteElo: null, PlyCount: undefined})
    assert.equal(writeGame(game), '1. e4')
})

tags.run()
