import { suite } from 'uvu';
import * as assert from 'uvu/assert';
import * as fs from 'fs';
import { parseGame } from '@mliebelt/pgn-parser';
import {
    LOCALE_PIECES,
    PgnGame,
    SUPPORTED_LOCALES,
    SupportedLocales,
    getPieceLetters,
    isSupportedLocale,
    translateNotation,
    writeGame,
} from '../src';

const writeLocale = (pgn: string, locale?: string, extra: Record<string, any> = {}) =>
    writeGame(parseGame(pgn), { tags: 'no', ...(locale ? { locale } : {}), ...extra });

const i18nSuite = suite('Writing PGN in different languages (#4), option locale');

i18nSuite('should keep English piece letters by default and for locale "en"', () => {
    const pgn = '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 O-O 8. c3 d5 9. exd5 Nxd5 10. Qe2 Kg7 *';
    const expected = '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 O-O 8. c3 d5 9. exd5 Nxd5 10. Qe2 Kg7 *';
    assert.equal(writeLocale(pgn), expected);
    assert.equal(writeLocale(pgn, 'en'), expected);
});

const samplePgn = '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. O-O Qe7 5. Re1 Kd8 6. e8=Q+ *';

const expectedByLocale: Record<SupportedLocales, string> = {
    cs: '1. e4 e5 2. Jf3 Jc6 3. Sb5 a6 4. O-O De7 5. Ve1 Kd8 6. e8=D+ *',
    da: '1. e4 e5 2. Sf3 Sc6 3. Lb5 a6 4. O-O De7 5. Te1 Kd8 6. e8=D+ *',
    de: '1. e4 e5 2. Sf3 Sc6 3. Lb5 a6 4. O-O De7 5. Te1 Kd8 6. e8=D+ *',
    en: '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. O-O Qe7 5. Re1 Kd8 6. e8=Q+ *',
    es: '1. e4 e5 2. Cf3 Cc6 3. Ab5 a6 4. O-O De7 5. Te1 Rd8 6. e8=D+ *',
    et: '1. e4 e5 2. Rf3 Rc6 3. Ob5 a6 4. O-O Le7 5. Ve1 Kd8 6. e8=L+ *',
    fi: '1. e4 e5 2. Rf3 Rc6 3. Lb5 a6 4. O-O De7 5. Te1 Kd8 6. e8=D+ *',
    fr: '1. e4 e5 2. Cf3 Cc6 3. Fb5 a6 4. O-O De7 5. Te1 Rd8 6. e8=D+ *',
    hu: '1. e4 e5 2. Hf3 Hc6 3. Fb5 a6 4. O-O Ve7 5. Be1 Kd8 6. e8=V+ *',
    is: '1. e4 e5 2. Rf3 Rc6 3. Bb5 a6 4. O-O De7 5. He1 Kd8 6. e8=D+ *',
    it: '1. e4 e5 2. Cf3 Cc6 3. Ab5 a6 4. O-O De7 5. Te1 Rd8 6. e8=D+ *',
    nb: '1. e4 e5 2. Sf3 Sc6 3. Lb5 a6 4. O-O De7 5. Te1 Kd8 6. e8=D+ *',
    nl: '1. e4 e5 2. Pf3 Pc6 3. Lb5 a6 4. O-O De7 5. Te1 Kd8 6. e8=D+ *',
    no: '1. e4 e5 2. Sf3 Sc6 3. Lb5 a6 4. O-O De7 5. Te1 Kd8 6. e8=D+ *',
    pl: '1. e4 e5 2. Sf3 Sc6 3. Gb5 a6 4. O-O He7 5. We1 Kd8 6. e8=H+ *',
    pt: '1. e4 e5 2. Cf3 Cc6 3. Bb5 a6 4. O-O De7 5. Te1 Rd8 6. e8=D+ *',
    ro: '1. e4 e5 2. Cf3 Cc6 3. Nb5 a6 4. O-O De7 5. Te1 Rd8 6. e8=D+ *',
    sv: '1. e4 e5 2. Sf3 Sc6 3. Lb5 a6 4. O-O De7 5. Te1 Kd8 6. e8=D+ *',
};

SUPPORTED_LOCALES.forEach((locale) => {
    i18nSuite(`should translate pieces for locale "${locale}"`, () => {
        assert.equal(writeLocale(samplePgn, locale), expectedByLocale[locale]);
    });
});

i18nSuite('should not cascade substitutions when target letters overlap with English piece letters (e.g. ro: B->N, N->C)', () => {
    assert.equal(
        writeLocale('1. Bg5 Nf6 2. Nxe5 Bxf7+ 3. e8=B d1=N *', 'ro'),
        '1. Ng5 Cf6 2. Cxe5 Nxf7+ 3. e8=N d1=C *'
    );
});

i18nSuite('should translate promotions, disambiguations, captures, drops, and preserve castling and null moves', () => {
    assert.equal(
        writeLocale('1. Nbd2 Q1a3 2. dxe8=N# O-O-O+ 3. P@e4 N@f3 4. -- *', 'de'),
        '1. Sbd2 D1a3 2. dxe8=S# O-O-O+ 3. P@e4 S@f3 4. Z0 *'
    );
});

i18nSuite('should normalize region subtags and casing and fall back to English for unknown locales', () => {
    assert.equal(writeLocale('1. Nf3 Bb5 *', 'DE'), '1. Sf3 Lb5 *');
    assert.equal(writeLocale('1. Nf3 Bb5 *', 'de-DE'), '1. Sf3 Lb5 *');
    assert.equal(writeLocale('1. Nf3 Bb5 *', 'fr_FR'), '1. Cf3 Fb5 *');
    assert.equal(writeLocale('1. Nf3 Bb5 *', 'zz'), '1. Nf3 Bb5 *');
    assert.is(isSupportedLocale('de-DE'), true);
    assert.is(isSupportedLocale('zz'), false);
    assert.equal(getPieceLetters('zz'), LOCALE_PIECES.en);
    assert.equal(translateNotation('Nf3', 'en'), 'Nf3');
});

i18nSuite('should translate piece letters in variations without modifying tags, comments, commands, or NAGs', () => {
    const pgn = '[White "Knight"]\n[FEN "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1"]\n\n' +
        '1... Nc6! {good [%csl Gd4] [%cal Ge2e4]} 2. Nf3 $146 (2. Bc4 Nf6) *';
    assert.equal(
        writeGame(parseGame(pgn), { locale: 'de' }),
        '[White "Knight"]\n[Result "*"]\n[FEN "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1"]\n\n' +
        '1... Sc6! {good [%csl Gd4] [%cal Ge2e4]} 2. Sf3 N ( 2. Lc4 Sf6 ) *'
    );
});

i18nSuite('should translate piece letters in long notation for pgn-reader structure and parse tree fallback', () => {
    const fixtures = JSON.parse(fs.readFileSync(__dirname + '/fixtures/reader-structure.json', 'utf8'));
    assert.equal(
        writeGame(fixtures.variations.game, { tags: 'no', notation: 'long', locale: 'de' }),
        '1. e2-e4 e7-e5 ( 1... c7-c5 2. Sg1-f3 ( 2. c2-c3 d7-d5 ) d7-d6 ) 2. Sg1-f3 Sb8-c6 ( 2... Sg8-f6 3. Sf3xe5 ) 3. Lf1-b5 a7-a6 1-0'
    );
    assert.equal(
        writeLocale('1. e4 e5 2. Nf3 Nc6 *', 'fr', { notation: 'long' }),
        '1. e4 e5 2. Cf3 Cc6 *'
    );
});

i18nSuite('should translate piece letters when move.notation.notation is empty and computed from fields', () => {
    const game: PgnGame = {
        moves: [
            {
                drawOffer: false,
                moveNumber: 1,
                turn: 'w',
                variations: [],
                nag: [],
                commentDiag: {},
                notation: {
                    fig: 'N',
                    col: 'f',
                    row: '3',
                    promotion: null,
                    notation: '',
                },
            },
            {
                drawOffer: false,
                moveNumber: 1,
                turn: 'b',
                variations: [],
                nag: [],
                commentDiag: {},
                notation: {
                    fig: null,
                    col: 'e',
                    row: '1',
                    promotion: '=Q',
                    check: '+',
                    notation: '',
                },
            },
        ],
    };
    assert.equal(writeGame(game, { locale: 'de' }), '1. Sf3 e1=D+');
});

i18nSuite.run();
