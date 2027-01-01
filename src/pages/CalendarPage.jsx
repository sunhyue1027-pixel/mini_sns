import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { BookHeart, CalendarPlus, ChevronLeft, ChevronRight, Clock3, Plus } from 'lucide-react'
import PostCard from '../components/PostCard'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { fetchPostsInRange, setPostDone } from '../lib/api'
import { formatDateLong, monthGrid, sortKey, toKey, todayKey, WEEK } from '../lib/date'

/** 메인(홈) - 매달 일정 관리 캘린더 */
export default function CalendarPage() {
  const { profile } = useAuth()
  const toast = useToast()
  const weekStart = 1 // 한 주의 시작은 월요일로 고정
  const today = todayKey()

  const [cursor, setCursor] = useState(() => {
    const d = new Date()
    return { year: d.getFullYear(), month: d.getMonth() }
  })
  const [selected, setSelected] = useState(today)
  const [posts, setPosts] = useState([])

  const cells = useMemo(() => monthGrid(cursor.year, cursor.month, weekStart), [cursor, weekStart])
  const weekLabels = useMemo(() => Array.from({ length: 7 }, (_, i) => (i + weekStart) % 7), [weekStart])

  const load = useCallback(async () => {
    try {
      setPosts(await fetchPostsInRange(profile.id, toKey(cells[0]), toKey(cells[cells.length - 1])))
    } catch (e) {
      toast(`일정을 불러오지 못했어요: ${e.message}`, 'error')
    }
  }, [cells, toast, profile.id])

  useEffect(() => {
    load()
  }, [load])

  // 날짜별 일정 묶음
  const byDate = useMemo(() => {
    const map = {}
    posts.forEach((p) => (map[p.start_date] ??= []).push(p))
    Object.values(map).forEach((list) => list.sort((a, b) => sortKey(a).localeCompare(sortKey(b))))
    return map
  }, [posts])

  const todayPosts = byDate[today] ?? []
  const todayDone = todayPosts.filter((p) => p.is_done).length
  const selectedPosts = byDate[selected] ?? []

  const moveMonth = (diff) =>
    setCursor(({ year, month }) => {
      const d = new Date(year, month + diff, 1)
      return { year: d.getFullYear(), month: d.getMonth() }
    })

  const goToday = () => {
    const d = new Date()
    setCursor({ year: d.getFullYear(), month: d.getMonth() })
    setSelected(today)
  }

  const toggle = async (post, value) => {
    setPosts((list) => list.map((p) => (p.id === post.id ? { ...p, is_done: value } : p)))
    try {
      await setPostDone(post.id, value)
    } catch (e) {
      toast(`변경 실패: ${e.message}`, 'error')
      load()
    }
  }

  return (
    <div className="page calendar-page">
      <header className="home-header">
        <div>
          <p className="page-subtitle">안녕하세요, {profile?.display_name}님</p>
          <div className="brand-logo small">
            MO<span>:</span>ON
          </div>
        </div>
        <button type="button" className="chip-btn" onClick={goToday}>
          오늘
        </button>
      </header>

      <div className="calendar-layout">
        <section className="calendar-card" aria-label="월간 캘린더">
          <div className="today-summary">
            <div>
              <p className="summary-label">오늘의 할 일</p>
              <p className="summary-value">
                <strong>{todayDone}</strong> / {todayPosts.length} 완료
              </p>
            </div>
            <div className="progress" aria-hidden>
              <span style={{ width: `${todayPosts.length ? (todayDone / todayPosts.length) * 100 : 0}%` }} />
            </div>
          </div>

          <div className="month-nav">
            <button type="button" className="icon-btn" onClick={() => moveMonth(-1)} aria-label="이전 달">
              <ChevronLeft size={22} />
            </button>
            <h2>
              {cursor.year}년 <strong>{cursor.month + 1}월</strong>
            </h2>
            <button type="button" className="icon-btn" onClick={() => moveMonth(1)} aria-label="다음 달">
              <ChevronRight size={22} />
            </button>
          </div>

          <div className="calendar-grid weekdays">
            {weekLabels.map((d) => (
              <span key={d} className={d === 0 ? 'sun' : d === 6 ? 'sat' : ''}>
                {WEEK[d]}
              </span>
            ))}
          </div>

          <div className="calendar-grid days">
            {cells.map((date) => {
              const key = toKey(date)
              const list = byDate[key] ?? []
              const cls = [
                'day',
                date.getMonth() !== cursor.month && 'outside',
                key === today && 'today',
                key === selected && 'selected',
                date.getDay() === 0 && 'sun',
                date.getDay() === 6 && 'sat',
              ]
                .filter(Boolean)
                .join(' ')
              return (
                <button
                  type="button"
                  key={key}
                  className={cls}
                  onClick={() => {
                    setSelected(key)
                    if (date.getMonth() !== cursor.month) setCursor({ year: date.getFullYear(), month: date.getMonth() })
                  }}
                  aria-label={`${formatDateLong(key)}, 일정 ${list.length}개`}
                  aria-pressed={key === selected}
                >
                  <span className="day-num">{date.getDate()}</span>
                  <span className="day-events">
                    {list.slice(0, 3).map((p) => (
                      <span
                        key={p.id}
                        className={`event-pill${p.is_done ? ' done' : ''}`}
                        style={{ '--tag-color': p.color || p.category?.color }}
                      >
                        <span className="event-text">{p.title}</span>
                      </span>
                    ))}
                    {list.length > 3 && <span className="event-more">+{list.length - 3}</span>}
                  </span>
                </button>
              )
            })}
          </div>
        </section>

        <section className="day-panel" aria-label="선택한 날짜의 일정">
          <div className="section-head">
            <h3>
              {formatDateLong(selected)}
              {selected === today && <span className="badge-today">TODAY</span>}
            </h3>
            <Link to={`/posts/new?date=${selected}`} className="chip-btn primary">
              <Plus size={15} /> 추가
            </Link>
          </div>
          <div className="day-quick">
            <Link to={`/diary/${selected}`} className="chip-btn">
              <BookHeart size={15} /> 이 날의 일기
            </Link>
            <Link to={`/day?date=${selected}`} className="chip-btn">
              <Clock3 size={15} /> 시간대별 보기
            </Link>
          </div>

          {selectedPosts.length === 0 ? (
            <div className="empty">
              <CalendarPlus size={34} aria-hidden />
              <p>등록된 일정이 없어요</p>
              <Link to={`/posts/new?date=${selected}`} className="btn btn-soft">
                일정 등록하기
              </Link>
            </div>
          ) : (
            <div className="post-list">
              {selectedPosts.map((p) => (
                <PostCard key={p.id} post={p} onToggle={toggle} variant="list" />
              ))}
            </div>
          )}
        </section>
      </div>

      <Link to={`/posts/new?date=${selected}`} className="fab" aria-label="일정 작성">
        <Plus size={28} />
      </Link>
    </div>
  )
}
