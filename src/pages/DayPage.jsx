import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { BookHeart, CalendarPlus, ChevronLeft, ChevronRight } from 'lucide-react'
import DayTimeline from '../components/DayTimeline'
import PageHeader from '../components/PageHeader'
import RecordTabs from '../components/RecordTabs'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { fetchPostsInRange, fetchTimetable } from '../lib/api'
import { formatDateLong, fromKey, toKey, todayKey } from '../lib/date'

const shift = (key, n) => {
  const d = fromKey(key)
  d.setDate(d.getDate() + n)
  return toKey(d)
}

/** 하루 일정 - 시간대별 타임라인 (일정 + 그 요일 시간표) */
export default function DayPage() {
  const { profile } = useAuth()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const today = todayKey()
  const date = params.get('date') ?? today
  const [posts, setPosts] = useState([])
  const [classes, setClasses] = useState([])

  useEffect(() => {
    fetchPostsInRange(profile.id, date, date).then(setPosts).catch((e) => toast(e.message, 'error'))
  }, [date, profile.id, toast])

  // 시간표를 켠 사용자만 그 요일 수업을 함께 표시
  const showTimetable = !!profile.show_timetable
  useEffect(() => {
    if (showTimetable) fetchTimetable().then(setClasses).catch(() => {})
  }, [showTimetable])

  const go = (key) => setParams(key === today ? {} : { date: key }, { replace: true })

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

      <DayTimeline date={date} posts={posts} classes={showTimetable ? classes : []} />
    </div>
  )
}
