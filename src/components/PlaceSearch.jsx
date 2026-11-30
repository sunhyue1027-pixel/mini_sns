import { useState } from 'react'
import { MapPin, Search, X } from 'lucide-react'
import { searchPlaces } from '../lib/places'

/** 약속 장소 검색/선택. value: { name, address, lat, lng } | null */
export default function PlaceSearch({ value, onChange, placeholder = '예: 성수동, 강남역, 롯데월드' }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const search = async () => {
    const q = query.trim()
    if (!q) return
    setLoading(true)
    setError('')
    try {
      setResults(await searchPlaces(q))
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  if (value?.name) {
    return (
      <div className="place-selected">
        <MapPin size={18} aria-hidden />
        <div>
          <strong>{value.name}</strong>
          {value.address && <p>{value.address}</p>}
          {value.lat == null && <p className="warn">위치 정보가 없어 주변 추천은 제공되지 않아요</p>}
        </div>
        <button type="button" className="icon-btn small" onClick={() => onChange(null)} aria-label="장소 지우기">
          <X size={16} />
        </button>
      </div>
    )
  }

  return (
    <div className="place-search">
      <div className="place-input">
        <Search size={16} aria-hidden />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              search()
            }
          }}
          placeholder={placeholder}
        />
        <button type="button" className="chip-btn primary" onClick={search} disabled={loading}>
          {loading ? '검색 중' : '검색'}
        </button>
      </div>
      {error && <p className="warn">{error}</p>}
      {results && (
        <ul className="place-results">
          {results.map((r, i) => (
            <li key={`${r.lat}-${r.lng}-${i}`}>
              <button type="button" onClick={() => { onChange(r); setResults(null); setQuery('') }}>
                <MapPin size={15} aria-hidden />
                <span>
                  <strong>{r.name}</strong>
                  <small>{r.address}</small>
                </span>
              </button>
            </li>
          ))}
          {results.length === 0 && <li className="muted small-text">검색 결과가 없어요. 동네·역 이름으로 검색해 보세요.</li>}
          {query.trim() && (
            <li>
              <button type="button" onClick={() => { onChange({ name: query.trim(), address: '', lat: null, lng: null }); setResults(null); setQuery('') }}>
                <span className="muted">'{query.trim()}' 이름만 저장하기</span>
              </button>
            </li>
          )}
        </ul>
      )}
    </div>
  )
}
