import { Link } from 'react-router-dom'
import { Bell, Clock, Globe, Heart, MessageCircle } from 'lucide-react'
import CheckButton from './CheckButton'
import { formatTimeRange, remindLabel } from '../lib/date'

/** 일정 카드 (캘린더 하단 목록 / 일정 목록 페이지에서 사용) */
export default function PostCard({ post, onToggle, variant = 'card' }) {
  const color = post.color || post.category?.color || 'var(--cyan)'
  return (
    <Link
      to={`/posts/${post.id}`}
      className={`post-card post-${variant}${post.is_done ? ' done' : ''}`}
      style={{ '--tag-color': color }}
    >
      <span className="post-color-bar" aria-hidden />
      <CheckButton checked={post.is_done} onChange={(v) => onToggle(post, v)} color={color} label={`${post.title} 완료`} />
      <div className="post-body">
        <div className="post-meta">
          {post.category && <span className="tag">{post.category.name}</span>}
          <span className="post-time">
            <Clock size={13} aria-hidden /> {formatTimeRange(post.start_time, post.end_time)}
          </span>
          {post.remind_minutes !== null && post.remind_minutes !== undefined && (
            <span className="post-remind" title={`알림: ${remindLabel(post.remind_minutes)}`}>
              <Bell size={13} aria-hidden />
            </span>
          )}
        </div>
        <p className="post-title">{post.title}</p>
        {variant === 'card' && post.caption && <p className="post-content">{post.caption}</p>}
        {post.is_public && (
          <p className="post-social">
            <Globe size={12} /> 공개 · <Heart size={12} /> {post.likes_count} · <MessageCircle size={12} /> {post.comment_count ?? 0}
          </p>
        )}
      </div>
      {post.image_url && <img className="post-thumb" src={post.image_url} alt="" loading="lazy" />}
    </Link>
  )
}
