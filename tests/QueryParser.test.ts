import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import './mocks/obsidian'
import {
  hasDirectoryFilter,
  parseQuery,
  tokenizeQuery,
  unquotedQuery,
} from '../src/search/QueryParser'
import { normalizeTextQuery, parseSpecialSearch } from '../src/search/SearchService'

describe('QueryParser', () => {
  it('parses empty query', () => {
    const result = parseQuery('')
    assert.equal(result.isValid, true)
    assert.equal(result.tokens.length, 0)
  })

  it('parses single positive tag', () => {
    const result = parseQuery('#electronics')
    assert.equal(result.isValid, true)
    assert.deepEqual(result.tokens, [{ type: 'tag', value: 'electronics' }])
  })

  it('parses partial/prefix tag', () => {
    const result = parseQuery('#ele')
    assert.equal(result.isValid, true)
    assert.deepEqual(result.tokens, [{ type: 'tag', value: 'ele' }])
  })

  it('parses negative tag', () => {
    const result = parseQuery('-#archived')
    assert.equal(result.isValid, true)
    assert.deepEqual(result.tokens, [{ type: 'negativeTag', value: 'archived' }])
  })

  it('parses exclamation-prefixed negative tags', () => {
    const result = parseQuery('#projects/seam #todo !#archived')
    assert.equal(result.isValid, true)
    assert.deepEqual(result.tokens, [
      { type: 'tag', value: 'projects/seam' },
      { type: 'tag', value: 'todo' },
      { type: 'negativeTag', value: 'archived' },
    ])
  })

  it('parses multiple tags (AND logic)', () => {
    const result = parseQuery('#electronics -#archived #kicad')
    assert.equal(result.isValid, true)
    assert.deepEqual(result.tokens, [
      { type: 'tag', value: 'electronics' },
      { type: 'negativeTag', value: 'archived' },
      { type: 'tag', value: 'kicad' },
    ])
  })

  it('parses OR queries with || operator', () => {
    const result = parseQuery('#electronics || #zmk')
    assert.equal(result.isValid, true)
    assert.deepEqual(result.tokens, [
      { type: 'tag', value: 'electronics' },
      { type: 'or', value: 'or' },
      { type: 'tag', value: 'zmk' },
    ])
  })

  it('parses || operator without spaces (#a||#b)', () => {
    const result = parseQuery('#electronics||#zmk')
    assert.equal(result.isValid, true)
    assert.deepEqual(result.tokens, [
      { type: 'tag', value: 'electronics' },
      { type: 'or', value: 'or' },
      { type: 'tag', value: 'zmk' },
    ])
  })

  it('parses single | operator', () => {
    const result = parseQuery('#electronics | #zmk')
    assert.equal(result.isValid, true)
    assert.deepEqual(result.tokens, [
      { type: 'tag', value: 'electronics' },
      { type: 'or', value: 'or' },
      { type: 'tag', value: 'zmk' },
    ])
  })

  it('parses OR queries with text OR', () => {
    const result = parseQuery('#electronics OR #zmk')
    assert.equal(result.isValid, true)
    assert.deepEqual(result.tokens, [
      { type: 'tag', value: 'electronics' },
      { type: 'or', value: 'or' },
      { type: 'tag', value: 'zmk' },
    ])
  })

  it('handles case-insensitive OR operator', () => {
    const result = parseQuery('#electronics or #zmk')
    assert.equal(result.isValid, true)
    assert.deepEqual(result.tokens, [
      { type: 'tag', value: 'electronics' },
      { type: 'or', value: 'or' },
      { type: 'tag', value: 'zmk' },
    ])
  })

  it('flags invalid queries starting with ||', () => {
    const result = parseQuery('|| #electronics')
    assert.equal(result.isValid, false)
  })

  it('flags invalid queries ending with ||', () => {
    const result = parseQuery('#electronics ||')
    assert.equal(result.isValid, false)
  })

  it('flags consecutive || operators', () => {
    const result = parseQuery('#a || || #b')
    assert.equal(result.isValid, false)
  })

  it('parses plain text search', () => {
    const result = parseQuery('Dormin Note')
    assert.equal(result.isValid, true)
    assert.deepEqual(result.tokens, [
      { type: 'text', value: 'Dormin' },
      { type: 'text', value: 'Note' },
    ])
  })

  it('normalizes a quoted exact phrase without changing unquoted text', () => {
    assert.equal(normalizeTextQuery('"KiCad is a PCB editor app"'), 'KiCad is a PCB editor app')
    assert.equal(normalizeTextQuery('KiCad is a PCB editor app'), 'KiCad is a PCB editor app')
  })

  it('parses supported special searches and their optional text query', () => {
    assert.deepEqual(parseSpecialSearch('@todo'), { search: 'todo', textQuery: '' })
    assert.deepEqual(parseSpecialSearch('@docs "project brief"'), {
      search: 'docs',
      textQuery: 'project brief',
    })
    assert.deepEqual(parseSpecialSearch('@recent Hyperion'), {
      search: 'recent',
      textQuery: 'Hyperion',
    })
    assert.deepEqual(parseSpecialSearch('@today'), { search: 'today', textQuery: '' })
    assert.deepEqual(parseSpecialSearch('@yesterday planning'), {
      search: 'yesterday',
      textQuery: 'planning',
    })
    assert.deepEqual(parseSpecialSearch('@last20Days project'), {
      search: 'lastDays',
      textQuery: 'project',
      days: 20,
    })
    assert.deepEqual(parseSpecialSearch('@last0Days'), { search: null, textQuery: '@last0Days' })
    assert.deepEqual(parseSpecialSearch('@ocr'), { search: null, textQuery: '@ocr' })
    assert.deepEqual(parseSpecialSearch('@unknown'), { search: null, textQuery: '@unknown' })
  })
})

// TagFilterSuggest extends an Obsidian class that the shared mock leaves out.
Object.assign(require.cache['obsidian']!.exports, { AbstractInputSuggest: class {} })
const { getTagInputContext } = require('../src/ui/TagFilterSuggest')

describe('Exact phrase search', () => {
  it('keeps double- and single-quoted phrases as one literal text token', () => {
    for (const query of ['"spec driven - sdd"', "'spec driven - sdd'"]) {
      assert.deepEqual(parseQuery(query).tokens, [
        { type: 'text', value: 'spec driven - sdd', exact: true },
      ])
      assert.equal(normalizeTextQuery(query), 'spec driven - sdd')
    }
  })

  it('treats operators inside quotes as text and combines phrases with filters', () => {
    const result = parseQuery('#work "C# or -#notes" || /"My Folder" \'a|b\'')
    assert.equal(result.isValid, true)
    assert.deepEqual(result.tokens, [
      { type: 'tag', value: 'work' },
      { type: 'text', value: 'C# or -#notes', exact: true },
      { type: 'or', value: 'or' },
      { type: 'directory', value: 'My Folder' },
      { type: 'text', value: 'a|b', exact: true },
    ])
  })

  it('keeps apostrophes inside words and unclosed phrases while typing', () => {
    assert.deepEqual(
      tokenizeQuery("don't stop").map((segment) => segment.value),
      ["don't", 'stop'],
    )
    assert.equal(normalizeTextQuery("don't stop"), "don't stop")
    assert.equal(normalizeTextQuery('"spec driven - s'), 'spec driven - s')
    assert.equal(normalizeTextQuery('notes "spec driven"'), 'notes spec driven')
  })

  it('ignores # and folder syntax inside quotes when routing searches', () => {
    assert.equal(unquotedQuery('"C# basics" #dev'), '#dev')
    assert.equal(hasDirectoryFilter('"a /b"'), false)
    assert.equal(hasDirectoryFilter('/"My Folder" "x"'), true)
    assert.equal(getTagInputContext('"spec #dr'), null)
    assert.deepEqual(getTagInputContext('"spec" #dr'), { prefix: 'dr', excluded: false })
  })
})
