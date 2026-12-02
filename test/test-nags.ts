import { suite } from 'uvu';
import * as assert from 'uvu/assert';
import { parseGame } from "@mliebelt/pgn-parser";
import { writeGame, ConfigurationNagsValues } from "../src";
import { NAG_SYMBOLS } from "../src/nags";

const write = (input: string, nags?: ConfigurationNagsValues) =>
    writeGame(parseGame(input) as any, { tags: "no", ...(nags ? { nags } : {}) });
const nagsOf = (pgn: string) => (parseGame(pgn) as any).moves.map((m: any) => m.nag);

const nagsSuite = suite('Writing NAGs (#365), option nags');

nagsSuite('should write the symbols of Lichess by default', () => {
    assert.equal(write('1. e4 $1 $14 e5 $4 *'), '1. e4! ⩲ e5?? *');
    assert.equal(write('1. e4 $1 $14 e5 $4 *', 'lichess'), '1. e4! ⩲ e5?? *');
});
nagsSuite('should write only the move suffix annotations as symbols with nags: core', () => {
    assert.equal(write('1. e4 $1 $14 e5 $4 $146 *', 'core'), '1. e4! $14 e5?? $146 *');
});
nagsSuite('should write all symbols the parser knows with nags: all', () => {
    assert.equal(write('1. e4 $141 e5 $144 2. Nf3 $145 *', 'all'), '1. e4 ∇ e5 == 2. Nf3 RR *');
    assert.equal(write('1. e4 $141 e5 $144 2. Nf3 $145 *', 'lichess'), '1. e4 $141 e5 $144 2. Nf3 $145 *');
});
nagsSuite('should write always $<number> with nags: standard, separated by a space', () => {
    assert.equal(write('1. e4 $1 $14 e5 $4 *', 'standard'), '1. e4 $1 $14 e5 $4 *');
    assert.equal(write('1. e4! ± e5?! *', 'standard'), '1. e4 $1 $16 e5 $6 *');
});
nagsSuite('should separate all glyphs that are not a suffix annotation by a space (e4+- would be a check)', () => {
    assert.equal(write('1. e4 $18 e5 $19 2. Nf3 $13 *'), '1. e4 +- e5 -+ 2. Nf3 ∞ *');
    assert.equal(write('1. e4 $146 e5 $16 *'), '1. e4 N e5 ± *');
});
nagsSuite('should write only the first NAG as suffix annotation, the others as number', () => {
    assert.equal(write('1. e4 $1 $2 e5 *'), '1. e4! $2 e5 *');
    assert.equal(write('1. e4 $16 $1 e5 *'), '1. e4 ± $1 e5 *');
    assert.equal(write('1. e4 $6 $138 e5 *'), '1. e4?! ⊕ e5 *');
});
nagsSuite('should keep $<number> for the NAG that has the same glyph as the NAG of the other color', () => {
    assert.equal(write('1. e4 $22 e5 $23 2. Nf3 $36 Nc6 $37 *'), '1. e4 ⨀ e5 $23 2. Nf3 ↑ Nc6 $37 *');
});
nagsSuite('should keep $<number> for NAGs without symbol', () => {
    assert.equal(write('1. e4 $0 $8 $255 e5 *'), '1. e4 $0 $8 $255 e5 *');
});
nagsSuite('should space NAGs correctly before comments and variations', () => {
    assert.equal(write('1. e4 $1 {c} e5 $16 {d} (1... c5 $14) 2. Nf3 *'), '1. e4! {c} e5 ± {d} ( 1... c5 ⩲ ) 2. Nf3 *');
    assert.equal(write('1. e4 $16 {c} *', 'standard'), '1. e4 $16 {c} *');
});
nagsSuite('should write no NAG if there is none', () => {
    assert.equal(write('1. e4 e5 *'), '1. e4 e5 *');
});

// The symbols written must be read as the same NAG again, for each setting and each NAG.
const modes: ConfigurationNagsValues[] = ['lichess', 'core', 'all', 'standard'];
modes.forEach(mode => {
    nagsSuite(`should read the same NAGs after writing every NAG from 0 to 255 (nags: ${mode})`, () => {
        for (let n = 0; n <= 255; n++) {
            const second = n === 1 ? 2 : 1;
            const input = `1. e4 $${n} e5 $${n} $${second} 2. Nf3 $${n} {c} Nc6 $${n} ( 2... d6 $${n} ) *`;
            const written = write(input, mode);
            assert.equal(nagsOf(written), nagsOf(input), `NAG ${n}: ${written}`);
        }
    });
    nagsSuite(`should read the same NAGs after writing combinations of NAGs (nags: ${mode})`, () => {
        const nums = [1, 2, 6, 7, 10, 14, 16, 18, 19, 22, 23, 36, 44, 138, 146, 220];
        nums.forEach(a => nums.forEach(b => {
            const input = `1. e4 $${a} $${b} e5 *`;
            const written = write(input, mode);
            assert.equal(nagsOf(written), nagsOf(input), `${a} ${b}: ${written}`);
        }));
    });
});
nagsSuite('should have only symbols that the parser reads as the NAG of the table', () => {
    modes.forEach(mode => {
        Object.entries(NAG_SYMBOLS[mode]).forEach(([num, symbol]) => {
            assert.equal(nagsOf(`1. e4 ${symbol} e5 *`)[0], ['$' + num], `${mode}: ${symbol}`);
        });
    });
});

nagsSuite.run();
