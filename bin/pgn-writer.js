#!/usr/bin/env node

const fs = require("fs");
const path = require("path");

function loadWriter() {
    const umdPath = path.join(__dirname, "..", "lib", "index.umd.js");
    if (fs.existsSync(umdPath)) {
        return require("..");
    }
    require("ts-node/register");
    return require("../src");
}

const { writeGame, isSupportedLocale, SUPPORTED_LOCALES } = loadWriter();

const STDIN_FILE_NO = 0;
// Only the modes writeGame distinguishes: "7r" and "known" are written like "all".
const VALID_TAGS = ["no", "all"];
const VALID_NAGS = ["lichess", "core", "all", "standard"];
const VALID_COMMENTS = ["merged", "separate"];
const VALID_DRAW_OFFER = ["yes", "no"];
const VALID_NOTATION = ["short", "long"];

const usage = () => `\
Write PGN JSON files (e.g. from pgn-parser) back to PGN.

USAGE:
  pgn-writer [options] [--] [FILE]...

OPTIONS:
  -h, --help                Show help
  -l, --locale <locale>     Target language for piece letters (default: en)
                            Supported: ${SUPPORTED_LOCALES.join(", ")}
  -t, --tags <mode>         Tag output mode: ${VALID_TAGS.join(", ")}
  -n, --nags <mode>         NAG output mode: ${VALID_NAGS.join(", ")}
  -c, --comments <mode>     Comment output mode: ${VALID_COMMENTS.join(", ")}
  --draw-offer <mode>       Write draw offers as "(=)": ${VALID_DRAW_OFFER.join(", ")} (default: yes)
                            "(=)" is not valid PGN, use "no" for strict PGN.
  --notation <mode>         Move notation: ${VALID_NOTATION.join(", ")}
                            "long" needs the fields "from" and "to" in each move
                            (pgn-reader). The JSON of pgn-parser does not have
                            them, so its moves are written in short notation.

ARGS:
  <FILE>...     JSON file(s) containing a PGN game or array of games.
                Use '-' for stdin. If no FILE is provided, reads from stdin.`;

const takeValue = (args, index, flag, inlineValue) => {
    if (inlineValue !== undefined) {
        if (!inlineValue) {
            throw new Error(`Missing value for option ${flag}`);
        }
        return { value: inlineValue, nextIndex: index };
    }
    const next = args[index + 1];
    if (next === undefined) {
        throw new Error(`Missing value for option ${flag}`);
    }
    return { value: next, nextIndex: index + 1 };
};

const validateChoice = (name, value, allowed) => {
    if (!allowed.includes(value)) {
        throw new Error(`Invalid ${name} "${value}". Expected one of: ${allowed.join(", ")}`);
    }
    return value;
};

const processArguments = (argv) => {
    const args = argv.slice(2);
    const files = [];
    const options = { help: false };
    const config = {};
    let onlyFiles = false;

    for (let i = 0; i < args.length; i++) {
        const arg = args[i];
        if (onlyFiles) {
            files.push(arg);
            continue;
        }
        if (arg === "--") {
            onlyFiles = true;
            continue;
        }
        if (arg === "-") {
            files.push(STDIN_FILE_NO);
            continue;
        }
        if (!arg.startsWith("-")) {
            files.push(arg);
            continue;
        }

        const eqIndex = arg.indexOf("=");
        const flag = eqIndex >= 0 ? arg.slice(0, eqIndex) : arg;
        const inlineValue = eqIndex >= 0 ? arg.slice(eqIndex + 1) : undefined;

        switch (flag) {
            case "-h":
            case "--help":
                options.help = true;
                break;

            case "-l":
            case "--locale": {
                const res = takeValue(args, i, flag, inlineValue);
                i = res.nextIndex;
                if (!isSupportedLocale(res.value)) {
                    throw new Error(`Unknown locale "${res.value}". Supported locales: ${SUPPORTED_LOCALES.join(", ")}`);
                }
                config.locale = res.value;
                break;
            }

            case "-t":
            case "--tags": {
                const res = takeValue(args, i, flag, inlineValue);
                i = res.nextIndex;
                config.tags = validateChoice("tags", res.value, VALID_TAGS);
                break;
            }

            case "-n":
            case "--nags": {
                const res = takeValue(args, i, flag, inlineValue);
                i = res.nextIndex;
                config.nags = validateChoice("nags", res.value, VALID_NAGS);
                break;
            }

            case "-c":
            case "--comments": {
                const res = takeValue(args, i, flag, inlineValue);
                i = res.nextIndex;
                config.comments = validateChoice("comments", res.value, VALID_COMMENTS);
                break;
            }

            case "--draw-offer": {
                const res = takeValue(args, i, flag, inlineValue);
                i = res.nextIndex;
                config.drawOffer = validateChoice("draw offer", res.value, VALID_DRAW_OFFER);
                break;
            }

            case "--notation": {
                const res = takeValue(args, i, flag, inlineValue);
                i = res.nextIndex;
                config.notation = validateChoice("notation", res.value, VALID_NOTATION);
                break;
            }

            default:
                throw new Error(`Unknown option ${arg}`);
        }
    }

    if (files.length === 0) {
        files.push(STDIN_FILE_NO);
    }

    return { files, options, config };
};

const isValidGame = (value) =>
    typeof value === "object" && value !== null && Array.isArray(value.moves);

const readGames = (files) => {
    const games = [];

    for (const file of files) {
        const label = file === STDIN_FILE_NO ? "stdin" : file;
        const content = fs
            .readFileSync(file === STDIN_FILE_NO ? file : path.resolve(file), "utf8")
            .trim();

        if (!content) {
            continue;
        }

        let parsed;
        try {
            parsed = JSON.parse(content);
        } catch (err) {
            throw new Error(`Invalid JSON in ${label}: ${err.message}`);
        }

        if (Array.isArray(parsed)) {
            for (const item of parsed) {
                if (!isValidGame(item)) {
                    throw new Error(`Invalid PGN game object in ${label}`);
                }
                games.push(item);
            }
        } else if (isValidGame(parsed)) {
            games.push(parsed);
        } else {
            throw new Error(`Invalid PGN JSON in ${label}: expected a game object or array of games`);
        }
    }

    return games;
};

const writeGames = (games, config) =>
    games.map((game) => writeGame(game, config)).join("\n\n");

const main = (proc) => {
    let parsedArgs;
    try {
        parsedArgs = processArguments(proc.argv);
    } catch (e) {
        console.error(e.message);
        console.error(usage());
        proc.exit(1);
        return;
    }

    const { files, options: { help }, config } = parsedArgs;

    if (help) {
        console.log(usage());
        proc.exit(0);
        return;
    }

    try {
        const games = readGames(files);
        if (games.length > 0) {
            console.log(writeGames(games, config));
        }
    } catch (e) {
        console.error(e.message);
        proc.exit(1);
    }
};

if (require.main === module) {
    main(process);
}

module.exports = { processArguments, readGames, writeGames, usage, main };
