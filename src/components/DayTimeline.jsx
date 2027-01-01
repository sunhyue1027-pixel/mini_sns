import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { formatTimeRange, fromKey, todayKey } from '../lib/date'
import { blockStyle, HOUR_H, layoutBlocks, minToTime, toMin } from '../lib/timeline'

const HOURS = Array.from({ length: 24 }, (_, h) => h)

/** 하루 시간대별 타임라인 (그날 일정 + 그 요일 시간표). 하루 일정 화면과 캘린더 데일리에서 같이 사용 */
export default function DayTimeline({ date, posts, classes = [] }) {
  const navigate = useNavigate()
  const today = todayKey()
  const [now, setNow] = useState(() => new Date())
  const scrollRef = useRef(null)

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
          return {
            key: `p${p.id}`,
            kind: 'post',
            start,
            end,
            title: p.title,
            sub: p.place_name,
            color: p.color || p.category?.color,
            done: p.is_done,
            to: `/posts/${p.id}`,
          }
        }),
      ...classes
        .filter((c) => c.day === weekday)
        .map((c) => ({
          key: `c${c.id}`,
          kind: 'class',
          start: toMin(c.start_time),
          end: toMin(c.end_time),
          title: c.title,
          sub: c.place,
          color: c.color,
        })),
    ]
    return layoutBlocks(items)
  }, [posts, classes, weekday])

  const nowMin = now.getHours() * 60 + now.getMinutes()

  return (
    <>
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
            {blocks.map((b) => {
              // 일정은 상세로 이동, 시간표 수업은 표시만
              const Tag = b.to ? Link : 'div'
              return (
                <Tag
                  key={b.key}
                  to={b.to}
                  className={`time-block ${b.kind}${b.done ? ' done' : ''}`}
                  style={{
                    ...blockStyle(b),
                    '--tag-color': b.color || 'var(--cyan)',
                  }}
                >
                  <strong>{b.title}</strong>
                  <small>
                    {b.kind === 'class' ? '시간표 · ' : ''}
                    {formatTimeRange(minToTime(b.start), minToTime(b.end))}
                    {b.sub ? ` · ${b.sub}` : ''}
                  </small>
                </Tag>
              )
            })}
          </div>

          {date === today && (
            <div className="now-line" style={{ top: (nowMin / 60) * HOUR_H }} aria-hidden>
              <span />
            </div>
          )}
        </div>
      </div>
      <p className="muted small-text center">빈 시간을 누르면 그 시간에 일정을 추가할 수 있어요.</p>
    </>
  )
}
