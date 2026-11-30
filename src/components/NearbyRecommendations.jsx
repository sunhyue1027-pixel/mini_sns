import { useEffect, useState } from 'react'
import { ExternalLink, Footprints, RefreshCw } from 'lucide-react'
import { fetchNearby, formatDistance, kakaoMapLink, kakaoSearchLink, NEARBY_TABS, walkMinutes } from '../lib/places'

/** 약속 장소 주변 맛집 · 카페 · 놀 곳 추천 */
export default function NearbyRecommendations({ place, limit = 6, onPick }) {
  const [tab, setTab] = useState('food')
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)

  useEffect(() => {
    let alive = true
    setData(null)
    setError('')
    fetchNearby(place.lat, place.lng)
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError(e.message))
    return () => {
      alive = false
    }
  }, [place.lat, place.lng, reload])

  const list = data?.[tab] ?? []

  return (
    <div className="nearby">
      <div className="nearby-tabs" role="tablist">
        {NEARBY_TABS.map((t) => (
          <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} className={tab === t.key ? 'on' : ''} onClick={() => setTab(t.key)}>
            {t.emoji} {t.label}
            {data && <small>{data[t.key].length}</small>}
          </button>
        ))}
      </div>

      {error && (
        <div className="nearby-empty">
          <p>{error}</p>
          <button type="button" className="chip-btn" onClick={() => setReload((n) => n + 1)}>
            <RefreshCw size={14} /> 다시 시도
          </button>
        </div>
      )}
      {!data && !error && (
        <ul className="nearby-list">
          {Array.from({ length: 3 }, (_, i) => <li key={i} className="skeleton" />)}
        </ul>
      )}
      {data && list.length === 0 && <p className="nearby-empty">근처에 등록된 장소가 없어요</p>}
      {data && list.length > 0 && (
        <ul className="nearby-list">
          {list.slice(0, limit).map((p, i) => (
            <li key={p.id}>
              <span className="nearby-rank">{i + 1}</span>
              <div className="nearby-info">
                <strong>{p.name}</strong>
                <span>
                  {p.kind} · <Footprints size={12} aria-hidden /> 도보 {walkMinutes(p.distance)}분 ({formatDistance(p.distance)})
                </span>
              </div>
              {onPick && (
                <button type="button" className="chip-btn" onClick={() => onPick(p)}>
                  피드 쓰기
                </button>
              )}
              <a className="icon-btn small" href={kakaoMapLink(p.name, p.lat, p.lng)} target="_blank" rel="noreferrer" aria-label={`${p.name} 지도에서 보기`}>
                <ExternalLink size={16} />
              </a>
            </li>
          ))}
        </ul>
      )}
      <div className="nearby-foot">
        <a href={kakaoSearchLink(`${place.name} ${NEARBY_TABS.find((t) => t.key === tab).label.split('·')[0]}`)} target="_blank" rel="noreferrer">
          카카오맵에서 후기 더 보기 <ExternalLink size={12} />
        </a>
        <span>OpenStreetMap 기준 · 가까운 순</span>
      </div>
    </div>
  )
}
