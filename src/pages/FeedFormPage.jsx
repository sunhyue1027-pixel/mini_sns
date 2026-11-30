import { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Image, Upload } from 'lucide-react'
import ImagePicker from '../components/ImagePicker'
import PageHeader from '../components/PageHeader'
import PlaceSearch from '../components/PlaceSearch'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { fetchFeed, saveFeed, uploadFeedImage } from '../lib/api'

/**
 * 피드 게시물 작성/수정 (인스타그램형)
 * 1단계: 내용(캡션) 입력
 * 2단계: Unsplash 랜덤 이미지 여러 개 보기 (또는 내 사진 업로드)
 * 3단계: 마음에 드는 이미지 선택 (새로고침으로 다른 이미지)
 * 4단계: 선택한 이미지 링크를 image_url에 저장
 */
export default function FeedFormPage() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { profile, user } = useAuth()
  const toast = useToast()

  const [caption, setCaption] = useState('')
  const [imageUrl, setImageUrl] = useState(null)
  const [source, setSource] = useState('unsplash')
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [place, setPlace] = useState(() =>
    params.get('place')
      ? { name: params.get('place'), address: '', lat: Number(params.get('lat')) || null, lng: Number(params.get('lng')) || null }
      : null,
  )

  useEffect(() => {
    if (!isEdit) return
    fetchFeed(id)
      .then((f) => {
        if (!f) return
        setCaption(f.caption)
        setImageUrl(f.image_url)
        setPlace(f.place_name ? { name: f.place_name, address: '', lat: f.place_lat, lng: f.place_lng } : null)
      })
      .catch((e) => toast(e.message, 'error'))
  }, [id, isEdit, toast])

  const onFile = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setUploading(true)
    try {
      setImageUrl(await uploadFeedImage(user.id, file))
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setUploading(false)
    }
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!imageUrl) return toast('사진을 선택해 주세요', 'error')
    setSaving(true)
    try {
      const saved = await saveFeed(
        profile.id,
        {
          caption: caption.trim(),
          image_url: imageUrl,
          place_name: place?.name ?? null,
          place_lat: place?.lat ?? null,
          place_lng: place?.lng ?? null,
        },
        id,
      )
      toast(isEdit ? '게시물을 수정했어요' : '피드에 올렸어요 ✨')
      navigate(isEdit ? `/feed/${saved.id}` : '/feed', { replace: true })
    } catch (err) {
      toast(`저장 실패: ${err.message}`, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="page form-page">
      <PageHeader back title={isEdit ? '게시물 수정' : '새 게시물'} />

      <form className="form" onSubmit={submit}>
        {imageUrl && (
          <div className="feed-preview">
            <img src={imageUrl} alt="선택한 사진 미리보기" />
          </div>
        )}

        <label className="field">
          <span className="field-label">1. 내용 (캡션)</span>
          <textarea value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="문구를 입력하세요... #오늘의일정" rows={4} maxLength={2200} />
          <span className="hint right">{caption.length} / 2200</span>
        </label>

        <div className="field">
          <span className="field-label">2. 사진 선택</span>
          <div className="segmented" role="tablist">
            <button type="button" role="tab" aria-selected={source === 'unsplash'} className={source === 'unsplash' ? 'on' : ''} onClick={() => setSource('unsplash')}>
              <Image size={15} /> Unsplash
            </button>
            <button type="button" role="tab" aria-selected={source === 'upload'} className={source === 'upload' ? 'on' : ''} onClick={() => setSource('upload')}>
              <Upload size={15} /> 내 사진
            </button>
          </div>
          {source === 'unsplash' ? (
            <ImagePicker value={imageUrl} onChange={setImageUrl} />
          ) : (
            <label className={`upload-box${uploading ? ' busy' : ''}`}>
              <Upload size={26} aria-hidden />
              <span>{uploading ? '업로드 중...' : '눌러서 사진 올리기 (5MB 이하)'}</span>
              <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={onFile} disabled={uploading} />
            </label>
          )}
        </div>

        <div className="field">
          <span className="field-label">3. 장소 태그 (선택)</span>
          <PlaceSearch value={place} onChange={setPlace} placeholder="어디에서 찍었나요?" />
        </div>

        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={() => navigate(-1)}>
            취소
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving || uploading}>
            {saving ? '올리는 중...' : isEdit ? '수정 완료' : '공유하기'}
          </button>
        </div>
      </form>
    </div>
  )
}
