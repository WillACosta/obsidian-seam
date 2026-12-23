import { Embed } from './core'

export type PreviewMetadata = { title?: string; description?: string; image?: string }
export type CachedPreview = PreviewMetadata & {
  /** When the metadata was last downloaded. */
  fetchedAt: number
  /** The preview block's own fields when the metadata was downloaded. */
  fingerprint: string
}
export type PreviewCacheStorage = {
  load(): Promise<unknown>
  save(entries: Record<string, CachedPreview>): Promise<void>
}

const DAY = 24 * 60 * 60 * 1000

/** Metadata is refreshed when the block's URL or customized fields change. */
export function previewFingerprint(embed: Embed): string {
  return JSON.stringify([embed.url, embed.title ?? '', embed.description ?? '', embed.image ?? ''])
}

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value ? value.slice(0, 1000) : undefined
}

function readEntries(data: unknown): Map<string, CachedPreview> {
  const entries = new Map<string, CachedPreview>()
  const stored = (data as { entries?: unknown } | null)?.entries
  if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return entries
  for (const [url, value] of Object.entries(stored as Record<string, unknown>)) {
    if (!value || typeof value !== 'object') continue
    const entry = value as Record<string, unknown>
    if (typeof entry.fetchedAt !== 'number' || typeof entry.fingerprint !== 'string') continue
    entries.set(url, {
      title: text(entry.title),
      description: text(entry.description),
      image: text(entry.image),
      fetchedAt: entry.fetchedAt,
      fingerprint: entry.fingerprint,
    })
  }
  return entries
}

/**
 * Keeps downloaded URL preview metadata on disk so previews render offline and right after
 * startup. Cached data is shown first and refreshed in the background when it is old or the
 * block changed. A failed download never replaces cached data and is retried later.
 */
export class PreviewCache {
  private entries = new Map<string, CachedPreview>()
  private pending = new Map<string, Promise<CachedPreview | null>>()
  private failures = new Map<string, number>()
  private saveTimer: number | null = null
  private dirty = false
  readonly ready: Promise<void>

  constructor(
    private storage: PreviewCacheStorage,
    private download: (url: string) => Promise<PreviewMetadata>,
    private options: {
      now?: () => number
      maxAge?: number
      retryDelay?: number
      limit?: number
      saveDelay?: number
    } = {},
  ) {
    this.ready = storage
      .load()
      .then((data) => {
        // Downloads that finished while loading are newer than the stored copy.
        for (const [url, entry] of readEntries(data))
          if (!this.entries.has(url)) this.entries.set(url, entry)
      })
      .catch(() => {})
  }

  private now(): number {
    return (this.options.now ?? Date.now)()
  }

  async cached(url: string): Promise<CachedPreview | undefined> {
    await this.ready
    return this.entries.get(url)
  }

  /** Whether the cached entry is missing, old, or was downloaded for different block fields. */
  needsRefresh(entry: CachedPreview | undefined, fingerprint: string): boolean {
    return (
      !entry ||
      entry.fingerprint !== fingerprint ||
      this.now() - entry.fetchedAt > (this.options.maxAge ?? 7 * DAY)
    )
  }

  /** Downloads fresh metadata once per URL at a time; resolves null when it is unavailable. */
  refresh(url: string, fingerprint: string): Promise<CachedPreview | null> {
    const existing = this.pending.get(url)
    if (existing) return existing
    const failedAt = this.failures.get(url)
    if (failedAt !== undefined && this.now() - failedAt < (this.options.retryDelay ?? 60_000))
      return Promise.resolve(null)
    const request = this.download(url)
      .then((metadata) => {
        this.failures.delete(url)
        const entry: CachedPreview = {
          title: text(metadata.title),
          description: text(metadata.description),
          image: text(metadata.image),
          fetchedAt: this.now(),
          fingerprint,
        }
        this.entries.delete(url)
        this.entries.set(url, entry)
        this.prune()
        this.scheduleSave()
        return entry
      })
      .catch(() => {
        this.failures.set(url, this.now())
        return null
      })
      .finally(() => this.pending.delete(url))
    this.pending.set(url, request)
    return request
  }

  /** Keep the most recently downloaded previews within the size limit. */
  private prune(): void {
    const limit = this.options.limit ?? 500
    const sorted = [...this.entries].sort((a, b) => b[1].fetchedAt - a[1].fetchedAt)
    for (const [url] of sorted.slice(limit)) this.entries.delete(url)
  }

  private scheduleSave(): void {
    this.dirty = true
    if (this.saveTimer !== null) return
    this.saveTimer = window.setTimeout(() => {
      this.saveTimer = null
      void this.flush()
    }, this.options.saveDelay ?? 1000)
  }

  async flush(): Promise<void> {
    if (this.saveTimer !== null) window.clearTimeout(this.saveTimer)
    this.saveTimer = null
    if (!this.dirty) return
    this.dirty = false
    await this.ready
    // A read-only cache must not prevent a successful preview.
    await this.storage.save(Object.fromEntries(this.entries)).catch(() => {})
  }
}
