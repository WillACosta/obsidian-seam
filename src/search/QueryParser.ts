import { ParsedQuery, QueryToken } from '../types'

export interface QuerySegment {
  /** The segment as typed, including any quotes or directory prefix. */
  raw: string
  /** The searchable value: quoted phrases without their surrounding quotes. */
  value: string
  /** True when single or double quotes made the segment one literal phrase. */
  quoted: boolean
}

const isSpace = (char: string | undefined): boolean => char === undefined || /\s/.test(char)

/**
 * Splits a query on whitespace while keeping quoted phrases together.
 * A phrase opens with " or ' at a token boundary and closes with the same quote before whitespace
 * or the end, so apostrophes inside words stay literal. An unclosed quote runs to the end of the
 * query, which keeps a phrase intact while it is still being typed.
 */
export function tokenizeQuery(input: string): QuerySegment[] {
  const segments: QuerySegment[] = []
  let index = 0
  while (index < input.length) {
    if (isSpace(input[index])) {
      index++
      continue
    }
    const start = index
    const prefix = /^(?:dir:|\/)(?=")/i.exec(input.slice(index))?.[0] ?? ''
    const quote = input[index + prefix.length]
    if (quote === '"' || quote === "'") {
      let close = input.indexOf(quote, index + prefix.length + 1)
      while (close !== -1 && !isSpace(input[close + 1])) close = input.indexOf(quote, close + 1)
      const end = close === -1 ? input.length : close + 1
      const raw = input.slice(start, end)
      const value = input.slice(index + prefix.length + 1, close === -1 ? input.length : close)
      // Directory filters keep their established raw form for the directory parser.
      segments.push(prefix ? { raw, value: raw, quoted: false } : { raw, value, quoted: true })
      index = end
      continue
    }
    while (index < input.length && !isSpace(input[index])) index++
    const raw = input.slice(start, index)
    segments.push({ raw, value: raw, quoted: false })
  }
  return segments
}

/** The query without the contents of quoted phrases, for detecting operator syntax. */
export function unquotedQuery(input: string): string {
  return tokenizeQuery(input)
    .filter((segment) => !segment.quoted)
    .map((segment) => segment.raw)
    .join(' ')
}

/**
 * Parses simplified search query expressions.
 * Supports:
 * - Positive tags: #tag
 * - Negative tags: -#tag or !#tag
 * - OR operators: ||, |, or OR
 * - Exact phrases: "quoted text" or 'quoted text', matched literally as one term
 * - Plain text tokens
 */
export function parseQuery(input: string): ParsedQuery {
  const trimmed = input.trim()
  if (!trimmed) {
    return { tokens: [], isValid: true }
  }

  // Quoted phrases are literal; split unquoted `a||b` into OR-separated parts.
  const segments = tokenizeQuery(trimmed).flatMap((segment) =>
    segment.quoted || !segment.raw.includes('||')
      ? [segment]
      : segment.raw
          .split(/(\|\|)/)
          .filter(Boolean)
          .map((raw) => ({ raw, value: raw, quoted: false })),
  )
  const tokens: QueryToken[] = []
  let isValid = true

  for (const segment of segments) {
    const t = segment.raw
    if (segment.quoted) {
      if (segment.value.trim()) tokens.push({ type: 'text', value: segment.value, exact: true })
    } else if (t.startsWith('/') || t.toLowerCase().startsWith('dir:')) {
      const value = t.slice(t.startsWith('/') ? 1 : 4).replace(/^"|"$/g, '')
      if (!value) isValid = false
      tokens.push({ type: 'directory', value })
    } else if (t.startsWith('-#')) {
      tokens.push({ type: 'negativeTag', value: t.substring(2) })
    } else if (t.startsWith('!#')) {
      tokens.push({ type: 'negativeTag', value: t.substring(2) })
    } else if (t.startsWith('#')) {
      tokens.push({ type: 'tag', value: t.substring(1) })
    } else if (t === '||' || t === '|' || t.toLowerCase() === 'or') {
      tokens.push({ type: 'or', value: 'or' })
    } else {
      tokens.push({ type: 'text', value: t })
    }
  }

  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i].type === 'or') {
      if (i === 0 || i === tokens.length - 1) {
        isValid = false
      } else {
        const prev = tokens[i - 1].type
        const next = tokens[i + 1].type
        const validPrev =
          prev === 'tag' || prev === 'negativeTag' || prev === 'text' || prev === 'directory'
        const validNext =
          next === 'tag' || next === 'negativeTag' || next === 'text' || next === 'directory'
        if (!validPrev || !validNext) {
          isValid = false
        }
      }
    }
  }

  return { tokens, isValid }
}

/** Matches a folder filter at a query-token boundary, including saved legacy filters. */
export function hasDirectoryFilter(query: string): boolean {
  return /(?:^|\s)(?:\/|dir:)/i.test(unquotedQuery(query))
}
