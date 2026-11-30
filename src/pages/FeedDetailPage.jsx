import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { MapPin, Pencil, Trash2 } from 'lucide-react'
import Avatar from '../components/Avatar'
import Comments from '../components/Comments'
import LikeButton from '../components/LikeButton'
import NearbyRecommendations from '../components/NearbyRecommendations'
import PageHeader from '../components/PageHeader'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { deleteFeed, fetchFeed } from '../lib/api'
import { formatStamp } from '../lib/date'

/** 피드 게시물 상세 - 사진 / 캡션 / 장소 / 좋아요 / 댓글 */
export default function FeedDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { profile } = useAuth()
  const toast = useToast()
  const [feed, setFeed] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchFeed(id)
      .then(setFeed)
      .catch((e) => toast(e.message, 'error'))
      .finally(() => setLoading(false))
  }, [id, toast])

  if (loading) return <div className="page"><p className="muted center">불러오는 중...</p></div>
  if (!feed)
    return (
      <div className="page">
        <PageHeader back title="게시물" />
        <div className="empty">
          <p>삭제되었거나 없는 게시물이에요</p>
          <Link to="/feed" className="btn btn-soft">피드로 가기</Link>
        </div>
      </div>
    )

  const mine = feed.user_id === profile.id

  const remove = async () => {
    if (!window.confirm('이 게시물을 삭제할까요? 댓글도 함께 삭제돼요.')) return
    try {
      await deleteFeed(feed.id)
      toast('게시물을 삭제했어요')
      navigate('/feed', { replace: true })
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  return (
    <div className="page feed-detail">
      <PageHeader
        back
        title="게시물"
        actions={
          mine && (
            <>
              <Link to={`/feed/${feed.id}/edit`} className="icon-btn" aria-label="수정">
                <Pencil size={19} />
              </Link>
              <button type="button" className="icon-btn danger" onClick={remove} aria-label="삭제">
                <Trash2 size={19} />
              </button>
            </>
          )
        }
      />

      <article className="feed-card">
        <header className="feed-card-head">
          <Avatar user={feed.author} size={40} />
          <div className="feed-author">
            <strong>{feed.author?.display_name}</strong>
            {feed.place_name && (
              <span className="feed-place">
                <MapPin size={12} /> {feed.place_name}
              </span>
            )}
          </div>
        </header>
        <div className="feed-media square">
          <img src={feed.image_url} alt="" />
        </div>
        <footer className="feed-body">
          <div className="feed-actions">
            <LikeButton feed={feed} />
          </div>
          {feed.caption && (
            <p className="feed-caption-line full">
              <strong>{feed.author?.display_name}</strong> {feed.caption}
            </p>
          )}
          <time className="feed-time">
            {formatStamp(feed.created_at)}
            {feed.updated_at !== feed.created_at && ' · 수정됨'}
          </time>
        </footer>
      </article>

      {feed.place_lat != null && (
        <section className="detail-card">
          <div className="section-head">
            <h3>📍 {feed.place_name} 근처 둘러보기</h3>
          </div>
          <NearbyRecommendations place={{ name: feed.place_name, lat: feed.place_lat, lng: feed.place_lng }} limit={5} />
        </section>
      )}

      <Comments feed={feed} />
    </div>
  )
}
