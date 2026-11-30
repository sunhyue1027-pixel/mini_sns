import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Bell, CalendarDays, Clock, Globe, Lock, Pencil, Plus, Tag, Trash2, X } from 'lucide-react'
import Avatar from '../components/Avatar'
import CheckButton from '../components/CheckButton'
import Comments from '../components/Comments'
import LikeButton from '../components/LikeButton'
import PageHeader from '../components/PageHeader'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { addTodo, deletePost, deleteTodo, fetchPost, setPostDone, setTodoDone } from '../lib/api'
import { formatDateLong, formatStamp, formatTimeRange, relativeDay, remindLabel } from '../lib/date'

/** 게시물(일정) 상세 - 정보 확인 / 완료 변경 / 수정 / 삭제 / 투두리스트 / 좋아요 / 댓글 */
export default function PostDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { profile } = useAuth()
  const toast = useToast()
  const [post, setPost] = useState(null)
  const [loading, setLoading] = useState(true)
  const [todoText, setTodoText] = useState('')

  const load = useCallback(async () => {
    try {
      setPost(await fetchPost(id))
    } catch (e) {
      toast(`불러오기 실패: ${e.message}`, 'error')
    } finally {
      setLoading(false)
    }
  }, [id, toast])

  useEffect(() => {
    load()
  }, [load])

  if (loading) return <div className="page"><p className="muted center">불러오는 중...</p></div>
  if (!post)
    return (
      <div className="page">
        <PageHeader back title="일정 상세" />
        <div className="empty">
          <p>일정을 찾을 수 없거나 비공개로 바뀌었어요</p>
          <Link to="/" className="btn btn-soft">캘린더로 가기</Link>
        </div>
      </div>
    )

  const mine = post.user_id === profile.id
  const color = post.color || post.category?.color
  const todos = post.todos ?? []
  const doneTodos = todos.filter((t) => t.is_done).length

  const toggleDone = async (value) => {
    setPost((p) => ({ ...p, is_done: value }))
    try {
      await setPostDone(post.id, value)
      toast(value ? '일정을 완료했어요 🎉' : '완료를 취소했어요')
    } catch (e) {
      toast(e.message, 'error')
      load()
    }
  }

  const remove = async () => {
    if (!window.confirm(`'${post.title}' 일정을 삭제할까요?\n투두리스트와 댓글도 함께 삭제돼요.`)) return
    try {
      await deletePost(post.id)
      toast('일정을 삭제했어요')
      navigate('/', { replace: true })
    } catch (e) {
      toast(`삭제 실패: ${e.message}`, 'error')
    }
  }

  const submitTodo = async (e) => {
    e.preventDefault()
    const text = todoText.trim()
    if (!text) return
    try {
      const todo = await addTodo(profile.id, post.id, text)
      setPost((p) => ({ ...p, todos: [...p.todos, todo] }))
      setTodoText('')
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  const toggleTodo = async (todo, value) => {
    setPost((p) => ({ ...p, todos: p.todos.map((t) => (t.id === todo.id ? { ...t, is_done: value } : t)) }))
    try {
      await setTodoDone(todo.id, value)
    } catch (err) {
      toast(err.message, 'error')
      load()
    }
  }

  const removeTodo = async (todo) => {
    setPost((p) => ({ ...p, todos: p.todos.filter((t) => t.id !== todo.id) }))
    try {
      await deleteTodo(todo.id)
    } catch (err) {
      toast(err.message, 'error')
      load()
    }
  }

  return (
    <div className="page detail-page" style={{ '--tag-color': color }}>
      <PageHeader
        back
        title={mine ? '일정 상세' : '게시물'}
        actions={
          mine && (
            <>
              <Link to={`/posts/${post.id}/edit`} className="icon-btn" aria-label="수정">
                <Pencil size={19} />
              </Link>
              <button type="button" className="icon-btn danger" onClick={remove} aria-label="삭제">
                <Trash2 size={19} />
              </button>
            </>
          )
        }
      />

      {!mine && (
        <div className="author-row">
          <Avatar user={post.author} size={44} />
          <div>
            <strong>{post.author?.display_name}</strong>
            <p className="muted small-text">{formatStamp(post.created_at)}에 공유</p>
          </div>
        </div>
      )}

      {post.image_url && <img className="detail-hero" src={post.image_url} alt="" />}

      <article className={`detail-card${post.is_done ? ' done' : ''}`}>
        <div className="detail-title-row">
          {mine ? (
            <CheckButton checked={post.is_done} onChange={toggleDone} color={color} label="일정 완료" />
          ) : (
            <span className="color-dot-lg" aria-hidden />
          )}
          <div>
            <div className="tag-row">
              {post.category && <span className="tag">{post.category.name}</span>}
              <span className={`visibility${post.is_public ? ' public' : ''}`}>
                {post.is_public ? <><Globe size={12} /> 피드 공개</> : <><Lock size={12} /> 나만 보기</>}
              </span>
            </div>
            <h2 className="detail-title">{post.title}</h2>
          </div>
        </div>

        <ul className="info-list">
          <li>
            <CalendarDays size={18} aria-hidden />
            <span>{formatDateLong(post.start_date)}</span>
            <em className="pill-soft">{relativeDay(post.start_date)}</em>
          </li>
          <li>
            <Clock size={18} aria-hidden />
            <span>{formatTimeRange(post.start_time, post.end_time)}</span>
          </li>
          {mine && (
            <li>
              <Bell size={18} aria-hidden />
              <span>{post.remind_minutes === null ? '알림 없음' : `${remindLabel(post.remind_minutes)} 알림`}</span>
            </li>
          )}
          <li>
            <Tag size={18} aria-hidden />
            <span className="color-chip" /> <span>{post.category?.name ?? '카테고리 없음'}</span>
          </li>
        </ul>

        {post.caption && <p className="detail-content">{post.caption}</p>}

        {post.is_public && (
          <div className="detail-social">
            <LikeButton post={post} />
            <span className="muted small-text">좋아요를 눌러 응원해 주세요</span>
          </div>
        )}

        {mine && (
          <button type="button" className={`btn btn-block ${post.is_done ? 'btn-soft' : 'btn-primary'}`} onClick={() => toggleDone(!post.is_done)}>
            {post.is_done ? '완료 취소하기' : '일정 완료하기'}
          </button>
        )}
      </article>

      {mine && (
        <section className="detail-card">
          <div className="section-head">
            <h3>투두리스트</h3>
            <span className="muted">
              {doneTodos} / {todos.length}
            </span>
          </div>
          {todos.length > 0 && (
            <div className="progress" aria-hidden>
              <span style={{ width: `${(doneTodos / todos.length) * 100}%` }} />
            </div>
          )}
          <ul className="todo-list">
            {todos.map((t) => (
              <li key={t.id} className={t.is_done ? 'done' : ''}>
                <CheckButton checked={t.is_done} onChange={(v) => toggleTodo(t, v)} color={color} size="sm" label={t.content} />
                <span className="todo-text">{t.content}</span>
                <button type="button" className="icon-btn small" onClick={() => removeTodo(t)} aria-label="할 일 삭제">
                  <X size={16} />
                </button>
              </li>
            ))}
          </ul>
          <form className="todo-form" onSubmit={submitTodo}>
            <input value={todoText} onChange={(e) => setTodoText(e.target.value)} placeholder="할 일을 추가하세요" maxLength={100} />
            <button type="submit" className="icon-btn filled" aria-label="할 일 추가">
              <Plus size={20} />
            </button>
          </form>
        </section>
      )}

      {post.is_public && <Comments post={post} />}

      <p className="muted center small-text">
        작성 {formatStamp(post.created_at)}
        {post.updated_at !== post.created_at && ` · 수정 ${formatStamp(post.updated_at)}`}
      </p>
    </div>
  )
}
