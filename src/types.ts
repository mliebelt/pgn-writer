import type { PgnMove, Tags as PgnTags } from "@mliebelt/pgn-types"

export const PROMOTIONS = {
    'q': 'queen',
    'r': 'rook',
    'b': 'bishop',
    'n': 'knight'
}

export const prom_short = ['q', 'r', 'b', 'n']
export type PROMOTIONS_SHORT = typeof prom_short[number]

export const colors = ['white', 'black'] as const
export const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const
export const ranks = ['1', '2', '3', '4', '5', '6', '7', '8'] as const

export type File = typeof files[number]
export type Rank = typeof ranks[number]
export type Field = 'a0' | `${File}${Rank}`

export type GameComment = { comment?: string, colorArrows?: string[], colorFields?: string[], clk?: string, eval?: string }
export type Color = 'w' | 'b'

import type { ConfigurationNagsValues } from "./nags"
export type { ConfigurationNagsValues } from "./nags"
import type { SupportedLocales } from "./i18n"
export type { PieceLetters, SupportedLocales } from "./i18n"

export type ConfigurationTagsValues = "no" | "7r" | "known" | "all"
export type PgnWriterConfiguration = {
    /** `no` omits the tags, every other value writes all tags (`7r` and `known` are not implemented yet) */
    tags?: ConfigurationTagsValues,
    /** Combine adjacent comments (default), or preserve the parser's separate blocks. */
    comments?: 'merged' | 'separate',
    /** How NAGs are written: `lichess` (default, the symbols of Lichess / pgn-viewer), `core` (only `! ? !! ?? !? ?!`), `all` (all symbols the parser reads), `standard` (always `$<number>`) */
    nags?: ConfigurationNagsValues,
    /** Write draw offers as `(=)` after the move (default `'yes'`). This is FIDE notation, but not valid PGN, so use `'no'` for strict PGN. */
    drawOffer?: 'yes' | 'no',
    /** Target language / locale for piece letters in move notation (default `'en'`). Unknown locales fall back to English. */
    locale?: SupportedLocales | (string & {}),
    /** `long` needs `from` and `to` in the moves (only set by pgn-reader), otherwise the short notation is written */
    notation?: string
}

export type PgnReaderMove = {
    drawOffer?: boolean;
    moveNumber?: number,
    notation: { fig?: string | null, strike?: 'x' | null, col?: string, row?: string, check?: string, ep?: boolean
        promotion?: string | null, notation: string, disc?: string, drop?: boolean },
    variations: PgnReaderMove[],
    nag: string[],
    commentDiag?: GameComment,
    commentMove?: string,
    commentAfter?: string,
    turn?: Color
    from: Field,
    to: Field,
    fen?: string,
    index?: number,
    prev?: number,
    next?: number,
    variationLevel?: number
}

export type SevenRoosterTagKeys = 'Event'|'Site'|'Round'|'White'|'Black'|'Result|Date'
export type Tags = { string: string }

/** The separate-comment parse tree, without a runtime or type dependency on pgn-parser. */
type SeparateMove = Omit<PgnMove, 'commentDiag' | 'commentMove' | 'commentAfter' | 'variations'> & {
    commentDiag?: GameComment[],
    commentMove?: string[],
    commentAfter?: string[],
    variations: SeparateMove[][]
}

/** A move as written by the writer: either from the parse tree of pgn-parser, or from pgn-reader. */
export type PgnWriterMove = PgnMove | SeparateMove | PgnReaderMove

export type PgnGame = {
    tags?: Tags | PgnTags,
    gameComment?: GameComment | GameComment[],
    moves: PgnWriterMove[]
}
