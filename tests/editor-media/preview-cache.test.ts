import '../mocks/obsidian'
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import {
  CachedPreview,
  PreviewCache,
  PreviewMetadata,
  previewFingerprint,
} from '../../src/editor-media/preview-cache'

const url = 'https://example.com/a'
const embed = { url, style: 'card' as const }

function setup(stored: unknown = null) {
  let now = 1_000
  let saved: Record<string, CachedPreview> | null = null
  let downloads = 0
  let next: () => Promise<PreviewMetadata> = async () => ({ title: 'Fresh', image: 'https://i/x' })
  const cache = new PreviewCache(
    {
      load: async () => stored,
      save: async (entries) => {
        saved = entries
      },
    },
    () => {
      downloads++
      return next()
    },
    { now: () => now, maxAge: 100, retryDelay: 50, limit: 2, saveDelay: 0 },
  )
  return {
    cache,
    advance: (ms: number) => (now += ms),
    saved: () => saved,
    downloads: () => downloads,
    respond: (fn: () => Promise<PreviewMetadata>) => (next = fn),
  }
}

test('previews downloaded in an earlier session render from disk without a request', async () => {
  const fingerprint = previewFingerprint(embed)
  const { cache, downloads } = setup({
    version: 1,
    entries: { [url]: { title: 'Stored', fetchedAt: 990, fingerprint } },
  })
  const cached = await cache.cached(url)
  assert.equal(cached?.title, 'Stored')
  assert.equal(cache.needsRefresh(cached, fingerprint), false)
  assert.equal(downloads(), 0)
})

test('changed block fields or old entries are refreshed and saved', async () => {
  const { cache, advance, saved } = setup({
    version: 1,
    entries: {
      [url]: { title: 'Stored', fetchedAt: 1_000, fingerprint: previewFingerprint(embed) },
    },
  })
  const cached = await cache.cached(url)
  const edited = previewFingerprint({ ...embed, title: 'Custom' })
  assert.equal(cache.needsRefresh(cached, edited), true)
  advance(101)
  assert.equal(cache.needsRefresh(cached, previewFingerprint(embed)), true)
  const fresh = await cache.refresh(url, edited)
  assert.equal(fresh?.title, 'Fresh')
  assert.equal(fresh?.fingerprint, edited)
  await cache.flush()
  assert.equal(saved()?.[url].title, 'Fresh')
})

test('a failed download keeps the cached preview and waits before retrying', async () => {
  const fingerprint = previewFingerprint(embed)
  const { cache, advance, downloads, respond } = setup({
    version: 1,
    entries: { [url]: { title: 'Stored', fetchedAt: 0, fingerprint } },
  })
  respond(async () => {
    throw new Error('offline')
  })
  assert.equal(await cache.refresh(url, fingerprint), null)
  assert.equal((await cache.cached(url))?.title, 'Stored')
  assert.equal(await cache.refresh(url, fingerprint), null)
  assert.equal(downloads(), 1, 'no immediate retry storm')
  advance(51)
  respond(async () => ({ title: 'Back online' }))
  assert.equal((await cache.refresh(url, fingerprint))?.title, 'Back online')
})

test('concurrent renders share one download and the cache stays within its limit', async () => {
  const { cache, advance, downloads } = setup()
  const fingerprint = previewFingerprint(embed)
  await Promise.all([cache.refresh(url, fingerprint), cache.refresh(url, fingerprint)])
  assert.equal(downloads(), 1)
  for (const path of ['b', 'c']) {
    advance(1)
    await cache.refresh(`https://example.com/${path}`, fingerprint)
  }
  assert.equal(await cache.cached(url), undefined, 'oldest entry pruned')
  assert.ok(await cache.cached('https://example.com/c'))
})

test('malformed or unreadable storage starts with an empty cache', async () => {
  for (const stored of [null, 'oops', { entries: [] }, { entries: { [url]: { title: 1 } } }]) {
    const { cache } = setup(stored)
    assert.equal(await cache.cached(url), undefined)
  }
  const failing = new PreviewCache(
    { load: () => Promise.reject(new Error('read-only')), save: async () => {} },
    async () => ({}),
  )
  assert.equal(await failing.cached(url), undefined)
})
