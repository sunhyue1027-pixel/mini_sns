import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ImagePlus, Images, X } from 'lucide-react'
import ImagePicker from '../components/ImagePicker'
import PageHeader from '../components/PageHeader'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { fetchDiary, saveDiary, uploadDiaryImage } from '../lib/api'
import { formatDateLong } from '../lib/date'
import { MOODS, WEATHERS } from '../lib/diary'

/** 일기 쓰기 / 수정 (날짜당 1개) */
export default function DiaryFormPage() {
  const { date } = useParams()
  const { user, profile } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const [form, setForm] = useState({ title: '', content: '', image_url: null, mood: null, weather: null })
  const [editing, setEditing] = useState(false)
  const [showUnsplash, setShowUnsplash] = useState(false)
  const [busy, setBusy] = useState(false)
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  useEffect(() => {
    fetchDiary(date)
      .then((d) => {
        if (!d) return
        setEditing(true)
        setForm({ title: d.title, content: d.content, image_url: d.image_url, mood: d.mood, weather: d.weather })
      })
      .catch((e) => toast(e.message, 'error'))
  }, [date, toast])

  const onFile = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setBusy(true)
    try {
      set('image_url', await uploadDiaryImage(user.id, file))
      setShowUnsplash(false)
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!form.content.trim() && !form.image_url) return toast('사진이나 글을 하나 이상 남겨 주세요', 'error')
    setBusy(true)
    try {
      await saveDiary(profile.id, date, { ...form, title: form.title.trim(), content: form.content.trim() })
      toast(editing ? '일기를 고쳤어요 ✏️' : '오늘의 일기를 남겼어요 📔')
      navigate(`/diary/${date}`, { replace: true })
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page diary-form-page">
      <PageHeader back subtitle={formatDateLong(date)} title={editing ? '일기 고치기' : '일기 쓰기'} />

      <form className="form" onSubmit={submit}>
        <div className="field">
          <span className="field-label">날씨</span>
          <div className="emoji-pick">
            {WEATHERS.map((w) => (
              <button key={w.value} type="button" className={form.weather === w.value ? 'on' : ''} onClick={() => set('weather', form.weather === w.value ? null : w.value)}>
                <em>{w.emoji}</em>
                <small>{w.label}</small>
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <span className="field-label">오늘의 기분</span>
          <div className="emoji-pick">
            {MOODS.map((m) => (
              <button key={m.value} type="button" className={form.mood === m.value ? 'on' : ''} onClick={() => set('mood', form.mood === m.value ? null : m.value)}>
                <em>{m.emoji}</em>
                <small>{m.label}</small>
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <span className="field-label">사진</span>
          {form.image_url ? (
            <div className="diary-photo-edit">
              <img src={form.image_url} alt="선택한 사진" />
              <button type="button" className="icon-btn small" onClick={() => set('image_url', null)} aria-label="사진 빼기">
                <X size={16} />
              </button>
            </div>
          ) : (
            <div className="photo-actions">
              <label className={`photo-action${busy ? ' busy' : ''}`}>
                <ImagePlus size={20} /> 내 사진 올리기
                <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={onFile} disabled={busy} />
              </label>
              <button type="button" className="photo-action" onClick={() => setShowUnsplash((v) => !v)}>
                <Images size={20} /> 추천 사진에서 고르기
              </button>
            </div>
          )}
          {showUnsplash && !form.image_url && <ImagePicker value={form.image_url} onChange={(url) => set('image_url', url)} />}
        </div>

        <label className="field">
          <span className="field-label">제목</span>
          <input value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="오늘을 한 줄로 (선택)" maxLength={40} />
        </label>

        <label className="field">
          <span className="field-label">오늘의 이야기</span>
          <textarea className="lined hand" rows={8} value={form.content} onChange={(e) => set('content', e.target.value)} placeholder="오늘 있었던 일, 느낀 점을 짧게 적어 보세요" maxLength={2000} />
        </label>

        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          {busy ? '잠시만요...' : editing ? '수정 완료' : '일기 저장'}
        </button>
      </form>
    </div>
  )
}
