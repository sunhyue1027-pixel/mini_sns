import { useCallback, useEffect, useState } from 'react'
import { Check, ImageOff, RefreshCw, Search } from 'lucide-react'
import { fetchRandomImages } from '../lib/unsplash'

/**
 * 게시물 이미지 선택
 * 2단계: Unsplash 랜덤 이미지 여러 개 보여주기
 * 3단계: 마음에 드는 이미지 선택 (새로고침으로 다른 이미지 보기)
 * 4단계: 선택한 이미지 링크를 image_url로 상위에 전달 → posts.image_url 저장
 */
export default function ImagePicker({ value, onChange }) {
  const [images, setImages] = useState([])
  const [loading, setLoading] = useState(false)
  const [query, setQuery] = useState('')

  const load = useCallback(async (q = '') => {
    setLoading(true)
    try {
      setImages(await fetchRandomImages(6, q))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  return (
    <div className="image-picker">
      <form
        className="image-search"
        onSubmit={(e) => {
          e.preventDefault()
          load(query)
        }}
      >
        <Search size={16} aria-hidden />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="키워드 (예: coffee, office)" />
        <button type="button" className="chip-btn" onClick={() => load(query)} disabled={loading}>
          <RefreshCw size={14} className={loading ? 'spin' : ''} /> 새로고침
        </button>
      </form>

      <div className="image-grid">
        {images.map((img) => {
          const selected = value === img.url
          return (
            <button
              type="button"
              key={img.id}
              className={`image-option${selected ? ' selected' : ''}`}
              onClick={() => onChange(selected ? null : img.url)}
              aria-pressed={selected}
              aria-label={`이미지 선택 (${img.author})`}
            >
              <img src={img.thumb} alt="" loading="lazy" />
              {selected && (
                <span className="image-check">
                  <Check size={16} strokeWidth={3} />
                </span>
              )}
            </button>
          )
        })}
      </div>

      {value && (
        <div className="image-selected">
          <img src={value} alt="선택한 이미지" />
          <button type="button" className="chip-btn" onClick={() => onChange(null)}>
            <ImageOff size={14} /> 이미지 빼기
          </button>
        </div>
      )}
    </div>
  )
}
