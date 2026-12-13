import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { THUMBNAIL_WIDTH, imageByHashUrl, seedCachedAlbum, type AlbumIndex } from '../api/client'
import { useAlbum } from '../hooks/useAlbum'
import { useRecommendations } from '../hooks/useRecommendations'
import { MasonryWall } from '../components/MasonryWall'
import { COLUMN_OPTIONS, pageForPhotoIndex } from '../utils/albumPaging'
import { readNumberPreference, writeNumberPreference } from '../utils/storage'
import { BottomIsland } from '../components/BottomIsland'
import { BackToAlbumIcon, ColumnsIcon, NextIcon, PrevIcon, SearchIcon } from '../components/IslandIcons'
import { StateScreen } from '../components/StateScreen'

const recommendationLimit = 48
const PHOTO_RECOMMEND_COLUMNS_KEY = 'photo_recommend_columns'
const DEFAULT_RECOMMEND_COLUMNS = 3

export function PhotoPage() {
  const { albumId = '', photoIndex: rawPhotoIndex = '' } = useParams<{
    albumId: string
    photoIndex: string
  }>()
  const navigate = useNavigate()
  const location = useLocation()
  const rawFrom = (location.state as { from?: unknown } | null)?.from
  const from = typeof rawFrom === 'string' && rawFrom.startsWith('/') ? rawFrom : null
  const isFromSearch = from !== null && from.startsWith('/search')

  const photoIndex = useMemo(() => {
    if (!rawPhotoIndex) return null
    const parsed = Number(rawPhotoIndex)
    if (!Number.isInteger(parsed) || parsed < 0) return null
    return parsed
  }, [rawPhotoIndex])

  const locationAlbum = useMemo(() => {
    const state = location.state as { album?: AlbumIndex } | null
    const candidate = state?.album
    if (!candidate || candidate.albumId !== albumId) {
      return null
    }
    seedCachedAlbum(candidate)
    return candidate
  }, [location.state, albumId])

  const { album, loading, error } = useAlbum(albumId, locationAlbum)
  const [recommendationColumnCount, setRecommendationColumnCount] = useState(() =>
    readNumberPreference(
      PHOTO_RECOMMEND_COLUMNS_KEY,
      COLUMN_OPTIONS,
      DEFAULT_RECOMMEND_COLUMNS,
    ),
  )

  const photo = useMemo(() => {
    if (!album || photoIndex === null) return null
    return album.photos.find((item) => item.i === photoIndex) ?? null
  }, [album, photoIndex])

  const createdAtLabel = useMemo(() => {
    if (!album) return ''
    const parsed = new Date(album.createdAt)
    if (Number.isNaN(parsed.getTime())) return album.createdAt
    return parsed.toLocaleString()
  }, [album])

  const {
    items: recommendations,
    status: recommendationLoadStatus,
    error: recommendationError,
  } = useRecommendations(album?.albumId ?? '', photo?.i ?? null, recommendationLimit)

  const isRecommendationLoading = recommendationLoadStatus === 'loading'

  useEffect(() => {
    if (typeof window === 'undefined') return
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [albumId, photoIndex])

  if (!albumId) {
    return (
      <StateScreen
        message="Missing album ID"
        isError
        actions={
          <Link className="btn btn-secondary" to="/">
            Back to wall
          </Link>
        }
      />
    )
  }
  if (photoIndex === null) {
    return (
      <StateScreen
        message="Invalid photo index"
        isError
        actions={
          <Link className="btn btn-secondary" to={`/album/${albumId}`}>
            Back to album
          </Link>
        }
      />
    )
  }
  if (error) {
    return (
      <StateScreen
        message={error}
        isError
        actions={
          <Link className="btn btn-secondary" to={`/album/${albumId}`}>
            Back to album
          </Link>
        }
      />
    )
  }
  if (loading && !album) {
    return <StateScreen message="Loading photo..." />
  }
  if (!album) {
    return <StateScreen message="Loading photo..." />
  }
  if (!photo) {
    return (
      <StateScreen
        message="Photo not found"
        isError
        actions={
          <Link className="btn btn-secondary" to={`/album/${albumId}`}>
            Back to album
          </Link>
        }
      />
    )
  }

  const photoPosition = album.photos.findIndex((item) => item.i === photo.i)
  const totalPhotos = album.photos.length
  const currentPhotoNumber = photoPosition >= 0 ? photoPosition + 1 : photo.i + 1
  const prevPhotoIndex = photoPosition > 0 ? album.photos[photoPosition - 1]?.i : null
  const nextPhotoIndex = photoPosition >= 0 && photoPosition < totalPhotos - 1 ? album.photos[photoPosition + 1]?.i : null

  const onChangePhoto = (nextIndex: number) => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' })
    }
    navigate(`/album/${album.albumId}/${nextIndex}`, {
      state: { album, ...(from ? { from } : {}) },
    })
  }

  return (
    <div className="photo-page" data-testid="photo-page">
      <div className="photo-shell">
        <a
          className="photo-view-image-link"
          href={imageByHashUrl(photo.hash)}
          target="_blank"
          rel="noopener noreferrer"
          data-testid="photo-image-original-link"
        >
          <img
            className="photo-view-image"
            src={imageByHashUrl(photo.hash)}
            alt={photo.name || `Photo ${photo.i + 1}`}
          />
        </a>
        <aside className="photo-panel">
          <p className="photo-context">
            Album {album.albumId} / Photo {photo.i + 1}
          </p>
          <h1 className="photo-title">{photo.name || `Photo ${photo.i + 1}`}</h1>
          <dl className="photo-meta-list">
            <div className="photo-meta-item">
              <dt>Filename</dt>
              <dd>{photo.name || '-'}</dd>
            </div>
            <div className="photo-meta-item">
              <dt>Dimensions</dt>
              <dd>
                {photo.w} x {photo.h}
              </dd>
            </div>
            <div className="photo-meta-item">
              <dt>Aspect ratio</dt>
              <dd>{photo.ratio.toFixed(2)}</dd>
            </div>
            <div className="photo-meta-item">
              <dt>Created</dt>
              <dd>{createdAtLabel}</dd>
            </div>
            <div className="photo-meta-item">
              <dt>Album ID</dt>
              <dd>{album.albumId}</dd>
            </div>
            <div className="photo-meta-item">
              <dt>Zero-based index</dt>
              <dd>{photo.i}</dd>
            </div>
          </dl>
          <section className="photo-recommendations" data-testid="photo-recommendations">
            <div className="photo-recommendations-header">
              <h2 className="photo-recommendations-title">Similar images</h2>
              <p className="photo-recommendations-meta">
                {recommendations.length} shown
                {isRecommendationLoading ? '  Loading...' : ''}
              </p>
            </div>
            {recommendationLoadStatus === 'loading' && (
              <p className="photo-recommendations-note">Finding similar images...</p>
            )}
            {recommendationError && (
              <p className="photo-recommendations-note">Recommendations unavailable right now.</p>
            )}
            {recommendationLoadStatus === 'ready' && recommendations.length === 0 && (
              <p className="photo-recommendations-note">No similar images found yet.</p>
            )}
            {recommendations.length > 0 && (
              <MasonryWall
                items={recommendations}
                columnCount={recommendationColumnCount}
                getItemWeight={(item) => item.h / Math.max(item.w, 1)}
                renderItem={(item) => (
                  <button
                    className="photo-recommendation-tile"
                    onClick={() => navigate(`/album/${item.albumId}/${item.i}`)}
                    aria-label={`Open similar image ${item.i + 1}`}
                    data-testid="photo-recommendation-tile"
                  >
                    <img
                      src={imageByHashUrl(item.hash, THUMBNAIL_WIDTH)}
                      alt=""
                      loading="lazy"
                      style={{
                        aspectRatio: `${item.w} / ${item.h}`,
                      }}
                    />
                  </button>
                )}
                getItemKey={(item) => `${item.albumId}-${item.i}`}
                containerClassName="photo-recommendation-grid"
                containerTestId="photo-recommendation-grid"
                columnTestId="photo-recommendation-column"
              />
            )}
          </section>
        </aside>
      </div>
      <BottomIsland
        className="photo-bottom-island"
        actions={[
          {
            id: 'photo-prev',
            icon: <PrevIcon />,
            ariaLabel: 'Previous photo',
            tooltip: 'Previous photo',
            testId: 'photo-prev',
            onClick: () => {
              if (prevPhotoIndex === null || prevPhotoIndex === undefined) return
              onChangePhoto(prevPhotoIndex)
            },
            disabled: prevPhotoIndex === null || prevPhotoIndex === undefined,
          },
          {
            id: 'photo-columns',
            icon: <ColumnsIcon />,
            ariaLabel: 'Change similar image columns',
            tooltip: 'Columns',
            testId: 'photo-columns-toggle',
            renderPopup: ({ close }) => (
              <div className="bottom-island-popup-grid" data-testid="photo-columns-popup">
                {COLUMN_OPTIONS.map((option) => (
                  <button
                    type="button"
                    key={option}
                    className={`bottom-island-popup-option ${option === recommendationColumnCount ? 'active' : ''}`.trim()}
                    data-testid={`photo-columns-${option}`}
                    onClick={() => {
                      setRecommendationColumnCount(option)
                      writeNumberPreference(PHOTO_RECOMMEND_COLUMNS_KEY, option)
                      close()
                    }}
                  >
                    {option}
                  </button>
                ))}
              </div>
            ),
          },
          {
            kind: 'indicator',
            id: 'photo-index-indicator',
            label: (
              <span>
                {currentPhotoNumber} / {totalPhotos}
              </span>
            ),
            testId: 'photo-index-indicator',
            ariaLabel: `Photo ${currentPhotoNumber} of ${totalPhotos}`,
          },
          {
            id: 'photo-back',
            icon: <BackToAlbumIcon />,
            ariaLabel: 'Back to album',
            tooltip: 'Album',
            testId: 'photo-back',
            onClick: () =>
              navigate(`/album/${album.albumId}?i=${photo.i}&p=${pageForPhotoIndex(photo.i)}`, {
                state: from && !isFromSearch ? { from } : undefined,
              }),
          },
          ...(isFromSearch && from
            ? [
                {
                  id: 'photo-back-search',
                  icon: <SearchIcon className="bottom-island-icon" />,
                  ariaLabel: 'Back to search results',
                  tooltip: 'Search',
                  testId: 'photo-back-search',
                  onClick: () => navigate(from),
                },
              ]
            : []),
          {
            id: 'photo-next',
            icon: <NextIcon />,
            ariaLabel: 'Next photo',
            tooltip: 'Next photo',
            testId: 'photo-next',
            onClick: () => {
              if (nextPhotoIndex === null || nextPhotoIndex === undefined) return
              onChangePhoto(nextPhotoIndex)
            },
            disabled: nextPhotoIndex === null || nextPhotoIndex === undefined,
          },
        ]}
      />
    </div>
  )
}
