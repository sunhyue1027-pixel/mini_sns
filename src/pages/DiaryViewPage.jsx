import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Pencil, PenLine, Trash2 } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import { useToast } from '../context/ToastContext'
import { deleteDiary, fetchDiary } from '../lib/api'
import { formatDateLong, fromKey, toKey } from '../lib/date'
import { moodOf, weatherOf } from '../lib/diary'

const shift = (key, n) => {
  const d = fromKey(key)
  d.setDate(d.getDate() + n)
  return toKey(d)
}

/** 일기장 보기: 날짜를 누르면 종이 일기장처럼 펼쳐짐 */
export default function DiaryViewPage() {
  const { date } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const [diary, setDiary] = useState(undefined) // undefined: 불러오는 중, null: 없음

  useEffect(() => {
    let alive = true
    fetchDiary(date)
      .then((d) => alive && setDiary(d))
      .catch((e) => toast(e.message, 'error'))
    return () => {
      alive = false
    }
  }, [date, toast])

  const remove = async () => {
    if (!window.confirm('이 날의 일기를 지울까요?')) return
    try {
      await deleteDiary(diary.id)
      toast('일기를 지웠어요')
      navigate('/diary', { replace: true })
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  const mood = moodOf(diary?.mood)
  const weather = weatherOf(diary?.weather)

  return (
    <div className="page diary-view-page">
      <PageHeader
        back
        title="일기장"
        actions={
          diary && (
            <>
              <Link to={`/diary/${date}/edit`} className="icon-btn" aria-label="일기 수정">
                <Pencil size={19} />
              </Link>
              <button type="button" className="icon-btn danger" onClick={remove} aria-label="일기 삭제">
                <Trash2 size={19} />
              </button>
            </>
          )
        }
      />

      <div className="diary-day-nav">
        <button type="button" className="icon-btn small" onClick={() => navigate(`/diary/${shift(date, -1)}`, { replace: true })} aria-label="전날">
          <ChevronLeft size={20} />
        </button>
        <span className="hand">{formatDateLong(date)}</span>
        <button type="button" className="icon-btn small" onClick={() => navigate(`/diary/${shift(date, 1)}`, { replace: true })} aria-label="다음날">
          <ChevronRight size={20} />
        </button>
      </div>

      <article className="diary-sheet paper">
        <span className="binder" aria-hidden />
        {diary === undefined ? (
          <p className="muted center">불러오는 중...</p>
        ) : diary === null ? (
          <div className="diary-empty">
            <p className="hand big">아직 비어 있는 페이지예요</p>
            <p className="muted small-text">사진 한 장과 짧은 글로 오늘을 남겨 보세요.</p>
            <Link to={`/diary/${date}/edit`} className="btn btn-primary">
              <PenLine size={18} /> 일기 쓰기
            </Link>
          </div>
        ) : (
          <>
            <div className="diary-stamps">
              {weather && (
                <span className="stamp">
                  <em>{weather.emoji}</em> {weather.label}
                </span>
              )}
              {mood && (
                <span className="stamp pink">
                  <em>{mood.emoji}</em> {mood.label}
                </span>
              )}
            </div>

            {diary.image_url && (
              <figure className="diary-photo">
                <span className="tape tape-center" aria-hidden />
                <img src={diary.image_url} alt="" />
              </figure>
            )}

            {diary.title && <h2 className="diary-title hand">{diary.title}</h2>}
            <p className="diary-text hand">{diary.content}</p>
          </>
        )}
      </article>
    </div>
  )
}
