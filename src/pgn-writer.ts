import {GameComment, PgnGame, PgnReaderMove, PgnWriterConfiguration, PgnWriterMove} from "./types";
import {isSuffixNag, NAG_SYMBOLS} from "./nags";
import {getPieceLetters, translateNotation} from "./i18n";

export const writeGame = function(game:PgnGame, configuration:PgnWriterConfiguration = {}) {
    return writePgn(game, configuration)
}


/**
 * Writes the pgn (fully) of the current game. The input may be either the parse tree of pgn-parser
 * (variations are nested arrays of moves), or the structure of pgn-reader (all moves in one list,
 * linked by `index` / `next`). Both are converted to "lines" first: a line is the list of moves
 * of the main line, or of one variation. The algorithm goes like that:
 * * Start with the main line
 * * For each move of a line
 * * print-out the move itself
 * * then the variations (one by one, each one is a line again)
 * @return the string of all moves
 */
const writePgn = function(game:PgnGame, configuration:PgnWriterConfiguration) {
    // The commands inside a comment, in a fixed order: colors first, then `eval` and the clock commands (the order Lichess uses), then all unknown ones.
    const KNOWN_COMMANDS = ["eval", "clk", "egt", "emt", "mct"]
    // The parser reads `eval` as number, so `0.0` would be written as `0`. Whole numbers get `.0` (as Lichess does).
    function commandValue(name:string, value:any):string {
        return name === "eval" && typeof value === "number" && Number.isInteger(value) ? value.toFixed(1) : String(value)
    }
    function commandsOf(diag:any):string[] {
        if (!diag) { return [] }
        const cmds:string[] = []
        const list = (name:string, values:any) => {
            if (Array.isArray(values) && values.length > 0) { cmds.push(`[%${name} ${values.join(",")}]`) }
        }
        list("csl", diag.colorFields)
        list("cal", diag.colorArrows)
        KNOWN_COMMANDS.forEach(name => {
            if (diag[name] !== undefined && diag[name] !== null) { cmds.push(`[%${name} ${commandValue(name, diag[name])}]`) }
        })
        Object.keys(diag).filter(k => k !== "comment" && k !== "colorFields" && k !== "colorArrows" && !KNOWN_COMMANDS.includes(k))
            .forEach(k => { if (diag[k] !== undefined && diag[k] !== null) { cmds.push(`[%${k} ${diag[k]}]`) } })
        return cmds
    }
    // The text and the commands of a comment are written as one comment: `{text [%clk 0:05:00] [%csl Ga4]}`.
    function commentWithCommands(text:string|undefined|null, diag:any):string|undefined|null {
        const cmds = commandsOf(diag)
        if (cmds.length === 0) { return text }
        const prefix = text ? (/\s$/.test(text) ? text : text + " ") : ""
        return prefix + cmds.join(" ")
    }

    // Match the parser's merged representation: concatenate color lists and
    // join repeated text or command fields with one space at each boundary.
    function mergeComments(comments: GameComment[]): GameComment {
        const merged: Record<string, string | string[]> = Object.create(null)
        for (const comment of comments) {
            for (const [name, value] of Object.entries(comment)) {
                const previous = merged[name]
                if (Array.isArray(value)) {
                    merged[name] = Array.isArray(previous) ? previous.concat(value) : value
                } else if (value != null) {
                    merged[name] = previous ? String(previous).trimEnd() + " " + String(value).trimStart() : value
                }
            }
        }
        return merged
    }

    // The structure of pgn-reader has an index in each move, the parse tree of pgn-parser has not.
    const isReaderStructure = function (): boolean {
        return game.moves.length > 0 && typeof (game.moves[0] as PgnReaderMove).index === "number"
    }

    // Reader structure: follow the links to the next move, starting with the given move
    const followNext = function (start: PgnReaderMove): PgnWriterMove[] {
        const line: PgnWriterMove[] = []
        let move: PgnReaderMove | undefined = start
        while (move) {
            line.push(move)
            move = move.next ? (game.moves[move.next] as PgnReaderMove) : undefined
        }
        return line
    }

    const getMainLine = function (): PgnWriterMove[] {
        if (isReaderStructure()) {
            return followNext(game.moves[0] as PgnReaderMove)
        }
        return game.moves
    }

    // Each variation is either a list of moves (parse tree), or the first move of the variation (reader).
    const getVariationLines = function (move: PgnWriterMove): PgnWriterMove[][] {
        const variations: any[] = move.variations || []
        return variations.map(variation => Array.isArray(variation) ? variation : followNext(variation))
    }

    // Prepend a space if necessary
    function prependSpace(sb) {
        if ( (!sb.isEmpty()) && (sb.lastChar() !== " ") && (sb.lastChar() !== "\n")) {
            sb.append(" ")
        }
    }

    const writeComment = function(comment:string|undefined|null, sb) {
        if (comment === undefined || comment === null) {
            return
        }
        prependSpace(sb)
        sb.append("{")
        sb.append(comment)
        sb.append("}")
    }

    const writeComments = function (comments: GameComment[], sb) {
        const blocks = configuration.comments === 'separate' ? comments : [mergeComments(comments)]
        for (const block of blocks) {
            writeComment(commentWithCommands(block.comment, block), sb)
        }
    }

    const writeText = function (text: string | string[] | undefined, sb) {
        if (Array.isArray(text)) {
            writeComments(text.map(comment => ({comment})), sb)
        } else {
            writeComment(text, sb)
        }
    }

    const writeGameComment = function (game: PgnGame, sb) {
        if (Array.isArray(game.gameComment)) {
            writeComments(game.gameComment, sb)
        } else if (game.gameComment) {
            writeComment(commentWithCommands(game.gameComment.comment, game.gameComment), sb)
        }
    }

    const writeCommentMove = function(move:PgnWriterMove, sb) {
        writeText(move.commentMove, sb)
    }

    const writeCommentAfter = function(move:PgnWriterMove, sb) {
        // Command-only blocks have no entry in commentAfter, so the two
        // arrays cannot be paired by index.
        if (Array.isArray(move.commentDiag) && move.commentDiag.length) {
            writeComments(move.commentDiag, sb)
        } else if (Array.isArray(move.commentAfter)) {
            writeText(move.commentAfter, sb)
        } else {
            writeComment(commentWithCommands(move.commentAfter, move.commentDiag), sb)
        }
    }

    const writeMoveNumber = function (move:PgnWriterMove, moveNumber:number, isFirstInLine:boolean, sb) {
        prependSpace(sb)
        if (move.turn === "w") {
            sb.append("" + moveNumber)
            sb.append(".")
        } else if (isFirstInLine) {
            sb.append("" + moveNumber)
            sb.append("...")
        }
    }

    /**
     * The number of the first move of the game: the full move number of the FEN (if the game starts there),
     * else 1. Only used if the first move has no move number (pgn-parser sets it only if it is in the PGN).
     */
    const getStartMoveNumber = function (): number {
        const fen: any = game.tags ? (game.tags as any)["FEN"] : undefined
        const fenValue = fen && typeof fen === "object" ? fen.value : fen
        if (typeof fenValue === "string") {
            const fullMove = parseInt(fenValue.trim().split(/\s+/)[5], 10)
            if (fullMove > 0) {
                return fullMove
            }
        }
        return 1
    }

    const pieceLetters = getPieceLetters(configuration.locale)
    const writeNotation = function (move:PgnWriterMove, sb) {
        function san(move: PgnWriterMove): string {
            function getFig (fig: string) {
                if (fig === 'P') {
                    return ''
                }
                return pieceLetters[fig as keyof typeof pieceLetters] ?? fig
            }
            let notation = move.notation;
            if (notation.notation && configuration.notation != 'long') { // notation is filled, no need to try to compute it again
                return translateNotation(notation.notation, configuration.locale); // move like O-O and O-O-O
            }
            const from = (move as PgnReaderMove).from
            const to = (move as PgnReaderMove).to
            if (configuration.notation === 'long' && (!from || !to)) {
                // The parse tree has no fields from and to, so the long notation cannot be computed
                return translateNotation(notation.notation, configuration.locale)
            }
            const fig = notation.fig ? getFig(notation.fig) : ''
            let disc = notation.disc ? notation.disc : ''
            const strike = notation.strike ? notation.strike : ''
            // Pawn moves with capture need the col as "discriminator"
            if (strike && !fig) { // Pawn capture
                disc = from.substring(0,1)
            }
            const check = notation.check ? notation.check : ''
            const promPiece = notation.promotion ? (notation.promotion.startsWith('=') ? notation.promotion.substring(1, 2) : notation.promotion.substring(0, 1)) : ''
            const prom = promPiece ? '=' + getFig(promPiece) : ''
            if (configuration.notation === 'long') {
                return fig + from + (notation.strike ? strike : '-') + to + prom + check
            }
            return fig + disc + strike + notation.col + notation.row + prom + check
        }
        prependSpace(sb)
        sb.append(san(move))
    }

    // A move suffix annotation (`$1` - `$6`) is attached directly to the move, and only if it is the first NAG.
    // All other NAGs are separated by one space, as symbol (depending on the option `nags`) or as `$<number>`.
    const writeNAGs = function(move:PgnWriterMove, sb) {
        const symbols = NAG_SYMBOLS[configuration.nags ?? "lichess"] ?? NAG_SYMBOLS.lichess
        ;(move.nag ?? []).forEach((nag, index) => {
            const match = /^\$(\d+)$/.exec(nag)
            const num = match ? Number(match[1]) : NaN
            const symbol = symbols[num]
            if (symbol !== undefined && index === 0 && isSuffixNag(num)) {
                sb.append(symbol)
            } else {
                prependSpace(sb)
                sb.append(symbol !== undefined && !isSuffixNag(num) ? symbol : nag)
            }
        })
    }

    // The parser reads a draw offer only before a comment, so it has to be written directly after the NAGs.
    const writeDrawOffer = function (move:PgnWriterMove, sb) {
        if (move.drawOffer && configuration.drawOffer !== 'no') {
            prependSpace(sb)
            sb.append("(=)")
        }
    }

    const writeVariation = function (line:PgnWriterMove[], startNumber:number, sb) {
        prependSpace(sb)
        sb.append("(")
        writeLine(line, startNumber, sb)
        prependSpace(sb)
        sb.append(")")
    }

    // A variation is the alternative for the given move, so it starts with the number of that move.
    const writeVariations = function (move:PgnWriterMove, moveNumber:number, sb) {
        getVariationLines(move).forEach(line => writeVariation(line, moveNumber, sb))
    }

    /**
     * Write the normalised notation: comment move, move number (if necessary),
     * comment before, move, NAGs, draw offer, comment after, variations.
     * @param move the move in the exploded format
     * @param moveNumber the number of the move (see getMoveNumber)
     * @param isFirstInLine true for the first move of the main line or of a variation
     * @param sb the string builder to use
     */
    const writeMove = function(move:PgnWriterMove, moveNumber:number, isFirstInLine:boolean, sb) {
        writeCommentMove(move, sb)
        writeMoveNumber(move, moveNumber, isFirstInLine, sb)
        writeNotation(move, sb)
        //write_check_or_mate(move, sb)    // not necessary if san from chess.src is used
        writeNAGs(move, sb)
        writeDrawOffer(move, sb)
        writeCommentAfter(move, sb)
        writeVariations(move, moveNumber, sb)
    }

    /**
     * Write all moves of a line: the main line, or one variation.
     * The number of a move is the one given in the move (always there if coming from pgn-reader). Otherwise it is
     * computed: the first move of a line has the number given (start of the game, or the move it is the
     * alternative for), a white move has the number of the move before plus 1, a black move the same.
     * @param startNumber the number to use for the first move if it has none
     */
    const writeLine = function(line:PgnWriterMove[], startNumber:number, sb) {
        let moveNumber = startNumber
        line.forEach((move, index) => {
            if (typeof move.moveNumber === "number") {
                moveNumber = move.moveNumber
            } else if (index > 0 && move.turn === "w") {
                moveNumber = moveNumber + 1
            }
            writeMove(move, moveNumber, index === 0, sb)
        })
    }

    const writeEndGame = function(game:PgnGame, sb) {
        if ( (game.tags !== undefined) && ('Result' in game.tags) ) {
            prependSpace(sb)
            sb.append(game.tags['Result'])
        }
    }

    function writeTags(game, sb) {
        function writeTag(key, value, _sb) {
            if (!value && value !== 0) { return }
            let raw = typeof value === "object" ? value.value : value
            // pgn-parser reads "-" (unrated player, PGN standard 9.1.2) as 0
            if (raw === 0 && (key === "WhiteElo" || key === "BlackElo")) { raw = "-" }
            const text = String(raw ?? "")
            const escaped = /["\\]/.test(text) ? text.replace(/["\\]/g, "\\$&") : text
            _sb.append(`[${key} "${escaped}"]\n`)
        }
        function consumeTag(key, tags, _sb) {
            writeTag(key, tags.get(key), _sb)
            tags.delete(key)
        }

        if (configuration.tags && (configuration.tags == "no")) {
            return
        }
        if ((game.tags) && (Object.keys(game.tags).length)) {
            let _tags:Map<string, any> = new Map(Object.entries(game.tags))
            _tags.delete("messages")    // workaround for internal working of pgn-parser
            "Event Site Date Round White Black Result".split(' ').forEach(
                value => consumeTag(value, _tags, sb))
            _tags.forEach(function (value, key) {
                writeTag(key, value, sb)
            })
            if (!sb.isEmpty()) { sb.append("\n") }
        }
    }

    const writePgn2 = function(game:PgnGame, line:PgnWriterMove[], sb) {
        writeTags(game, sb)
        writeGameComment(game, sb)
        writeLine(line, getStartMoveNumber(), sb)
        writeEndGame(game, sb)
        return sb.toString()
    }

    const sb = new StringBuilder()
    return writePgn2(game, getMainLine(), sb)
}

// Initializes a new instance of the StringBuilder class
// and appends the given value if supplied
export class StringBuilder {
    strings: string[] = new Array("")
    constructor(value: string = "") {
        this.append(value)
    }
    // Appends the given value to the end of this instance.
    append(value: string|any):StringBuilder {
        if (! value) {
            return this
        }
        if (typeof value === "string") {
            this.strings.push(value)
        } else {
            this.strings.push(value.toString())
        }
        return this
    }

    // Return true if the receiver is empty. Don't compute length!!
    isEmpty():boolean {
        for (let i = 0; i < this.strings.length; i++) {
            if (this.strings[i].length > 0) {
                return false
            }
        }
        return true
    }

    // Return the last character (as string) of the receiver.
    // Return null if none is found
    lastChar():string|null {
        if (this.strings.length === 0) {
            return null
        }
        return this.strings[this.strings.length - 1].slice(-1)
    }

    // Converts this instance to a String.
    toString() {
        return this.strings.join("")
    }

}
