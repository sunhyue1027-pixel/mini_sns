import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ImagePlus, Images, X } from 'lucide-react'
import DrawingPad from '../components/DrawingPad'
import ImagePicker from '../components/ImagePicker'
import PageHeader from '../components/PageHeader'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { fetchDiary, saveDiary, uploadDiaryDrawing, uploadDiaryImage } from '../lib/api'
import { formatDateLong } from '../lib/date'

/** 일기 쓰기 / 수정 (날짜당 1개) - 사진 · 연필 그림 · 글 */
export default function DiaryFormPage() {
  const { date } = useParams()
  const { user, profile } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const [form, setForm] = useState({ title: '', content: '', image_url: null, drawing_url: null })
  const [editing, setEditing] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [showUnsplash, setShowUnsplash] = useState(false)
  const [busy, setBusy] = useState(false)
  const padRef = useRef(null)
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  useEffect(() => {
    fetchDiary(date)
      .then((d) => {
        if (d) {
          setEditing(true)
          setForm({ title: d.title, content: d.content, image_url: d.image_url, drawing_url: d.drawing_url })
        }
        setLoaded(true)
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
    const pad = padRef.current
    const hasDrawing = pad ? !pad.isEmpty() : !!form.drawing_url
    if (!form.content.trim() && !form.image_url && !hasDrawing) return toast('글, 사진, 그림 중 하나는 남겨 주세요', 'error')
    setBusy(true)
    try {
      // 그림을 새로 그렸거나 고쳤을 때만 다시 업로드
      let drawing_url = form.drawing_url
      if (pad?.isDirty()) drawing_url = hasDrawing ? await uploadDiaryDrawing(user.id, await pad.toBlob()) : null
      await saveDiary(profile.id, date, { title: form.title.trim(), content: form.content.trim(), image_url: form.image_url, drawing_url })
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
        <label className="field">
          <span className="field-label">제목</span>
          <input value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="오늘을 한 줄로 (선택)" maxLength={40} />
        </label>

        <label className="field">
          <span className="field-label">오늘의 이야기</span>
          <textarea className="plain-paper hand" rows={7} value={form.content} onChange={(e) => set('content', e.target.value)} placeholder="오늘 있었던 일, 느낀 점을 짧게 적어 보세요" maxLength={2000} />
        </label>

        <div className="field">
          <span className="field-label">✏️ 그림 그리기</span>
          {/* 예전 그림을 불러온 뒤에 캔버스를 띄워야 바탕에 깔림 */}
          {loaded && <DrawingPad padRef={padRef} initialUrl={form.drawing_url} />}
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

        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          {busy ? '잠시만요...' : editing ? '수정 완료' : '일기 저장'}
        </button>
      </form>
    </div>
  )
}
