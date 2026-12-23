import { AbstractInputSuggest, App, setIcon, TFolder } from 'obsidian'
import { SearchService } from '../search/SearchService'
import { tokenizeQuery } from '../search/QueryParser'

interface TagSuggestion {
  tag: string
  excluded: boolean
  directory?: boolean
}

export function getTagInputContext(query: string): { prefix: string; excluded: boolean } | null {
  // A # inside a quoted phrase is literal text, not a tag being typed.
  const segments = tokenizeQuery(query)
  if (/\S$/.test(query) && segments[segments.length - 1]?.quoted) return null
  const token = query.split(/\s+/).pop() ?? ''
  const excluded = token.startsWith('!#')
  if (!token.startsWith('#') && !excluded) return null
  return { prefix: excluded ? token.slice(2) : token.slice(1), excluded }
}

export function getTagSuggestions(
  searchService: SearchService,
  query: string,
  excludedTags: string[] = [],
): TagSuggestion[] {
  const context = getTagInputContext(query)
  if (!context) return []
  const selected = query
    .split(/\s+/)
    .filter((part) => part.startsWith('#') || part.startsWith('!#'))
    .map((part) => part.replace(/^!?#/, '').toLowerCase())
    .filter((tag) => tag !== context.prefix.toLowerCase())
  return searchService
    .getTagsMatchingPrefix(context.prefix, [...selected, ...excludedTags])
    .map((tag) => ({ tag, excluded: context.excluded }))
}

/** Reusable tag-query completion for palette and settings inputs. */
export class TagFilterSuggest extends AbstractInputSuggest<TagSuggestion> {
  constructor(
    app: App,
    inputEl: HTMLInputElement,
    private readonly searchService: SearchService,
    private readonly onChange?: (value: string) => void,
    private readonly showIcons = true,
  ) {
    super(app, inputEl)
    this.limit = 100
  }

  getSuggestions(query: string): TagSuggestion[] {
    const directory = query.match(/(?:^|\s)(?:\/|dir:)(?:"([^"]*)|([^\s]*))$/i)
    if (directory) {
      const prefix = (directory[1] ?? directory[2]).toLowerCase()
      return this.app.vault
        .getAllLoadedFiles()
        .filter(
          (file): file is TFolder =>
            file instanceof TFolder && Boolean(file.path) && file.path !== '/',
        )
        .filter((folder) => folder.path.toLowerCase().includes(prefix))
        .slice(0, this.limit)
        .map((folder) => ({ tag: folder.path, excluded: false, directory: true }))
    }
    return getTagSuggestions(this.searchService, query)
  }

  renderSuggestion(value: TagSuggestion, el: HTMLElement): void {
    el.addClass('seam-tag-filter-suggest-item')
    if (this.showIcons) {
      const icon = el.createSpan({ cls: 'seam-path-suggest-icon' })
      setIcon(icon, value.directory ? 'folder' : 'hash')
    }
    el.createSpan({ text: `${value.excluded ? '!' : ''}${value.tag}` })
  }

  selectSuggestion(value: TagSuggestion, evt: MouseEvent | KeyboardEvent): void {
    const current = this.getValue()
    if (value.directory) {
      const next =
        current.replace(
          /(?:\/|dir:)(?:"[^"]*|\S*)$/i,
          `/${value.tag.includes(' ') ? JSON.stringify(value.tag) : value.tag}`,
        ) + ' '
      this.setValue(next)
      this.onChange?.(next)
      this.close()
      return
    }
    const parts = current.split(/(\s+)/)
    let index = parts.length - 1
    while (index >= 0 && /^\s+$/.test(parts[index])) index--
    parts[index] = `${value.excluded ? '!' : ''}#${value.tag}`
    const next = `${parts.join('')} `
    this.setValue(next)
    this.onChange?.(next)
    super.selectSuggestion(value, evt)
  }
}
