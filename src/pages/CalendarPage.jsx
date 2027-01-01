import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { BookHeart, Check, ChevronLeft, ChevronRight, Clock, Clock3, Plus } from 'lucide-react'
import PostCard from '../components/PostCard'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { fetchPostsInRange, setPostDone } from '../lib/api'
import { formatDateLong, formatTime, formatTimeRange, fromKey, monthGrid, sortKey, toKey, todayKey, WEEK } from '../lib/date'

const VIEWS = [
  ['month', '먼슬리'],
  ['week', '위클리'],
  ['day', '데일리'],
]
const VIEW_KEY = 'moon:calendar-view'
const WEEK_MON = [1, 2, 3, 4, 5, 6, 0] // 월요일 시작

/** key 가 속한 주의 월~일 날짜 7개 */
function weekOf(key) {
  const d = fromKey(key)
  const monday = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7))
  return Array.from({ length: 7 }, (_, i) => new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i))
}

const addDays = (key, n) => {
  const d = fromKey(key)
  d.setDate(d.getDate() + n)
  return toKey(d)
}

/** 메인(홈) - 먼슬리 / 위클리 / 데일리 캘린더 */
export default function CalendarPage() {
  const { profile } = useAuth()
  const toast = useToast()
  const today = todayKey()

  const [view, setView] = useState(() => localStorage.getItem(VIEW_KEY) ?? 'month')
  const [cursor, setCursor] = useState(() => {
    const d = new Date()
    return { year: d.getFullYear(), month: d.getMonth() }
  })
  const [selected, setSelected] = useState(today)
  const [posts, setPosts] = useState([])

  const cells = useMemo(() => monthGrid(cursor.year, cursor.month, 1), [cursor])
  const week = useMemo(() => weekOf(selected), [selected])

  // 달력 칸 + 선택한 주를 모두 덮는 범위를 한 번에 불러오기
  const [from, to] = useMemo(() => {
    const a = [toKey(cells[0]), toKey(week[0])].sort()[0]
    const b = [toKey(cells[cells.length - 1]), toKey(week[6])].sort()[1]
    return [a, b]
  }, [cells, week])

  const load = useCallback(async () => {
    try {
      setPosts(await fetchPostsInRange(profile.id, from, to))
    } catch (e) {
      toast(`일정을 불러오지 못했어요: ${e.message}`, 'error')
    }
  }, [from, to, toast, profile.id])

  useEffect(() => {
    load()
  }, [load])

  const byDate = useMemo(() => {
    const map = {}
    posts.forEach((p) => (map[p.start_date] ??= []).push(p))
    Object.values(map).forEach((list) => list.sort((a, b) => sortKey(a).localeCompare(sortKey(b))))
    return map
  }, [posts])

  const changeView = (v) => {
    setView(v)
    localStorage.setItem(VIEW_KEY, v)
  }

  // 날짜를 고르면 그 달로 달력도 맞춤
  const select = (key) => {
    setSelected(key)
    const d = fromKey(key)
    if (d.getFullYear() !== cursor.year || d.getMonth() !== cursor.month) setCursor({ year: d.getFullYear(), month: d.getMonth() })
  }

  const moveMonth = (diff) =>
    setCursor(({ year, month }) => {
      const d = new Date(year, month + diff, 1)
      return { year: d.getFullYear(), month: d.getMonth() }
    })

  const toggle = async (post, value) => {
    setPosts((list) => list.map((p) => (p.id === post.id ? { ...p, is_done: value } : p)))
    try {
      await setPostDone(post.id, value)
    } catch (e) {
      toast(`변경 실패: ${e.message}`, 'error')
      load()
    }
  }

  const selectedPosts = byDate[selected] ?? []

  return (
    <div className="page calendar-page">
      <header className="home-header">
        <div>
          <p className="page-subtitle">안녕하세요, {profile?.display_name}님</p>
          <div className="brand-logo small">
            MO<span>:</span>ON
          </div>
        </div>
        <button type="button" className="chip-btn" onClick={() => select(today)}>
          오늘
        </button>
      </header>

      <div className="view-switch" role="tablist" aria-label="캘린더 보기">
        {VIEWS.map(([key, label]) => (
          <button key={key} type="button" role="tab" aria-selected={view === key} className={view === key ? 'on' : ''} onClick={() => changeView(key)}>
            {label}
          </button>
        ))}
      </div>

      {view === 'month' && (
        <div className="calendar-layout">
          <section className="calendar-card" aria-label="월간 캘린더">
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
              {WEEK_MON.map((d) => (
                <span key={d} className={d === 0 ? 'sun' : d === 6 ? 'sat' : ''}>
                  {WEEK[d]}
                </span>
              ))}
            </div>

            <div className="calendar-grid days">
              {cells.map((date) => {
                const key = toKey(date)
                const list = byDate[key] ?? []
                const cls = ['day', date.getMonth() !== cursor.month && 'outside', key === today && 'today', key === selected && 'selected', date.getDay() === 0 && 'sun', date.getDay() === 6 && 'sat']
                  .filter(Boolean)
                  .join(' ')
                return (
                  <button type="button" key={key} className={cls} onClick={() => select(key)} aria-label={`${formatDateLong(key)}, 일정 ${list.length}개`} aria-pressed={key === selected}>
                    <span className="day-num">{date.getDate()}</span>
                    <span className="day-events">
                      {list.slice(0, 3).map((p) => (
                        <span key={p.id} className={`event-pill${p.is_done ? ' done' : ''}`} style={{ '--tag-color': p.color || p.category?.color }}>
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
            </div>
            <DayLinks date={selected} />
            {selectedPosts.length === 0 ? (
              <p className="agenda-empty">등록된 일정이 없어요</p>
            ) : (
              <div className="post-list">
                {selectedPosts.map((p) => (
                  <PostCard key={p.id} post={p} onToggle={toggle} variant="list" />
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {view !== 'month' && (
        <section className="week-card">
          <div className="week-head">
            <strong>
              {fromKey(selected).getFullYear()}년 {fromKey(selected).getMonth() + 1}월
            </strong>
            <div>
              <button type="button" className="icon-btn small" onClick={() => select(addDays(selected, view === 'week' ? -7 : -1))} aria-label={view === 'week' ? '지난주' : '전날'}>
                <ChevronLeft size={20} />
              </button>
              <button type="button" className="icon-btn small" onClick={() => select(addDays(selected, view === 'week' ? 7 : 1))} aria-label={view === 'week' ? '다음 주' : '다음날'}>
                <ChevronRight size={20} />
              </button>
            </div>
          </div>
          <div className="week-strip">
            {week.map((d) => {
              const key = toKey(d)
              const count = (byDate[key] ?? []).length
              return (
                <button
                  key={key}
                  type="button"
                  className={['week-day', key === selected && 'on', key === today && 'today', d.getDay() === 0 && 'sun', d.getDay() === 6 && 'sat'].filter(Boolean).join(' ')}
                  onClick={() => select(key)}
                  aria-pressed={key === selected}
                  aria-label={`${formatDateLong(key)}, 일정 ${count}개`}
                >
                  <small>{WEEK[d.getDay()]}</small>
                  <strong>{d.getDate()}</strong>
                  <i className={count ? 'dot' : 'dot empty'} aria-hidden />
                </button>
              )
            })}
          </div>
        </section>
      )}

      {view === 'week' && (
        <div className="week-agenda">
          {week.map((d) => {
            const key = toKey(d)
            const list = byDate[key] ?? []
            return (
              <section key={key} className={`agenda-day${key === selected ? ' on' : ''}`}>
                <button type="button" className="agenda-day-head" onClick={() => select(key)}>
                  <strong>
                    {d.getMonth() + 1}.{d.getDate()} {WEEK[d.getDay()]}
                  </strong>
                  {key === today && <span className="badge-today">TODAY</span>}
                  <span className="agenda-count">{list.length ? `${list.length}개` : ''}</span>
                </button>
                {list.length === 0 ? <p className="agenda-empty small">일정 없음</p> : <AgendaList posts={list} onToggle={toggle} compact />}
              </section>
            )
          })}
        </div>
      )}

      {view === 'day' && (
        <section className="today-card">
          <div className="today-card-head">
            <h3>{selected === today ? 'TODAY' : formatDateLong(selected)}</h3>
          </div>
          <DayLinks date={selected} />
          {selectedPosts.length === 0 ? <p className="agenda-empty">등록된 일정이 없어요</p> : <AgendaList posts={selectedPosts} onToggle={toggle} />}
        </section>
      )}

      <Link to={`/posts/new?date=${selected}`} className="fab" aria-label="일정 작성">
        <Plus size={28} />
      </Link>
    </div>
  )
}

/** 참고 디자인 스타일의 일정 리스트: 왼쪽 시간 + 색 막대 카드, 완료하면 취소선 */
function AgendaList({ posts, onToggle, compact = false }) {
  return (
    <ul className={`agenda${compact ? ' compact' : ''}`}>
      {posts.map((p) => (
        <li key={p.id} className={p.is_done ? 'done' : ''} style={{ '--tag-color': p.color || p.category?.color || 'var(--mauve)' }}>
          <button type="button" className="agenda-time" onClick={() => onToggle(p, !p.is_done)} aria-label={`${p.title} ${p.is_done ? '완료 취소' : '완료'}`}>
            {p.is_done ? <Check size={13} strokeWidth={3} /> : <i aria-hidden />}
            <span>{p.start_time ? formatTime(p.start_time).replace('오전 ', '').replace('오후 ', '') : '종일'}</span>
            {p.start_time && <small>{Number(p.start_time.slice(0, 2)) < 12 ? 'am' : 'pm'}</small>}
          </button>
          <Link to={`/posts/${p.id}`} className="agenda-card">
            <strong>{p.title}</strong>
            <span>
              <Clock size={12} /> {formatTimeRange(p.start_time, p.end_time)}
              {p.place_name ? ` · ${p.place_name}` : ''}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

function DayLinks({ date }) {
  return (
    <div className="day-quick">
      <Link to={`/diary/${date}`} className="chip-btn">
        <BookHeart size={15} /> 이 날의 일기
      </Link>
      <Link to={`/day?date=${date}`} className="chip-btn">
        <Clock3 size={15} /> 시간대별 보기
      </Link>
    </div>
  )
}
