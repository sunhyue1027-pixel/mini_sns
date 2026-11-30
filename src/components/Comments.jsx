import { useCallback, useEffect, useState } from 'react'
import { Send, X } from 'lucide-react'
import Avatar from './Avatar'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { addComment, deleteComment, fetchComments } from '../lib/api'
import { formatStamp } from '../lib/date'

/** 피드 게시물 댓글 목록 + 입력 */
export default function Comments({ feed: post }) {
  const { profile } = useAuth()
  const toast = useToast()
  const [comments, setComments] = useState([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    try {
      setComments(await fetchComments(post.id))
    } catch (e) {
      toast(e.message, 'error')
    }
  }, [post.id, toast])

  useEffect(() => {
    load()
  }, [load])

  const submit = async (e) => {
    e.preventDefault()
    const content = text.trim()
    if (!content) return
    setBusy(true)
    try {
      const c = await addComment(profile.id, post.id, content)
      setComments((list) => [...list, c])
      setText('')
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  const remove = async (c) => {
    if (!window.confirm('댓글을 삭제할까요?')) return
    try {
      await deleteComment(c.id)
      setComments((list) => list.filter((x) => x.id !== c.id))
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  const canDelete = (c) => c.user_id === profile.id || post.user_id === profile.id

  return (
    <section className="detail-card comments">
      <div className="section-head">
        <h3>댓글 <span className="muted">{comments.length}</span></h3>
      </div>
      {comments.length === 0 ? (
        <p className="muted small-text">첫 댓글을 남겨보세요 💬</p>
      ) : (
        <ul className="comment-list">
          {comments.map((c) => (
            <li key={c.id}>
              <Avatar user={c.author} size={34} />
              <div className="comment-body">
                <p className="comment-head">
                  <strong>{c.author?.display_name ?? '알 수 없음'}</strong>
                  {c.user_id === post.user_id && <span className="author-badge">작성자</span>}
                  <time>{formatStamp(c.created_at)}</time>
                </p>
                <p className="comment-text">{c.content}</p>
              </div>
              {canDelete(c) && (
                <button type="button" className="icon-btn small" onClick={() => remove(c)} aria-label="댓글 삭제">
                  <X size={15} />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      <form className="comment-form" onSubmit={submit}>
        <Avatar user={profile} size={34} />
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="댓글 달기..." maxLength={500} />
        <button type="submit" className="icon-btn filled" disabled={busy || !text.trim()} aria-label="댓글 등록">
          <Send size={18} />
        </button>
      </form>
    </section>
  )
}
