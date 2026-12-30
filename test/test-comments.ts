import { suite } from 'uvu'
import * as assert from 'uvu/assert'
import { parseGame } from '@mliebelt/pgn-parser'
import { writeGame, PgnGame, PgnWriterMove } from '../src'

const comments = suite('Separate and merged comments (#387)')
const input = '{A} {B} 1. e4 {one} {[%csl Ra1]} {two [%csl Gb2]} (1. d4 {x} {y}) {before} {black} 1... e5 *'
const parsed = parseGame(input, {startRule: 'game', comments: 'separate'})
const merged = parseGame(input)
const combined = '{A B} 1. e4 {one two [%csl Ra1,Gb2]} ( 1. d4 {x y} ) {before black} e5 *'

comments('merged input stays merged in either output mode', () => {
    assert.equal(writeGame(merged, {tags: 'no'}), combined)
    assert.equal(writeGame(merged, {tags: 'no', comments: 'separate'}), combined)
})

comments('merge arrays by default, including command-only comments', () => {
    assert.equal(writeGame(parsed, {tags: 'no'}), combined)
    assert.equal(writeGame(parsed, {tags: 'no', comments: 'merged'}), combined)
})

comments('keep comments on their own moves and commands in their own blocks', () => {
    const output = writeGame(parsed, {tags: 'no', comments: 'separate'})
    assert.equal(output, '{A} {B} 1. e4 {one} {[%csl Ra1]} {two [%csl Gb2]} ( 1. d4 {x} {y} ) {before} {black} e5 *')
    const again = parseGame(output, {startRule: 'game', comments: 'separate'})
    assert.equal(again.gameComment, parsed.gameComment)
    assert.equal(again.moves[0].commentDiag, parsed.moves[0].commentDiag)
    assert.equal(again.moves[0].variations[0][0].commentDiag, parsed.moves[0].variations[0][0].commentDiag)
    assert.equal(again.moves[1].commentMove, parsed.moves[1].commentMove)
})

comments('fall back to commentAfter with no diagrams', () => {
    for (const commentDiag of [undefined, []]) {
        const move: PgnWriterMove = {...parsed.moves[0], commentDiag, variations: []}
        const game: PgnGame = {...parsed, moves: [move], gameComment: []}
        assert.equal(writeGame(game, {tags: 'no', comments: 'separate'}), '1. e4 {one} {two} *')
        assert.equal(writeGame(game, {tags: 'no'}), '1. e4 {one two} *')
    }
})

comments('match parser merging for whitespace and repeated commands', () => {
    const source = '1. e4 { one  } {  two } {[%clk 0:01:00]} {[%clk 0:02:00]} *'
    const split = parseGame(source, {startRule: 'game', comments: 'separate'})
    assert.equal(writeGame(split), writeGame(parseGame(source)))
})

comments.run()
