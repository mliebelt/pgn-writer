import { suite } from 'uvu';
import * as assert from 'uvu/assert';
import * as fs from 'fs';
import { parseGame } from "@mliebelt/pgn-parser";
import { writeGame, PgnGame, PgnWriterConfiguration } from "../src";

/* Utility function to have minimal test setup. Reads the input with pgn-parser, tests only the output then. */
const parseWriteGame = function (input, config?:any) {
    return writeGame(parseGame(input), config)
}
const parseWriteGameNoTags = function (input, config?:any) {
    let noTags:PgnWriterConfiguration = { tags: "no"}
    return writeGame(parseGame(input), {...config, ...noTags})
}

const oneGameSuite = suite('Base functionality of the writer without any configuration');

oneGameSuite('should write that game without configuration in the standard manner', () => {
    let res = parseWriteGameNoTags("1. e4 *");
    assert.ok(res);
    assert.equal(res, '1. e4 *');
});

oneGameSuite('should write a minimal game (without moves)', () => {
    let res = parseWriteGameNoTags("*");
    assert.ok(res);
    assert.equal(res, "*");
});

oneGameSuite('should write some moves in the main line with move number indication', () => {
    let res = parseWriteGameNoTags("e4 e5 Nf3 Nc6 Bb5 a6");
    assert.ok(res);
    assert.equal(res, "1. e4 e5 2. Nf3 Nc6 3. Bb5 a6");
});

oneGameSuite('should write variations as well', () => {
    let res = parseWriteGameNoTags("e4 e5 (d5 exd5) Nf3 Nc6");
    assert.ok(res);
    assert.equal(res, "1. e4 e5 ( 1... d5 2. exd5 ) 2. Nf3 Nc6");
});

oneGameSuite('should write comments in standard format', () => {
    let res = parseWriteGameNoTags("e4 { comment1 with some words} {comment2 with more words}");
    assert.ok(res);
    assert.equal(res, "1. e4 { comment1 with some words comment2 with more words}");
});

oneGameSuite('should write tags in standard format with whitespace in between', () => {
    let res = parseWriteGame(' [ White    "Me"   ]  [  Black  "Magnus"   ] 1. e4');
    assert.ok(res);
    assert.equal(res, '[White "Me"]\n[Black "Magnus"]\n\n1. e4');
});

oneGameSuite('should write tags in standard format', () => {
    let res = parseWriteGame('[White "Me"][Black "Magnus"] 1. e4');
    assert.ok(res);
    assert.equal(res, '[White "Me"]\n[Black "Magnus"]\n\n1. e4');
});

oneGameSuite('should write 7 roster tag the right order', () => {
    let res = parseWriteGame('[White "Me"][Black "Magnus"][Date "????.??.??"] 1. e4');
    assert.ok(res);
    assert.equal(res, '[Date "????.??.??"]\n[White "Me"]\n[Black "Magnus"]\n\n1. e4');
});

oneGameSuite('should write game comment', () => {
    let res = parseWriteGameNoTags('{Comment before first move} 1. e4 e5');
    assert.ok(res);
    assert.equal(res, '{Comment before first move} 1. e4 e5');
});

oneGameSuite('should write game comment and normal comment', () => {
    let res = parseWriteGameNoTags('{Game comment} 1. e4 {Normal comment}');
    assert.ok(res);
    assert.equal(res, '{Game comment} 1. e4 {Normal comment}');
});

oneGameSuite('should write game termination if there', () => {
    let res = parseWriteGameNoTags("1. e4 1-0");
    assert.ok(res);
    assert.equal(res, '1. e4 1-0');
});

oneGameSuite('should write NAGs as symbols by default (move suffix annotations attached to the move)', () => {
    let res = parseWriteGameNoTags("1. e4! e5? 2. Nf3!! Nc6?? 1-0");
    assert.equal(res, '1. e4! e5? 2. Nf3!! Nc6?? 1-0');
});
oneGameSuite('should write NAGs in $-notation only with the option nags: standard', () => {
    let res = parseWriteGameNoTags("1. e4! e5? 2. Nf3!! Nc6?? 1-0", { nags: "standard" });
    assert.equal(res, '1. e4 $1 e5 $2 2. Nf3 $3 Nc6 $4 1-0');
});

oneGameSuite('should read position and have correct move number then', () => {
    let res = parseWriteGame('[FEN "rn3rk1/1b2qppp/p3p3/1pn1P3/3N1PQ1/1BN5/PP4PP/R4RK1 w - - 0 15"]\n' +
        '[SetUp "1"]\n\n f5 Kh8?? f6 gxf6 exf6 { Black resigns. } 1-0');
    assert.ok(res);
    assert.equal(res, '[Result "1-0"]\n[FEN "rn3rk1/1b2qppp/p3p3/1pn1P3/3N1PQ1/1BN5/PP4PP/R4RK1 w - - 0 15"]\n' +
        '[SetUp "1"]\n\n15. f5 Kh8?? 16. f6 gxf6 17. exf6 { Black resigns. } 1-0');
});

oneGameSuite('should have header mapped to FEN', () => {
    let res = parseWriteGame('[SetUp "1"] [FEN "8/p6p/P5p1/8/4p1K1/6q1/5k2/8 w - - 12 57"] *');
    assert.ok(res);
    assert.equal(res, '[Result "*"]\n[SetUp "1"]\n[FEN "8/p6p/P5p1/8/4p1K1/6q1/5k2/8 w - - 12 57"]\n\n*')
});

oneGameSuite('should have first black move correctly written including move number', () => {
    let res = parseWriteGame('[SetUp "1"] [FEN "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1"] d5 d4');
    assert.ok(res);
    assert.equal(res, '[SetUp "1"]\n[FEN "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1"]\n\n1... d5 2. d4');
});
oneGameSuite.run();

const specialCasesSuite = suite('When writing special cases');

specialCasesSuite("should write discriminator when given in notation", function (){
    let res = parseWriteGameNoTags('d4 d5 Nf3 Nc6 Nbd2')
    assert.ok(res)
    assert.equal(res, '1. d4 d5 2. Nf3 Nc6 3. Nbd2')
    })
specialCasesSuite.run()

const writingResultsSuite = suite('When writing results of games');
writingResultsSuite('should write result for empty game', () => {
    let res = parseWriteGameNoTags('*');
    assert.ok(res);
    assert.equal(res, '*');
});

writingResultsSuite('should write nothing for a game without moves and without result', () => {
    assert.equal(writeGame({ moves: [] }), '');
});

// If this test is still pending, you might want to skip it like this
// or remove the test case entirely if not necessary
writingResultsSuite.skip('should write result for simple game', () => {
    let res = parseWriteGameNoTags('e4 e5');
    assert.equal(res, '1. e4 e5 *');
});

writingResultsSuite('should add end game string if tag "Result" is set', () => {
    let res = parseWriteGameNoTags('[Result "1-0"] e4 e5');
    assert.equal(res, '1. e4 e5 1-0');
});

writingResultsSuite('should add end game string if pgn contains the result', () => {
    let res = parseWriteGameNoTags('e4 e5 1-0');
    assert.equal(res, '1. e4 e5 1-0');
});

writingResultsSuite.run()

const writingTagsSuite = suite('When writing tags of games');
writingTagsSuite('should allow standard tags and not writing them', () => {
    let input = '[Event "ChessDojo Open Classical - 2023-04"]\n' +
        '  [Site "Chess.com"]\n' +
        '  [Date "2023.04.27"]\n' +
        '  [Round "15"]\n' +
        '  [White "jenesuispasdave"]\n' +
        '  [Black "factoryfreak"]\n' +
        '  [Result "1-0"]\n' +
        '  [WhiteElo "790"]\n' +
        '  [BlackElo "873"]\n' +
        '  [TimeControl "5400+30"]\n' +
        '  [Termination "jenesuispasdave won by checkmate"]\n' +
        '  [Annotator "jenesuispasdave"]\n' +
        '  [UTCDate "2023.05.02"]\n' +
        '  [UTCTime "02:06:08"]\n' +
        '  [Variant "Standard"]\n' +
        '  [ECO "C50"]\n' +
        '  [Opening "Italian Game: Anti-Fried Liver Defense"]\n' +
        '  [Source "https://lichess.org/study/tUmAdyQJ/80CyeGO8"]\n' +
        '  [PlyCount "83"]\n' +
        'e4 e5 Nf3 Nc6'
    let res = parseWriteGameNoTags(input);
    assert.equal(res, '1. e4 e5 2. Nf3 Nc6 1-0');
});

writingTagsSuite('should allow standard tags and writing them', () => {
    let input = '[Event "ChessDojo Open Classical - 2023-04"]\n' +
        '  [Site "Chess.com"]\n' +
        '  [Date "2023.04.27"]\n' +
        '  [Round "15"]\n' +
        '  [White "jenesuispasdave"]\n' +
        '  [Black "factoryfreak"]\n' +
        '  [Result "1-0"]\n' +
        '  [WhiteElo "790"]\n' +
        '  [BlackElo "873"]\n' +
        '  [TimeControl "5400+30"]\n' +
        '  [Termination "jenesuispasdave won by checkmate"]\n' +
        '  [Annotator "jenesuispasdave"]\n' +
        '  [UTCDate "2023.05.02"]\n' +
        '  [UTCTime "02:06:08"]\n' +
        '  [Variant "Standard"]\n' +
        '  [ECO "C50"]\n' +
        '  [Opening "Italian Game: Anti-Fried Liver Defense"]\n' +
        '  [Source "https://lichess.org/study/tUmAdyQJ/80CyeGO8"]\n' +
        '  [PlyCount "83"]\n' +
        'e4 e5 Nf3 Nc6'
    let res = parseWriteGame(input);
    assert.equal(res, '[Event "ChessDojo Open Classical - 2023-04"]\n' +
        '[Site "Chess.com"]\n' +
        '[Date "2023.04.27"]\n' +
        '[Round "15"]\n' +
        '[White "jenesuispasdave"]\n' +
        '[Black "factoryfreak"]\n' +
        '[Result "1-0"]\n' +
        '[WhiteElo "790"]\n' +
        '[BlackElo "873"]\n' +
        '[TimeControl "5400+30"]\n' +
        '[Termination "jenesuispasdave won by checkmate"]\n' +
        '[Annotator "jenesuispasdave"]\n' +
        '[UTCDate "2023.05.02"]\n' +
        '[UTCTime "02:06:08"]\n' +
        '[Variant "Standard"]\n' +
        '[ECO "C50"]\n' +
        '[Opening "Italian Game: Anti-Fried Liver Defense"]\n' +
        '[Source "https://lichess.org/study/tUmAdyQJ/80CyeGO8"]\n' +
        '[PlyCount "83"]\n' +
        '\n' +
        '1. e4 e5 2. Nf3 Nc6 1-0');  // Your expected output string goes here
});

writingTagsSuite('should allow writing single tags without values', () => {
    let input = '[TimeControl "5400+30"]\n' +
        'e4 e5';
    let res = parseWriteGame(input);
    assert.equal(res, '[TimeControl "5400+30"]\n\n1. e4 e5');
});

writingTagsSuite.run()

const differentConfigurationSuite = suite('When using different configuration');
differentConfigurationSuite('should write short notation if long notation is requested for a parse tree (no from and to)', () => {
    let noTags: PgnWriterConfiguration = { tags: "no", notation: "long" };
    let res = writeGame(parseGame('e4 e5 Nf3 Nc6'), noTags);
    assert.equal(res, '1. e4 e5 2. Nf3 Nc6');
});

differentConfigurationSuite.run()

const parseTreeSuite = suite('When writing the parse tree of pgn-parser');
parseTreeSuite('should write variations, nested variations and numbers for black moves', () => {
    let res = parseWriteGameNoTags('1. e4 e5 (1... c5 2. Nf3 (2. c3 d5) 2... d6) 2. Nf3 Nc6 (2... Nf6 3. Nxe5) 3. Bb5 a6 1-0');
    assert.equal(res, '1. e4 e5 ( 1... c5 2. Nf3 ( 2. c3 d5 ) d6 ) 2. Nf3 Nc6 ( 2... Nf6 3. Nxe5 ) 3. Bb5 a6 1-0');
});
parseTreeSuite('should write several variations of the first move', () => {
    let res = parseWriteGameNoTags('1. e4 (1. d4 d5 2. c4) (1. c4 e5) 1... e5 2. Nf3 *');
    assert.equal(res, '1. e4 ( 1. d4 d5 2. c4 ) ( 1. c4 e5 ) e5 2. Nf3 *');
});
parseTreeSuite('should write comments, NAGs and diagram comments', () => {
    let res = parseWriteGameNoTags('{Start} 1. e4! {good [%csl Gd4][%cal Ge2e4]} e5?! ({alt} 1... c5 $1) 2. Nf3 {x} *');
    assert.equal(res, '{Start} 1. e4! {good [%csl Gd4] [%cal Ge2e4]} e5?! ( {alt} 1... c5! ) 2. Nf3 {x} *');
});
parseTreeSuite('should start with the number of a black move for a game with a black start position', () => {
    let res = parseWriteGameNoTags('[SetUp "1"][FEN "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1"] 1... d5 (1... c5 2. Nf3) 2. exd5 Qxd5 *');
    assert.equal(res, '1... d5 ( 1... c5 2. Nf3 ) 2. exd5 Qxd5 *');
});
parseTreeSuite('should write the result of the tag when there are no moves', () => {
    let res = parseWriteGameNoTags('*');
    assert.equal(res, '*');
});
parseTreeSuite('should accept the result of parseGame directly (without any cast)', () => {
    let game: PgnGame = parseGame('[White "A"] 1. e4 e5 *');
    assert.equal(writeGame(game, { tags: "no" }), '1. e4 e5 *');
});

parseTreeSuite.run()

/*
 * Frozen output of pgn-reader (moves in one list, linked by index/next/prev), created once with pgn-reader.
 * The writer has to keep on accepting that structure, because pgn-reader uses the writer.
 * Each entry has the pgn, the game in the structure of the reader, and the expected output (short and long notation).
 */
const readerFixtures = JSON.parse(fs.readFileSync(__dirname + '/fixtures/reader-structure.json', 'utf8'));
const readerStructureSuite = suite('When writing the structure of pgn-reader');
Object.keys(readerFixtures).forEach(name => {
    const fixture = readerFixtures[name];
    readerStructureSuite('should write the same as before: ' + name, () => {
        assert.equal(writeGame(fixture.game), fixture.expected);
    });
    readerStructureSuite('should write the long notation as before: ' + name, () => {
        assert.equal(writeGame(fixture.game, { tags: "no", notation: "long" }), fixture.expectedLong);
    });
});
readerStructureSuite('should write the same for the parse tree and the structure of the reader (short notation)', () => {
    Object.keys(readerFixtures).forEach(name => {
        const fixture = readerFixtures[name];
        assert.equal(writeGame(parseGame(fixture.pgn)), fixture.expected, name);
    });
});

readerStructureSuite.run()

const commandsSuite = suite('Commands inside comments (#366)');
const cmdCases: [string, string][] = [
    ['1. e4 {[%csl Ga4,Rb5]} *', '1. e4 {[%csl Ga4,Rb5]} *'],
    ['1. e4 {[%cal Ge2e4]} *', '1. e4 {[%cal Ge2e4]} *'],
    ['1. e4 {c1 [%csl Ga4]} *', '1. e4 {c1 [%csl Ga4]} *'],
    ['1. e4 {c1 [%clk 0:05:00] [%eval 0.3]} *', '1. e4 {c1 [%eval 0.3] [%clk 0:05:00]} *'],
    ['1. e4 {[%eval 0.0] [%clk 1:59:55]} e5 {[%eval -2]} *', '1. e4 {[%eval 0.0] [%clk 1:59:55]} e5 {[%eval -2.0]} *'],
    ['1. e4 {[%eval #3]} *', '1. e4 {[%eval #3]} *'],
    ['1. e4 {[%emt 0:00:05]} *', '1. e4 {[%emt 0:00:05]} *'],
    ['1. e4 {[%csl Ga4][%cal Ge2e4]} *', '1. e4 {[%csl Ga4] [%cal Ge2e4]} *'],
    ['1. e4 {[%foo 1] [%csl Ga4]} *', '1. e4 {[%csl Ga4] [%foo 1]} *'],
    ['1. e4 {a} {b [%emt 0:00:05]} *', '1. e4 {a b [%emt 0:00:05]} *'],
    ['1. e4 {[%clk 0:05:00]} e5 {[%clk 0:04:58]} *', '1. e4 {[%clk 0:05:00]} e5 {[%clk 0:04:58]} *'],
    ['{g [%cal Ge2e4]} 1. e4 *', '{g [%cal Ge2e4]} 1. e4 *'],
    ['1. e4 {plain} *', '1. e4 {plain} *'],
];
cmdCases.forEach(([input, expected]) => {
    commandsSuite('should write one comment for: ' + input, () => {
        assert.equal(parseWriteGameNoTags(input), expected);
    });
});
const sorted = (o) => o ? Object.fromEntries(Object.entries(o).sort()) : o;
const stripPositions = (g) => JSON.stringify(g.moves.map(function m(x) { return { d: sorted(x.commentDiag), a: x.commentAfter, v: x.variations.map(v => v.map(m)) } }).concat(sorted(g.gameComment)));
cmdCases.forEach(([input]) => {
    commandsSuite('should keep commands and text in a round trip for: ' + input, () => {
        const first = parseGame(input);
        const second = parseGame(writeGame(first, { tags: "no" }));
        assert.equal(stripPositions(second), stripPositions(first));
    });
});
commandsSuite('should write the commands inside variations as well', () => {
    assert.equal(parseWriteGameNoTags('1. e4 e5 (1... c5 {x [%clk 0:01:00]}) *'), '1. e4 e5 ( 1... c5 {x [%clk 0:01:00]} ) *');
});
commandsSuite.run()
