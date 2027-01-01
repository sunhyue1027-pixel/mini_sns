import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BookHeart, ChevronLeft, ChevronRight, PenLine } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import RecordTabs from '../components/RecordTabs'
import { useToast } from '../context/ToastContext'
import { fetchDiariesInRange, fetchRecentDiaries } from '../lib/api'
import { formatDateKo, monthGrid, toKey, todayKey } from '../lib/date'

const WEEK_MON = ['월', '화', '수', '목', '금', '토', '일']

/** 다이어리 - 사진 달력 + 최근 일기 */
export default function DiaryPage() {
  const toast = useToast()
  const navigate = useNavigate()
  const today = todayKey()
  const [cursor, setCursor] = useState(() => {
    const d = new Date()
    return { year: d.getFullYear(), month: d.getMonth() }
  })
  const [diaries, setDiaries] = useState([])
  const [recent, setRecent] = useState([])

  const cells = useMemo(() => monthGrid(cursor.year, cursor.month, 1), [cursor])
  const byDate = useMemo(() => Object.fromEntries(diaries.map((d) => [d.entry_date, d])), [diaries])

  useEffect(() => {
    fetchDiariesInRange(toKey(cells[0]), toKey(cells[cells.length - 1]))
      .then(setDiaries)
      .catch((e) => toast(e.message, 'error'))
  }, [cells, toast])

  useEffect(() => {
    fetchRecentDiaries(8).then(setRecent).catch(() => {})
  }, [])

  const move = (n) =>
    setCursor(({ year, month }) => {
      const d = new Date(year, month + n, 1)
      return { year: d.getFullYear(), month: d.getMonth() }
    })

  const open = (key) => navigate(byDate[key] ? `/diary/${key}` : `/diary/${key}/edit`)
  const count = diaries.filter((d) => d.entry_date.startsWith(`${cursor.year}-${String(cursor.month + 1).padStart(2, '0')}`)).length

  return (
    <div className="page diary-page">
      <PageHeader subtitle="오늘의 기록" title="다이어리" />
      <RecordTabs />

      <section className="diary-calendar paper">
        <span className="tape tape-left" aria-hidden />
        <div className="diary-month">
          <button type="button" className="icon-btn small" onClick={() => move(-1)} aria-label="이전 달">
            <ChevronLeft size={20} />
          </button>
          <div className="diary-month-title">
            <strong>{cursor.month + 1}월</strong>
            <span>
              {cursor.year} · 일기 {count}개
            </span>
          </div>
          <button type="button" className="icon-btn small" onClick={() => move(1)} aria-label="다음 달">
            <ChevronRight size={20} />
          </button>
        </div>

        <div className="diary-grid">
          {WEEK_MON.map((w, i) => (
            <span key={w} className={`diary-week${i === 5 ? ' sat' : ''}${i === 6 ? ' sun' : ''}`}>
              {w}
            </span>
          ))}
          {cells.map((d) => {
            const key = toKey(d)
            const entry = byDate[key]
            const other = d.getMonth() !== cursor.month
            return (
              <button
                key={key}
                type="button"
                className={['diary-cell', other && 'other', key === today && 'today', entry && 'has', entry?.image_url && 'photo', !entry?.image_url && entry?.drawing_url && 'drawing'].filter(Boolean).join(' ')}
                style={entry?.image_url || entry?.drawing_url ? { backgroundImage: `url(${entry.image_url || entry.drawing_url})` } : undefined}
                onClick={() => open(key)}
                aria-label={`${formatDateKo(key)} ${entry ? '일기 보기' : '일기 쓰기'}`}
              >
                <span className="diary-num">{d.getDate()}</span>
                {entry && !entry.image_url && !entry.drawing_url && <span className="diary-mood">📝</span>}
              </button>
            )
          })}
        </div>
      </section>

      <div className="section-head">
        <h3>최근 일기</h3>
      </div>
      {recent.length === 0 ? (
        <div className="empty">
          <BookHeart size={36} />
          <p>아직 쓴 일기가 없어요. 날짜를 눌러 첫 일기를 남겨 보세요.</p>
        </div>
      ) : (
        <div className="polaroid-row">
          {recent.map((d, i) => (
            <Link key={d.id} to={`/diary/${d.entry_date}`} className={`polaroid tilt-${i % 3}`}>
              {d.image_url || d.drawing_url ? <img src={d.image_url || d.drawing_url} alt="" loading="lazy" className={d.image_url ? '' : 'is-drawing'} /> : <span className="polaroid-blank">📝</span>}
              <strong>{d.title || formatDateKo(d.entry_date)}</strong>
              <small>{formatDateKo(d.entry_date)}</small>
            </Link>
          ))}
        </div>
      )}

      <Link to={`/diary/${today}/edit`} className="fab" aria-label="오늘 일기 쓰기">
        <PenLine size={24} />
      </Link>
    </div>
  )
}
