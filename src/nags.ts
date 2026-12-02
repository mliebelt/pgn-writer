/**
 * NAGs that may be written as symbols, by the value of the option `nags`.
 *
 * Only NAGs are listed whose symbol is read again as the same NAG by `pgn-parser` (test `test-nags.ts` checks that).
 * That is why the symbol of a Black variant (e.g. `$23`, same glyph `⨀` as `$22`) is not here: it is written as `$23`.
 * All NAGs not listed here are written as `$<number>`.
 */
export type ConfigurationNagsValues = "lichess" | "core" | "all" | "standard"

/** The six move suffix annotations of the PGN specification (`$1` - `$6`). */
const CORE: Record<number, string> = {
    1: "!", 2: "?", 3: "!!", 4: "??", 5: "!?", 6: "?!"
}

/** The glyphs of the NAG palette of pgn-viewer / Lichess. */
const LICHESS: Record<number, string> = {
    ...CORE,
    7: "□", 10: "=", 13: "∞", 14: "⩲", 15: "⩱", 16: "±", 17: "∓", 18: "+-", 19: "-+",
    22: "⨀", 32: "⟳", 36: "↑", 40: "→", 44: "=∞", 132: "⇆", 138: "⊕", 140: "∆", 146: "N"
}

/** Everything the parser reads as symbol (the diagram glyphs `$220`, `$221` stay numeric, as in pgn-reader). */
const ALL: Record<number, string> = {
    ...LICHESS,
    26: "○", 141: "∇", 142: "⌓", 143: "<=", 144: "==", 145: "RR",
    239: "⇔", 240: "⇗", 241: "⊞", 242: "⟫", 243: "⟪", 244: "✕", 245: "⊥"
}

export const NAG_SYMBOLS: Record<ConfigurationNagsValues, Record<number, string>> = {
    lichess: LICHESS,
    core: CORE,
    all: ALL,
    standard: {}
}

/** Is the NAG one of the move suffix annotations, that are written directly behind the move? */
export const isSuffixNag = (num: number) => num >= 1 && num <= 6
