import { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Check, Plus } from 'lucide-react'
import ImagePicker from '../components/ImagePicker'
import PageHeader from '../components/PageHeader'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { createCategory, fetchCategories, fetchPost, savePost } from '../lib/api'
import { REMIND_OPTIONS, todayKey } from '../lib/date'

export const PRESET_COLORS = ['#7FDBE6', '#4FC3D9', '#F7B6C8', '#FF8FA3', '#B39DDB', '#81C784', '#FFD166', '#FFB085']

/** 게시물(일정) 작성/수정 - 날짜, 시간, 컬러, 카테고리, 알림, 이미지 */
export default function PostFormPage() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { profile } = useAuth()
  const toast = useToast()

  const [categories, setCategories] = useState([])
  const [saving, setSaving] = useState(false)
  const [showImage, setShowImage] = useState(params.get('public') === '1')
  const [newCat, setNewCat] = useState(null) // { name, color } 입력 중일 때
  const [form, setForm] = useState({
    title: '',
    caption: '',
    is_public: params.get('public') === '1',
    start_date: params.get('date') ?? todayKey(),
    start_time: '',
    end_time: '',
    category_id: null,
    color: PRESET_COLORS[0],
    remind_minutes: profile?.notify_enabled ? (profile.default_remind_minutes ?? null) : null,
    image_url: null,
  })

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }))

  useEffect(() => {
    fetchCategories(profile.id).then(setCategories).catch((e) => toast(e.message, 'error'))
  }, [toast, profile.id])

  // 수정 모드: 기존 일정 불러오기
  useEffect(() => {
    if (!isEdit) return
    fetchPost(id)
      .then((p) => {
        if (!p) return
        setForm({
          title: p.title,
          caption: p.caption ?? '',
          is_public: p.is_public,
          start_date: p.start_date,
          start_time: p.start_time?.slice(0, 5) ?? '',
          end_time: p.end_time?.slice(0, 5) ?? '',
          category_id: p.category_id,
          color: p.color,
          remind_minutes: p.remind_minutes,
          image_url: p.image_url,
        })
        if (p.image_url) setShowImage(true)
      })
      .catch((e) => toast(e.message, 'error'))
  }, [id, isEdit, toast])

  const pickCategory = (c) => {
    if (form.category_id === c.id) set('category_id', null)
    else setForm((f) => ({ ...f, category_id: c.id, color: c.color }))
  }

  const addCategory = async () => {
    const name = newCat?.name.trim()
    if (!name) return
    try {
      const c = await createCategory(profile.id, name, newCat.color)
      setCategories((list) => [...list, c])
      setForm((f) => ({ ...f, category_id: c.id, color: c.color }))
      setNewCat(null)
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!form.title.trim()) return toast('제목을 입력해 주세요', 'error')
    if (form.start_time && form.end_time && form.end_time < form.start_time)
      return toast('종료 시간이 시작 시간보다 빨라요', 'error')
    if (form.end_time && !form.start_time) return toast('시작 시간을 먼저 선택해 주세요', 'error')
    setSaving(true)
    try {
      const saved = await savePost(
        profile.id,
        {
          ...form,
          title: form.title.trim(),
          start_time: form.start_time || null,
          end_time: form.end_time || null,
          image_url: showImage ? form.image_url : null,
        },
        id,
      )
      toast(isEdit ? '일정을 수정했어요' : '일정을 등록했어요 ✨')
      navigate(`/posts/${saved.id}`, { replace: true })
    } catch (err) {
      toast(`저장 실패: ${err.message}`, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="page form-page">
      <PageHeader back title={isEdit ? '일정 수정' : '새 일정'} />

      <form className="form" onSubmit={submit}>
        <label className="field">
          <span className="field-label">제목 *</span>
          <input value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="일정 제목을 입력하세요" maxLength={60} required />
        </label>

        <label className="field">
          <span className="field-label">내용 (캡션)</span>
          <textarea value={form.caption} onChange={(e) => set('caption', e.target.value)} placeholder="메모, 장소, 준비물 또는 피드에 남길 한마디" rows={3} maxLength={1000} />
        </label>

        <div className="field-row">
          <label className="field">
            <span className="field-label">날짜</span>
            <input type="date" value={form.start_date} onChange={(e) => set('start_date', e.target.value)} required />
          </label>
        </div>
        <div className="field-row two">
          <label className="field">
            <span className="field-label">시작 시간</span>
            <input type="time" value={form.start_time} onChange={(e) => set('start_time', e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">종료 시간</span>
            <input type="time" value={form.end_time} onChange={(e) => set('end_time', e.target.value)} />
          </label>
        </div>
        <p className="hint">시간을 비워두면 '종일' 일정으로 등록돼요.</p>

        <div className="field">
          <span className="field-label">카테고리</span>
          <div className="chip-row wrap">
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`chip${form.category_id === c.id ? ' on' : ''}`}
                style={{ '--tag-color': c.color }}
                onClick={() => pickCategory(c)}
              >
                <span className="dot" /> {c.name}
              </button>
            ))}
            {!newCat && (
              <button type="button" className="chip dashed" onClick={() => setNewCat({ name: '', color: PRESET_COLORS[2] })}>
                <Plus size={14} /> 새 카테고리
              </button>
            )}
          </div>
          {newCat && (
            <div className="inline-create">
              <input type="color" value={newCat.color} onChange={(e) => setNewCat({ ...newCat, color: e.target.value })} aria-label="카테고리 색상" />
              <input value={newCat.name} onChange={(e) => setNewCat({ ...newCat, name: e.target.value })} placeholder="카테고리 이름" maxLength={12} autoFocus />
              <button type="button" className="chip-btn primary" onClick={addCategory}>추가</button>
              <button type="button" className="chip-btn" onClick={() => setNewCat(null)}>취소</button>
            </div>
          )}
        </div>

        <div className="field">
          <span className="field-label">컬러</span>
          <div className="swatches">
            {PRESET_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                className={`swatch${form.color.toLowerCase() === c.toLowerCase() ? ' on' : ''}`}
                style={{ background: c }}
                onClick={() => set('color', c)}
                aria-label={`색상 ${c}`}
              >
                {form.color.toLowerCase() === c.toLowerCase() && <Check size={16} strokeWidth={3} />}
              </button>
            ))}
            <label className="swatch custom" title="직접 선택" style={{ background: form.color }}>
              <input type="color" value={form.color} onChange={(e) => set('color', e.target.value)} aria-label="사용자 지정 색상" />
              <Plus size={16} />
            </label>
          </div>
        </div>

        <label className="field">
          <span className="field-label">알림</span>
          <select
            value={form.remind_minutes === null ? '' : String(form.remind_minutes)}
            onChange={(e) => set('remind_minutes', e.target.value === '' ? null : Number(e.target.value))}
          >
            {REMIND_OPTIONS.map((o) => (
              <option key={o.label} value={o.value === null ? '' : String(o.value)}>
                {o.label}
              </option>
            ))}
          </select>
        </label>

        <div className="field">
          <div className="field-label-row">
            <span className="field-label">대표 이미지 (Unsplash)</span>
            <label className="switch">
              <input type="checkbox" checked={showImage} onChange={(e) => setShowImage(e.target.checked)} />
              <span className="slider" />
            </label>
          </div>
          {showImage && <ImagePicker value={form.image_url} onChange={(url) => set('image_url', url)} />}
        </div>

        <div className="field share-field">
          <div className="field-label-row">
            <span className="field-label">
              피드에 공개
              <small className="hint-inline">{form.is_public ? '다른 사용자가 보고 좋아요·댓글을 남길 수 있어요' : '나만 볼 수 있어요'}</small>
            </span>
            <label className="switch">
              <input type="checkbox" checked={form.is_public} onChange={(e) => set('is_public', e.target.checked)} />
              <span className="slider" />
            </label>
          </div>
        </div>

        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={() => navigate(-1)}>
            취소
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? '저장 중...' : '저장'}
          </button>
        </div>
      </form>
    </div>
  )
}
