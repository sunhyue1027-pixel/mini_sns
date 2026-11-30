import { useState } from 'react'
import { Heart } from 'lucide-react'
import { getLikedSet, toggleLike } from '../lib/api'
import { useToast } from '../context/ToastContext'

/** 피드 좋아요 버튼 (likes_count 증감) */
export default function LikeButton({ feed: post, onChange }) {
  const toast = useToast()
  const [liked, setLiked] = useState(() => getLikedSet().has(post.id))
  const [count, setCount] = useState(post.likes_count ?? 0)
  const [busy, setBusy] = useState(false)

  const click = async (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (busy) return
    const next = !liked
    setBusy(true)
    setLiked(next)
    setCount((c) => Math.max(c + (next ? 1 : -1), 0))
    try {
      const n = await toggleLike(post.id, next)
      if (typeof n === 'number') setCount(n)
      onChange?.(n)
    } catch (err) {
      setLiked(!next)
      setCount((c) => Math.max(c + (next ? -1 : 1), 0))
      toast(err.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <button type="button" className={`social-action like${liked ? ' on' : ''}`} onClick={click} aria-pressed={liked} aria-label="좋아요">
      <Heart size={21} fill={liked ? 'currentColor' : 'none'} />
      <span>{count}</span>
    </button>
  )
}
