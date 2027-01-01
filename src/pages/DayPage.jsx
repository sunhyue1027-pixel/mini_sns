import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { BookHeart, CalendarPlus, ChevronLeft, ChevronRight } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import RecordTabs from '../components/RecordTabs'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { fetchPostsInRange, fetchTimetable } from '../lib/api'
import { formatDateLong, formatTimeRange, fromKey, toKey, todayKey } from '../lib/date'
import { blockStyle, HOUR_H, layoutBlocks, minToTime, toMin } from '../lib/timeline'

const HOURS = Array.from({ length: 24 }, (_, h) => h)

const shift = (key, n) => {
  const d = fromKey(key)
  d.setDate(d.getDate() + n)
  return toKey(d)
}

/** 하루 일정 - 시간대별 타임라인 (일정 + 그 요일 시간표) */
export default function DayPage() {
  const { profile } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const today = todayKey()
  const date = params.get('date') ?? today
  const [posts, setPosts] = useState([])
  const [classes, setClasses] = useState([])
  const [now, setNow] = useState(() => new Date())
  const scrollRef = useRef(null)

  useEffect(() => {
    fetchPostsInRange(profile.id, date, date).then(setPosts).catch((e) => toast(e.message, 'error'))
  }, [date, profile.id, toast])

  useEffect(() => {
    fetchTimetable().then(setClasses).catch(() => {})
  }, [])

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60000)
    return () => clearInterval(t)
  }, [])

  // 처음에는 지금 시간(오늘) 또는 오전 8시 근처로 스크롤
  useEffect(() => {
    const hour = date === today ? Math.max(new Date().getHours() - 1, 0) : 8
    scrollRef.current?.scrollTo({ top: hour * HOUR_H, behavior: 'instant' })
  }, [date, today])

  const weekday = (fromKey(date).getDay() + 6) % 7 // 0=월
  const allDay = posts.filter((p) => !p.start_time)

  const blocks = useMemo(() => {
    const items = [
      ...posts
        .filter((p) => p.start_time)
        .map((p) => {
          const start = toMin(p.start_time)
          const end = Math.max(toMin(p.end_time) ?? start + 60, start + 30)
          return { key: `p${p.id}`, kind: 'post', start, end, title: p.title, sub: p.place_name, color: p.color || p.category?.color, done: p.is_done, to: `/posts/${p.id}` }
        }),
      ...classes
        .filter((c) => c.day === weekday)
        .map((c) => ({ key: `c${c.id}`, kind: 'class', start: toMin(c.start_time), end: toMin(c.end_time), title: c.title, sub: c.place, color: c.color, to: '/timetable' })),
    ]
    return layoutBlocks(items)
  }, [posts, classes, weekday])

  const go = (key) => setParams(key === today ? {} : { date: key }, { replace: true })
  const nowMin = now.getHours() * 60 + now.getMinutes()

  return (
    <div className="page day-page">
      <PageHeader subtitle="시간대별로 한눈에" title="하루 일정" />
      <RecordTabs />

      <div className="day-nav">
        <button type="button" className="icon-btn small" onClick={() => go(shift(date, -1))} aria-label="전날">
          <ChevronLeft size={20} />
        </button>
        <div className="day-nav-title">
          <strong>{formatDateLong(date)}</strong>
          {date !== today && (
            <button type="button" className="link-btn" onClick={() => go(today)}>
              오늘로
            </button>
          )}
        </div>
        <button type="button" className="icon-btn small" onClick={() => go(shift(date, 1))} aria-label="다음날">
          <ChevronRight size={20} />
        </button>
      </div>

      <div className="day-quick">
        <Link to={`/diary/${date}`} className="chip-btn">
          <BookHeart size={15} /> 이 날의 일기
        </Link>
        <Link to={`/posts/new?date=${date}`} className="chip-btn primary">
          <CalendarPlus size={15} /> 일정 추가
        </Link>
      </div>

      {allDay.length > 0 && (
        <div className="allday-list">
          <span className="allday-label">종일</span>
          {allDay.map((p) => (
            <Link key={p.id} to={`/posts/${p.id}`} className={`allday-item${p.is_done ? ' done' : ''}`} style={{ '--tag-color': p.color || p.category?.color }}>
              {p.title}
            </Link>
          ))}
        </div>
      )}

      <div className="timeline paper" ref={scrollRef}>
        <div className="timeline-inner" style={{ height: 24 * HOUR_H }}>
          {HOURS.map((h) => (
            <button
              key={h}
              type="button"
              className="hour-row"
              style={{ top: h * HOUR_H, height: HOUR_H }}
              onClick={() => navigate(`/posts/new?date=${date}&time=${minToTime(h * 60)}`)}
              aria-label={`${h}시에 일정 추가`}
            >
              <span className="hour-label">{h === 0 ? '' : `${h}시`}</span>
            </button>
          ))}

          <div className="block-layer">
            {blocks.map((b) => (
              <Link key={b.key} to={b.to} className={`time-block ${b.kind}${b.done ? ' done' : ''}`} style={{ ...blockStyle(b), '--tag-color': b.color || 'var(--cyan)' }}>
                <strong>{b.title}</strong>
                <small>
                  {b.kind === 'class' ? '시간표 · ' : ''}
                  {formatTimeRange(minToTime(b.start), minToTime(b.end))}
                  {b.sub ? ` · ${b.sub}` : ''}
                </small>
              </Link>
            ))}
          </div>

          {date === today && (
            <div className="now-line" style={{ top: (nowMin / 60) * HOUR_H }} aria-hidden>
              <span />
            </div>
          )}
        </div>
      </div>
      <p className="muted small-text center">빈 시간을 누르면 그 시간에 일정을 추가할 수 있어요.</p>
    </div>
  )
}
