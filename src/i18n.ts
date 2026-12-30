/** Piece letters for the five non-pawn chess pieces in a target language. */
export type PieceLetters = Record<'K' | 'Q' | 'R' | 'B' | 'N', string>

/** Supported locale codes for piece letter output. */
export type SupportedLocales =
    | 'cs'
    | 'da'
    | 'de'
    | 'en'
    | 'es'
    | 'et'
    | 'fi'
    | 'fr'
    | 'hu'
    | 'is'
    | 'it'
    | 'nb'
    | 'nl'
    | 'no'
    | 'pl'
    | 'pt'
    | 'ro'
    | 'sv'

/** Piece letter tables matching FIDE Laws of Chess C.3 / pgn-viewer locales. */
export const LOCALE_PIECES: Record<SupportedLocales, PieceLetters> = {
    cs: { K: 'K', Q: 'D', R: 'V', B: 'S', N: 'J' },
    da: { K: 'K', Q: 'D', R: 'T', B: 'L', N: 'S' },
    de: { K: 'K', Q: 'D', R: 'T', B: 'L', N: 'S' },
    en: { K: 'K', Q: 'Q', R: 'R', B: 'B', N: 'N' },
    es: { K: 'R', Q: 'D', R: 'T', B: 'A', N: 'C' },
    et: { K: 'K', Q: 'L', R: 'V', B: 'O', N: 'R' },
    fi: { K: 'K', Q: 'D', R: 'T', B: 'L', N: 'R' },
    fr: { K: 'R', Q: 'D', R: 'T', B: 'F', N: 'C' },
    hu: { K: 'K', Q: 'V', R: 'B', B: 'F', N: 'H' },
    is: { K: 'K', Q: 'D', R: 'H', B: 'B', N: 'R' },
    it: { K: 'R', Q: 'D', R: 'T', B: 'A', N: 'C' },
    nb: { K: 'K', Q: 'D', R: 'T', B: 'L', N: 'S' },
    nl: { K: 'K', Q: 'D', R: 'T', B: 'L', N: 'P' },
    no: { K: 'K', Q: 'D', R: 'T', B: 'L', N: 'S' },
    pl: { K: 'K', Q: 'H', R: 'W', B: 'G', N: 'S' },
    pt: { K: 'R', Q: 'D', R: 'T', B: 'B', N: 'C' },
    ro: { K: 'R', Q: 'D', R: 'T', B: 'N', N: 'C' },
    sv: { K: 'K', Q: 'D', R: 'T', B: 'L', N: 'S' },
}

export const SUPPORTED_LOCALES = Object.keys(LOCALE_PIECES) as SupportedLocales[]

const PIECE_PATTERN = /[KQRBN]/g

/** Resolve a locale string (including tags like `de-DE` or `fr_FR`) to a supported locale code. */
export function resolveLocale(locale?: string): SupportedLocales | undefined {
    if (!locale) {
        return undefined
    }
    const normalized = locale.trim().toLowerCase().replace(/_/g, '-')
    if (!normalized) {
        return undefined
    }
    if (Object.prototype.hasOwnProperty.call(LOCALE_PIECES, normalized)) {
        return normalized as SupportedLocales
    }
    const base = normalized.split('-')[0]
    if (Object.prototype.hasOwnProperty.call(LOCALE_PIECES, base)) {
        return base as SupportedLocales
    }
    return undefined
}

/** Return true if the given locale string maps to a supported locale. */
export function isSupportedLocale(locale: string): boolean {
    return resolveLocale(locale) !== undefined
}

/** Return the piece letter table for a locale, falling back to English (`en`). */
export function getPieceLetters(locale?: string): PieceLetters {
    const resolved = resolveLocale(locale)
    return resolved ? LOCALE_PIECES[resolved] : LOCALE_PIECES.en
}

/** Translate English piece letters (`K`, `Q`, `R`, `B`, `N`) inside a SAN move string. */
export function translateNotation(notation: string, locale?: string): string {
    const resolved = resolveLocale(locale)
    if (!resolved || resolved === 'en' || !notation) {
        return notation
    }
    const pieces = LOCALE_PIECES[resolved]
    // Single-pass replacement avoids cascading substitutions (e.g. ro: B -> N -> C).
    return notation.replace(PIECE_PATTERN, (piece) => pieces[piece as keyof PieceLetters])
}
