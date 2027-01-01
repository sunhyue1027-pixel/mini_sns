import { useEffect, useMemo, useState } from 'react'
import { Plus, Trash2, X } from 'lucide-react'
import ColorPicker from '../components/ColorPicker'
import PageHeader from '../components/PageHeader'
import RecordTabs from '../components/RecordTabs'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { deleteTimetableItem, fetchTimetable, saveTimetableItem } from '../lib/api'
import { blockStyle, HOUR_H, layoutBlocks, toMin } from '../lib/timeline'

const DAYS = ['월', '화', '수', '목', '금', '토', '일']
const EMPTY = { title: '', day: 0, start_time: '09:00', end_time: '10:00', place: '', color: '#7FDBE6' }

/** 주간 시간표 - 요일별 반복 일정 */
export default function TimetablePage() {
  const { profile } = useAuth()
  const toast = useToast()
  const [items, setItems] = useState([])
  const [weekend, setWeekend] = useState(false)
  const [editing, setEditing] = useState(null) // 폼 값 (id 있으면 수정)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    fetchTimetable()
      .then((list) => {
        setItems(list)
        if (list.some((i) => i.day >= 5)) setWeekend(true)
      })
      .catch((e) => toast(e.message, 'error'))
  }, [toast])

  const days = weekend ? DAYS : DAYS.slice(0, 5)

  // 표시 시간 범위: 기본 9~18시, 일정이 있으면 넓힘
  const [fromHour, toHour] = useMemo(() => {
    const starts = items.map((i) => Math.floor(toMin(i.start_time) / 60))
    const ends = items.map((i) => Math.ceil(toMin(i.end_time) / 60))
    return [Math.min(9, ...starts), Math.max(18, ...ends)]
  }, [items])
  const hours = Array.from({ length: toHour - fromHour }, (_, i) => fromHour + i)

  const byDay = useMemo(
    () =>
      days.map((_, d) =>
        layoutBlocks(items.filter((i) => i.day === d).map((i) => ({ ...i, start: toMin(i.start_time), end: toMin(i.end_time) }))),
      ),
    [items, days],
  )

  const set = (k, v) => setEditing((e) => ({ ...e, [k]: v }))

  const submit = async (e) => {
    e.preventDefault()
    if (!editing.title.trim()) return toast('이름을 입력해 주세요', 'error')
    if (editing.end_time <= editing.start_time) return toast('끝나는 시간이 시작 시간보다 늦어야 해요', 'error')
    setBusy(true)
    try {
      const { id, title, day, start_time, end_time, place, color } = editing
      const saved = await saveTimetableItem(profile.id, { id, title: title.trim(), day, start_time, end_time, place: place.trim(), color })
      setItems((list) => (id ? list.map((i) => (i.id === id ? saved : i)) : [...list, saved]))
      if (day >= 5) setWeekend(true)
      setEditing(null)
      toast(id ? '시간표를 수정했어요' : '시간표에 추가했어요')
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!window.confirm(`'${editing.title}'을(를) 시간표에서 지울까요?`)) return
    try {
      await deleteTimetableItem(editing.id)
      setItems((list) => list.filter((i) => i.id !== editing.id))
      setEditing(null)
      toast('시간표에서 지웠어요')
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  const openNew = (day = 0, hour = 9) =>
    setEditing({ ...EMPTY, day, start_time: `${String(hour).padStart(2, '0')}:00`, end_time: `${String(Math.min(hour + 1, 23)).padStart(2, '0')}:${hour + 1 > 23 ? '59' : '00'}` })

  return (
    <div className="page timetable-page">
      <PageHeader
        subtitle="매주 반복되는 일정"
        title="시간표"
        actions={
          <button type="button" className="chip-btn primary" onClick={() => openNew()}>
            <Plus size={15} /> 추가
          </button>
        }
      />
      <RecordTabs />

      <div className="tt-toolbar">
        <div className="segmented small">
          <button type="button" className={!weekend ? 'on' : ''} onClick={() => setWeekend(false)}>
            월~금
          </button>
          <button type="button" className={weekend ? 'on' : ''} onClick={() => setWeekend(true)}>
            월~일
          </button>
        </div>
        <span className="muted small-text">{items.length}개 수업·일정</span>
      </div>

      <div className="timetable paper" style={{ '--days': days.length }}>
        <div className="tt-head">
          <span />
          {days.map((d, i) => (
            <span key={d} className={i === 5 ? 'sat' : i === 6 ? 'sun' : ''}>
              {d}
            </span>
          ))}
        </div>
        <div className="tt-body" style={{ height: hours.length * HOUR_H }}>
          <div className="tt-hours">
            {hours.map((h) => (
              <span key={h} style={{ height: HOUR_H }}>
                {h}
              </span>
            ))}
          </div>
          {byDay.map((blocks, d) => (
            <div key={d} className="tt-col">
              {hours.map((h) => (
                <button key={h} type="button" className="tt-slot" style={{ height: HOUR_H }} onClick={() => openNew(d, h)} aria-label={`${DAYS[d]}요일 ${h}시에 추가`} />
              ))}
              {blocks.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  className="tt-block"
                  style={{ ...blockStyle(b, fromHour), '--tag-color': b.color }}
                  onClick={() => setEditing({ ...b, start_time: b.start_time.slice(0, 5), end_time: b.end_time.slice(0, 5) })}
                >
                  <strong>{b.title}</strong>
                  {b.place && <small>{b.place}</small>}
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>
      <p className="muted small-text center">빈 칸을 누르면 그 시간에 바로 추가할 수 있어요.</p>

      {editing && (
        <div className="sheet-backdrop" onClick={() => setEditing(null)}>
          <form className="sheet form" onSubmit={submit} onClick={(e) => e.stopPropagation()}>
            <div className="sheet-head">
              <h3>{editing.id ? '시간표 수정' : '시간표 추가'}</h3>
              <button type="button" className="icon-btn small" onClick={() => setEditing(null)} aria-label="닫기">
                <X size={18} />
              </button>
            </div>

            <label className="field">
              <span className="field-label">이름</span>
              <input value={editing.title} onChange={(e) => set('title', e.target.value)} placeholder="예: 영어 회화, 헬스" maxLength={20} autoFocus />
            </label>

            <div className="field">
              <span className="field-label">요일</span>
              <div className="day-pick">
                {DAYS.map((d, i) => (
                  <button key={d} type="button" className={editing.day === i ? 'on' : ''} onClick={() => set('day', i)}>
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <div className="field-row two">
              <label className="field">
                <span className="field-label">시작</span>
                <input type="time" value={editing.start_time} onChange={(e) => set('start_time', e.target.value)} required />
              </label>
              <label className="field">
                <span className="field-label">끝</span>
                <input type="time" value={editing.end_time} onChange={(e) => set('end_time', e.target.value)} required />
              </label>
            </div>

            <label className="field">
              <span className="field-label">장소</span>
              <input value={editing.place} onChange={(e) => set('place', e.target.value)} placeholder="예: 302호 (선택)" maxLength={20} />
            </label>

            <div className="field">
              <span className="field-label">컬러</span>
              <ColorPicker value={editing.color} onChange={(c) => set('color', c)} />
            </div>

            <div className="sheet-actions">
              {editing.id && (
                <button type="button" className="btn btn-ghost" onClick={remove}>
                  <Trash2 size={17} /> 삭제
                </button>
              )}
              <button type="submit" className="btn btn-primary" disabled={busy}>
                {busy ? '저장 중...' : '저장'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
