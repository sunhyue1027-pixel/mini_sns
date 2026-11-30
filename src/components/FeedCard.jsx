import { useState } from 'react'
import { Link } from 'react-router-dom'
import { MapPin, MessageCircle } from 'lucide-react'
import Avatar from './Avatar'
import LikeButton from './LikeButton'
import { kakaoMapLink } from '../lib/places'
import { timeAgo } from '../lib/date'

/** 인스타그램형 피드 카드 */
export default function FeedCard({ feed, mine }) {
  const [expanded, setExpanded] = useState(false)
  const long = feed.caption.length > 90

  return (
    <article className="feed-card">
      <header className="feed-card-head">
        <Avatar user={feed.author} size={38} />
        <div className="feed-author">
          <strong>
            {feed.author?.display_name ?? '알 수 없음'}
            {mine && <span className="author-badge">나</span>}
          </strong>
          {feed.place_name && (
            <a className="feed-place" href={kakaoMapLink(feed.place_name, feed.place_lat, feed.place_lng)} target="_blank" rel="noreferrer">
              <MapPin size={12} /> {feed.place_name}
            </a>
          )}
        </div>
      </header>

      <Link to={`/feed/${feed.id}`} className="feed-media square" aria-label="게시물 보기">
        <img src={feed.image_url} alt="" loading="lazy" />
      </Link>

      <footer className="feed-body">
        <div className="feed-actions">
          <LikeButton feed={feed} />
          <Link to={`/feed/${feed.id}`} className="social-action" aria-label="댓글 보기">
            <MessageCircle size={21} />
            <span>{feed.comment_count}</span>
          </Link>
        </div>
        {feed.caption && (
          <p className="feed-caption-line">
            <strong>{feed.author?.display_name}</strong>{' '}
            {long && !expanded ? `${feed.caption.slice(0, 90)}… ` : feed.caption}
            {long && !expanded && (
              <button type="button" className="link-btn" onClick={() => setExpanded(true)}>
                더 보기
              </button>
            )}
          </p>
        )}
        {feed.comment_count > 0 && (
          <Link to={`/feed/${feed.id}`} className="feed-comments-link">
            댓글 {feed.comment_count}개 모두 보기
          </Link>
        )}
        <time className="feed-time">{timeAgo(feed.created_at)}</time>
      </footer>
    </article>
  )
}
