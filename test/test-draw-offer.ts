import { suite } from 'uvu';
import * as assert from 'uvu/assert';
import { parseGame } from '@mliebelt/pgn-parser';
import { writeGame, PgnWriterConfiguration } from '../src';

const write = (input: string, config: PgnWriterConfiguration = {}) =>
    writeGame(parseGame(input) as any, { tags: 'no', ...config });

const drawOffer = suite('Writing draw offers (#398), option drawOffer');

const samples = [
    '1. e4 e5 (=) 2. Nf3 *',
    '1. e4 (=) e5 *',
    '1. e4! (=) e5 = (=) *',
    '1. e4 e5 (=) {why now?} 2. Nf3 *',
    '1. e4 e5 (=) {text [%clk 0:05:00]} 1/2-1/2',
    '1. e4 e5 ( 1... c5 (=) 2. Nf3 (=) ) 2. Nf3 *',
    '1. e4 e5 (=) ( 1... c5 2. Nf3 ) 2. Nf3 *',
];

drawOffer('should write the draw offer after NAGs, before comments and variations', () => {
    samples.forEach((pgn) => assert.is(write(pgn), pgn));
});
drawOffer('should write the draw offer with other options', () => {
    assert.is(write('1. Nf3 $1 (=) *', { nags: 'standard', locale: 'de' }), '1. Sf3 $1 (=) *');
    const separate = parseGame('1. e4 (=) {one} {two} *', { startRule: 'game', comments: 'separate' });
    assert.is(writeGame(separate as any, { tags: 'no', comments: 'separate' }), '1. e4 (=) {one} {two} *');
});
drawOffer("should not write the draw offer with drawOffer: 'no'", () => {
    samples.forEach((pgn) => assert.is(write(pgn, { drawOffer: 'no' }), pgn.replace(/ \(=\)/g, '')));
    assert.is(write('1. e4 (=) *', { drawOffer: 'yes' }), '1. e4 (=) *');
});
drawOffer('should not write anything if there is no draw offer', () => {
    const game: any = parseGame('1. e4 e5 *');
    game.moves[0].drawOffer = false;
    assert.is(writeGame(game, { tags: 'no' }), '1. e4 e5 *');
});
drawOffer('should write the draw offer of the structure of pgn-reader', () => {
    const move = (notation: string, turn: string, rest: object) => ({ notation: { notation }, turn, nag: [], variations: [], ...rest });
    const variation = move('c5', 'b', { index: 2, prev: 0, moveNumber: 1, drawOffer: true });
    const moves = [
        move('e4', 'w', { index: 0, next: 1, moveNumber: 1 }),
        move('e5', 'b', { index: 1, prev: 0, moveNumber: 1, drawOffer: true, variations: [variation] }),
        variation,
    ];
    assert.is(writeGame({ moves } as any), '1. e4 e5 (=) ( 1... c5 (=) )');
});

drawOffer.run();
