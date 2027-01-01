import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDownWideNarrow, ArrowUpWideNarrow, LayoutGrid, List, ListTodo, Plus } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import PostCard from '../components/PostCard'
import { useToast } from '../context/ToastContext'
import { useAuth } from '../context/AuthContext'
import { fetchAllPosts, fetchCategories, setPostDone } from '../lib/api'
import { formatDateKo, relativeDay, sortKey, todayKey } from '../lib/date'

const STATUS = [
  { key: 'all', label: '전체' },
  { key: 'todo', label: '할 일' },
  { key: 'done', label: '완료' },
]

/** 게시물(일정) 목록 - 조회 / 완료 체크 / 정렬 */
export default function PostListPage() {
  const toast = useToast()
  const { profile } = useAuth()
  const [posts, setPosts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState('all')
  const [categoryId, setCategoryId] = useState(null)
  const [asc, setAsc] = useState(true)
  const [upcomingOnly, setUpcomingOnly] = useState(true)
  const [view, setView] = useState(() => localStorage.getItem('moon:list-view') ?? 'card')

  const load = useCallback(async () => {
    try {
      const [p, c] = await Promise.all([fetchAllPosts(profile.id), fetchCategories(profile.id)])
      setPosts(p)
      setCategories(c)
    } catch (e) {
      toast(`불러오기 실패: ${e.message}`, 'error')
    } finally {
      setLoading(false)
    }
  }, [toast, profile.id])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => localStorage.setItem('moon:list-view', view), [view])

  const today = todayKey()
  const groups = useMemo(() => {
    const filtered = posts
      .filter((p) => (status === 'all' ? true : status === 'done' ? p.is_done : !p.is_done))
      .filter((p) => (categoryId ? p.category_id === categoryId : true))
      .filter((p) => (upcomingOnly ? p.start_date >= today : true))
      .sort((a, b) => (asc ? 1 : -1) * sortKey(a).localeCompare(sortKey(b)))
    const map = new Map()
    filtered.forEach((p) => {
      if (!map.has(p.start_date)) map.set(p.start_date, [])
      map.get(p.start_date).push(p)
    })
    return [...map.entries()]
  }, [posts, status, categoryId, asc, upcomingOnly, today])

  const toggle = async (post, value) => {
    setPosts((list) => list.map((p) => (p.id === post.id ? { ...p, is_done: value } : p)))
    try {
      await setPostDone(post.id, value)
    } catch (e) {
      toast(`변경 실패: ${e.message}`, 'error')
      load()
    }
  }

  const total = posts.length
  const doneCount = posts.filter((p) => p.is_done).length

  return (
    <div className="page">
      <PageHeader
        subtitle={`전체 ${total}개 · 완료 ${doneCount}개`}
        title="일정 목록"
        actions={
          <div className="segmented small" role="group" aria-label="보기 방식">
            <button type="button" className={view === 'card' ? 'on' : ''} onClick={() => setView('card')} aria-label="카드형">
              <LayoutGrid size={16} />
            </button>
            <button type="button" className={view === 'list' ? 'on' : ''} onClick={() => setView('list')} aria-label="리스트형">
              <List size={16} />
            </button>
          </div>
        }
      />

      <div className="toolbar">
        <div className="segmented" role="tablist">
          {STATUS.map((s) => (
            <button key={s.key} type="button" role="tab" aria-selected={status === s.key} className={status === s.key ? 'on' : ''} onClick={() => setStatus(s.key)}>
              {s.label}
            </button>
          ))}
        </div>
        <button type="button" className="chip-btn" onClick={() => setAsc((v) => !v)}>
          {asc ? <ArrowUpWideNarrow size={15} /> : <ArrowDownWideNarrow size={15} />}
          {asc ? '빠른 날짜순' : '늦은 날짜순'}
        </button>
      </div>

      <div className="chip-row" role="group" aria-label="카테고리 필터">
        <button type="button" className={`chip${upcomingOnly ? ' on' : ''}`} onClick={() => setUpcomingOnly((v) => !v)}>
          {upcomingOnly ? '다가오는 일정' : '지난 일정 포함'}
        </button>
        <span className="chip-divider" aria-hidden />
        <button type="button" className={`chip${categoryId === null ? ' on' : ''}`} onClick={() => setCategoryId(null)}>
          전체
        </button>
        {categories.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`chip${categoryId === c.id ? ' on' : ''}`}
            style={{ '--tag-color': c.color }}
            onClick={() => setCategoryId(categoryId === c.id ? null : c.id)}
          >
            <span className="dot" /> {c.name}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="muted center">불러오는 중...</p>
      ) : groups.length === 0 ? (
        <div className="empty">
          <ListTodo size={36} aria-hidden />
          <p>{upcomingOnly && posts.length > 0 ? '다가오는 일정이 없어요' : '조건에 맞는 일정이 없어요'}</p>
          {/* 지난 일정만 있을 때 빈 화면처럼 보이지 않도록 */}
          {upcomingOnly && posts.length > 0 && (
            <button type="button" className="chip-btn" onClick={() => setUpcomingOnly(false)}>
              지난 일정 {posts.length}개 보기
            </button>
          )}
        </div>
      ) : (
        groups.map(([date, list]) => (
          <section key={date} className="date-group">
            <h3 className={`date-label${date === today ? ' is-today' : ''}`}>
              {formatDateKo(date)} <span>{relativeDay(date)}</span>
            </h3>
            <div className={view === 'card' ? 'post-grid' : 'post-list'}>
              {list.map((p) => (
                <PostCard key={p.id} post={p} onToggle={toggle} variant={view} />
              ))}
            </div>
          </section>
        ))
      )}

      <Link to="/posts/new" className="fab" aria-label="일정 작성">
        <Plus size={28} />
      </Link>
    </div>
  )
}
