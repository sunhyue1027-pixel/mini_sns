import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, Clock, MessageCircle, Plus, RefreshCw, Sparkles } from 'lucide-react'
import Avatar from '../components/Avatar'
import LikeButton from '../components/LikeButton'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { fetchFeed } from '../lib/api'
import { formatDateKo, formatStamp, formatTimeRange, relativeDay } from '../lib/date'

/** SNS 피드 - 모두가 공개한 일정 게시물 (이미지 · 캡션 · 좋아요 · 댓글) */
export default function FeedPage() {
  const { profile } = useAuth()
  const toast = useToast()
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setPosts(await fetchFeed())
    } catch (e) {
      toast(`피드를 불러오지 못했어요: ${e.message}`, 'error')
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    load()
  }, [load])

  return (
    <div className="page feed-page">
      <header className="feed-header">
        <div>
          <p className="page-subtitle">모두의 일정 이야기</p>
          <h1 className="page-title">피드</h1>
        </div>
        <button type="button" className="icon-btn" onClick={load} aria-label="새로고침">
          <RefreshCw size={20} className={loading ? 'spin' : ''} />
        </button>
      </header>

      <Link to="/posts/new?public=1" className="feed-compose">
        <Avatar user={profile} size={42} />
        <span>오늘의 일정을 공유해 보세요</span>
        <span className="feed-compose-btn"><Plus size={18} /></span>
      </Link>

      {!loading && posts.length === 0 && (
        <div className="empty">
          <Sparkles size={36} aria-hidden />
          <p>아직 공유된 일정이 없어요<br />일정 작성 시 <b>피드에 공개</b>를 켜보세요</p>
        </div>
      )}

      <div className="feed-list">
        {posts.map((p) => {
          const color = p.color || p.category?.color
          const mine = p.user_id === profile.id
          return (
            <article key={p.id} className="feed-card" style={{ '--tag-color': color }}>
              <header className="feed-card-head">
                <Avatar user={p.author} size={40} />
                <div className="feed-author">
                  <strong>
                    {p.author?.display_name ?? '알 수 없음'}
                    {mine && <span className="author-badge">나</span>}
                  </strong>
                  <time>{formatStamp(p.created_at)}</time>
                </div>
                {p.category && <span className="tag">{p.category.name}</span>}
              </header>

              <Link to={`/posts/${p.id}`} className="feed-card-link">
                {p.image_url ? (
                  <div className="feed-media">
                    <img src={p.image_url} alt="" loading="lazy" />
                    <span className="feed-date-badge">
                      <CalendarDays size={13} /> {formatDateKo(p.start_date)}
                    </span>
                  </div>
                ) : (
                  <div className="feed-media placeholder">
                    <span className="feed-big-date">
                      <em>{relativeDay(p.start_date)}</em>
                      {formatDateKo(p.start_date)}
                    </span>
                  </div>
                )}
                <div className="feed-text">
                  <h2>{p.title}</h2>
                  <p className="feed-when">
                    <Clock size={13} /> {formatTimeRange(p.start_time, p.end_time)}
                    {p.is_done && <span className="done-badge">완료 ✓</span>}
                  </p>
                  {p.caption && <p className="feed-caption">{p.caption}</p>}
                </div>
              </Link>

              <footer className="feed-actions">
                <LikeButton post={p} />
                <Link to={`/posts/${p.id}`} className="social-action" aria-label="댓글 보기">
                  <MessageCircle size={21} />
                  <span>{p.comment_count}</span>
                </Link>
              </footer>
            </article>
          )
        })}
      </div>
    </div>
  )
}
