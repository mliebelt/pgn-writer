import { suite } from 'uvu';
import * as assert from 'uvu/assert';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { execFileSync } from 'child_process';
import { parseGame, parseGames } from '@mliebelt/pgn-parser';

const cliPath = path.resolve(__dirname, '../bin/pgn-writer.js');
// Require CLI helper module directly for unit-testing argument parsing.
const cli = require(cliPath);

const runCli = (args: string[], stdin?: string): string =>
    execFileSync(process.execPath, [cliPath, ...args], {
        input: stdin,
        encoding: 'utf8',
        stdio: ['pipe', 'pipe', 'pipe'],
    });

const cliSuite = suite('CLI pgn-writer (#4)');

cliSuite('should parse CLI options including --locale / -l', () => {
    const parsed = cli.processArguments(['node', 'pgn-writer', '-l', 'de', '-t', 'no', '-n', 'standard', '--notation=long', '-c', 'separate', 'game.json']);
    assert.equal(parsed.config, {
        locale: 'de',
        tags: 'no',
        nags: 'standard',
        notation: 'long',
        comments: 'separate',
    });
    assert.equal(parsed.files, ['game.json']);
    assert.is(parsed.options.help, false);
});

cliSuite('should default to stdin when no files are provided and support "--"', () => {
    const parsed = cli.processArguments(['node', 'pgn-writer', '--locale=fr']);
    assert.equal(parsed.files, [0]);
    assert.equal(parsed.config, { locale: 'fr' });

    const withDoubleDash = cli.processArguments(['node', 'pgn-writer', '-l', 'es', '--', '-file.json']);
    assert.equal(withDoubleDash.files, ['-file.json']);
});

cliSuite('should reject unknown options, missing values, and unsupported locales', () => {
    assert.throws(() => cli.processArguments(['node', 'pgn-writer', '--unknown']), /Unknown option/);
    assert.throws(() => cli.processArguments(['node', 'pgn-writer', '-l']), /Missing value/);
    assert.throws(() => cli.processArguments(['node', 'pgn-writer', '--locale', 'xx']), /Unknown locale/);
    // Not implemented by writeGame, so the CLI does not offer them (#392)
    assert.throws(() => cli.processArguments(['node', 'pgn-writer', '--tags', '7r']), /Invalid tags/);
    assert.throws(() => cli.processArguments(['node', 'pgn-writer', '--tags', 'known']), /Invalid tags/);
});

cliSuite('should support --draw-offer (#398)', () => {
    const game = JSON.stringify(parseGame('1. e4 e5 (=) *'));
    assert.is(runCli(['-t', 'no'], game).trim(), '1. e4 e5 (=) *');
    assert.is(runCli(['-t', 'no', '--draw-offer', 'no'], game).trim(), '1. e4 e5 *');
    assert.throws(() => cli.processArguments(['node', 'pgn-writer', '--draw-offer', 'maybe']), /Invalid draw offer/);
});

cliSuite('should print help with --help', () => {
    const out = runCli(['--help']);
    assert.ok(out.includes('USAGE:'));
    assert.ok(out.includes('--locale'));
});

cliSuite('should write single game JSON from a file with target locale', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pgn-writer-cli-'));
    try {
        const filePath = path.join(tmpDir, 'game.json');
        const game = parseGame('[White "Alice"] 1. e4 e5 2. Nf3 Nc6 3. Bb5 *');
        fs.writeFileSync(filePath, JSON.stringify(game), 'utf8');

        const out = runCli(['--locale', 'de', '--tags', 'no', filePath]);
        assert.equal(out.trim(), '1. e4 e5 2. Sf3 Sc6 3. Lb5 *');
    } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true });
    }
});

cliSuite('should write an array of games from stdin (pgn-parser CLI output) with -l', () => {
    const games = parseGames('[White "A"]\n\n1. Nf3 d5 *\n\n[White "B"]\n\n1. e4 c5 2. Bc4 *');
    const out = runCli(['-l', 'fr'], JSON.stringify(games));
    assert.equal(
        out.trim(),
        '[White "A"]\n[Result "*"]\n\n1. Cf3 d5 *\n\n[White "B"]\n[Result "*"]\n\n1. e4 c5 2. Fc4 *'
    );
});

cliSuite('should support explicit "-" stdin argument and exit non-zero on invalid locale or JSON', () => {
    const game = parseGame('1. Qe2+ *');
    const out = runCli(['--locale=es', '-t', 'no', '-'], JSON.stringify(game));
    assert.equal(out.trim(), '1. De2+ *');

    let badLocaleErr: any;
    try {
        runCli(['-l', 'invalid-loc'], JSON.stringify(game));
    } catch (err) {
        badLocaleErr = err;
    }
    assert.ok(badLocaleErr);
    assert.is(badLocaleErr.status, 1);
    assert.ok(String(badLocaleErr.stderr).includes('Unknown locale'));

    let badJsonErr: any;
    try {
        runCli(['-l', 'de'], '{not-json');
    } catch (err) {
        badJsonErr = err;
    }
    assert.ok(badJsonErr);
    assert.is(badJsonErr.status, 1);
    assert.ok(String(badJsonErr.stderr).includes('Invalid JSON'));
});

cliSuite('should write or omit the tags depending on --tags (#392)', () => {
    const json = JSON.stringify(parseGame('[White "A"]\n[WhiteElo "2000"]\n\n1. e4 *'));
    const withTags = '[White "A"]\n[Result "*"]\n[WhiteElo "2000"]\n\n1. e4 *';
    assert.equal(runCli([], json).trim(), withTags);
    assert.equal(runCli(['--tags', 'all'], json).trim(), withTags);
    assert.equal(runCli(['--tags', 'no'], json).trim(), '1. e4 *');
});

cliSuite('should write --notation long only if the moves have from and to (#392)', () => {
    const fixtures = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/reader-structure.json'), 'utf8'));
    const { game, expectedLong } = fixtures.captures;
    assert.equal(runCli(['--tags', 'no', '--notation', 'long'], JSON.stringify(game)).trim(), expectedLong);

    // The JSON of pgn-parser has no from and to: short notation
    const parsed = JSON.stringify(parseGame('1. e4 e5 2. Nf3 *'));
    assert.equal(runCli(['--tags', 'no', '--notation', 'long'], parsed).trim(), '1. e4 e5 2. Nf3 *');
});

cliSuite.run();
