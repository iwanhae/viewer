import { useCallback, useEffect, useRef } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PageTopBar } from '../components/PageTopBar'
import { CrossIcon, SearchIcon } from '../components/IslandIcons'
import { THUMBNAIL_WIDTH, imageByHashUrl, type AlbumSearchItem } from '../api/client'
import { useAlbumSearch } from '../hooks/useAlbumSearch'
import { formatBytes } from '../utils/format'
import '../styles/search.css'
import './albumSearch.css'

const SEARCH_LIMIT = 40
const SKELETON_COUNT = 12

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
})

function formatCreatedAt(value: string): string {
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) {
    return value
  }
  return dateFormatter.format(parsed)
}

function AlbumCard({ item, returnTo }: { item: AlbumSearchItem; returnTo: string }) {
  const name = item.originalFilename || '(untitled album)'
  return (
    <li>
      <Link
        className="album-card"
        to={`/album/${item.albumId}`}
        state={{ from: returnTo }}
        data-testid="album-search-item"
      >
        <div className={`album-card-cover${item.cover ? '' : ' is-empty'}`}>
          {item.cover && (
            <img
              src={imageByHashUrl(item.cover.hash, THUMBNAIL_WIDTH)}
              alt=""
              width={item.cover.w}
              height={item.cover.h}
              loading="lazy"
              decoding="async"
            />
          )}
        </div>
        <p className="album-card-name">{name}</p>
        <p className="album-card-meta tnum">
          {item.photoCount} photos · {formatBytes(item.sizeBytes)} · {formatCreatedAt(item.createdAt)}
        </p>
      </Link>
    </li>
  )
}

function SkeletonGrid() {
  return (
    <ul className="album-card-grid" aria-hidden="true" data-testid="album-search-loading">
      {Array.from({ length: SKELETON_COUNT }, (_, index) => (
        <li key={index}>
          <div className="album-card is-skeleton">
            <div className="album-card-cover skeleton" />
            <div className="skeleton-line skeleton" />
            <div className="skeleton-line is-short skeleton" />
          </div>
        </li>
      ))}
    </ul>
  )
}

export function AlbumSearchPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const query = searchParams.get('q') ?? ''
  const inputRef = useRef<HTMLInputElement | null>(null)
  const { items, status, error, refresh } = useAlbumSearch(query, SEARCH_LIMIT)

  const setQuery = useCallback(
    (nextQuery: string) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          if (nextQuery.length > 0) {
            next.set('q', nextQuery)
          } else {
            next.delete('q')
          }
          return next
        },
        { replace: true },
      )
    },
    [setSearchParams],
  )

  // "/" focuses the search field from anywhere on the page, unless the
  // keystroke is already going into some text input.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== '/') return
      const target = event.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return
      }
      event.preventDefault()
      inputRef.current?.focus()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const onInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape' && query.length > 0) {
      setQuery('')
    }
  }

  const hasQuery = query.trim().length > 0
  const isSearching = status === 'loading'
  const isTruncated = items.length >= SEARCH_LIMIT
  const sectionLabel = hasQuery ? 'Results' : 'Recent albums'
  const returnTo = query.length > 0 ? `/albums/find?${new URLSearchParams({ q: query }).toString()}` : '/albums/find'

  return (
    <div className="page-shell" data-testid="album-search-page">
      <div className="page-shell-inner">
        <PageTopBar title="Find albums" />

        <div className="search-field">
          <SearchIcon className="search-field-icon" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={onInputKeyDown}
            placeholder="Search album names…"
            aria-label="Search albums by name"
            autoComplete="off"
            spellCheck={false}
            data-testid="album-search-input"
          />
          {query.length > 0 && (
            <button
              type="button"
              className="search-clear"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              data-testid="album-search-clear"
            >
              <CrossIcon />
            </button>
          )}
        </div>

        <div className="search-toolbar">
          <p className="search-section">{sectionLabel}</p>
          <p className="search-count tnum" role="status">
            {isSearching
              ? 'Searching…'
              : status === 'ready'
                ? `${items.length} albums${isTruncated ? ' · most recent matches' : ''}`
                : ''}
          </p>
        </div>

        {status === 'error' && (
          <div className="state-block" data-testid="album-search-error">
            <p className="state-message state-message-error">{error}</p>
            <button type="button" className="btn btn-secondary" onClick={refresh}>
              Try again
            </button>
          </div>
        )}

        {status === 'ready' && items.length === 0 && hasQuery && (
          <div className="state-block" data-testid="album-search-empty">
            <p className="state-message">No album name contains “{query.trim()}”.</p>
            <button type="button" className="btn btn-secondary" onClick={() => setQuery('')}>
              Clear search
            </button>
          </div>
        )}

        {status === 'ready' && items.length === 0 && !hasQuery && (
          <div className="state-block" data-testid="album-search-no-albums">
            <p className="state-message">No albums yet. Upload a ZIP to start the archive.</p>
            <Link className="btn btn-primary" to="/upload">
              Upload
            </Link>
          </div>
        )}

        {isSearching && items.length === 0 && <SkeletonGrid />}

        {items.length > 0 && (
          <ul className="album-card-grid" data-testid="album-search-list">
            {items.map((item) => (
              <AlbumCard key={item.albumId} item={item} returnTo={returnTo} />
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
