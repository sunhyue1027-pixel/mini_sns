import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CalendarHeart, ImagePlus, MapPin, Plus, RefreshCw, Sparkles } from 'lucide-react'
import Avatar from '../components/Avatar'
import FeedCard from '../components/FeedCard'
import NearbyRecommendations from '../components/NearbyRecommendations'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { fetchFeeds, fetchUpcomingPlaces } from '../lib/api'
import { formatDateKo, formatTime, relativeDay, todayKey } from '../lib/date'

/** SNS 피드 - 약속 장소 주변 추천 + 인스타그램형 게시물 */
export default function FeedPage() {
  const { profile } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [feeds, setFeeds] = useState([])
  const [loading, setLoading] = useState(true)
  const [plans, setPlans] = useState([])
  const [planId, setPlanId] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [f, p] = await Promise.all([fetchFeeds(), fetchUpcomingPlaces(profile.id, todayKey())])
      setFeeds(f)
      setPlans(p)
      setPlanId((cur) => (p.some((x) => x.id === cur) ? cur : p[0]?.id ?? null))
    } catch (e) {
      toast(`피드를 불러오지 못했어요: ${e.message}`, 'error')
    } finally {
      setLoading(false)
    }
  }, [toast, profile.id])

  useEffect(() => {
    load()
  }, [load])

  const plan = plans.find((p) => p.id === planId)

  // 추천 장소로 바로 피드 작성
  const writeAt = (place) => {
    const q = new URLSearchParams({ place: place.name, lat: String(place.lat), lng: String(place.lng) })
    navigate(`/feed/new?${q}`)
  }

  return (
    <div className="page feed-page">
      <header className="feed-header">
        <div className="brand-logo small">
          MO<span>:</span>ON <em className="feed-logo-sub">feed</em>
        </div>
        <div className="page-header-actions">
          <button type="button" className="icon-btn" onClick={load} aria-label="새로고침">
            <RefreshCw size={20} className={loading ? 'spin' : ''} />
          </button>
          <Link to="/feed/new" className="icon-btn" aria-label="새 게시물">
            <ImagePlus size={22} />
          </Link>
        </div>
      </header>

      {/* ---------- 약속 장소 주변 추천 ---------- */}
      <section className="recommend-card" aria-label="약속 장소 주변 추천">
        <div className="recommend-head">
          <Sparkles size={18} aria-hidden />
          <h2>약속 장소 근처 추천</h2>
        </div>

        {plans.length === 0 ? (
          <div className="recommend-empty">
            <CalendarHeart size={30} aria-hidden />
            <p>
              일정에 <b>약속 장소</b>를 적어두면
              <br />
              근처 맛집·카페·놀 곳을 추천해 드려요
            </p>
            <Link to="/posts/new" className="btn btn-soft small">
              <Plus size={15} /> 약속 일정 만들기
            </Link>
          </div>
        ) : (
          <>
            <div className="plan-chips" role="tablist" aria-label="약속 선택">
              {plans.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  role="tab"
                  aria-selected={p.id === planId}
                  className={`plan-chip${p.id === planId ? ' on' : ''}`}
                  style={{ '--tag-color': p.color }}
                  onClick={() => setPlanId(p.id)}
                >
                  <em>{relativeDay(p.start_date)}</em>
                  <strong>{p.title}</strong>
                </button>
              ))}
            </div>
            {plan && (
              <>
                <Link to={`/posts/${plan.id}`} className="plan-summary">
                  <MapPin size={16} aria-hidden />
                  <span>
                    <strong>{plan.place_name}</strong>
                    <small>
                      {formatDateKo(plan.start_date)} {plan.start_time ? formatTime(plan.start_time) : ''} · {plan.title}
                    </small>
                  </span>
                </Link>
                <NearbyRecommendations
                  place={{ name: plan.place_name, lat: plan.place_lat, lng: plan.place_lng }}
                  limit={5}
                  onPick={writeAt}
                />
              </>
            )}
          </>
        )}
      </section>

      {/* ---------- 게시물 작성 바 ---------- */}
      <Link to="/feed/new" className="feed-compose">
        <Avatar user={profile} size={42} />
        <span>오늘 어디 다녀왔나요? 사진으로 남겨보세요</span>
        <span className="feed-compose-btn"><Plus size={18} /></span>
      </Link>

      {/* ---------- 게시물 목록 ---------- */}
      {!loading && feeds.length === 0 && (
        <div className="empty">
          <ImagePlus size={36} aria-hidden />
          <p>아직 게시물이 없어요. 첫 게시물을 올려보세요!</p>
        </div>
      )}
      <div className="feed-list">
        {feeds.map((f) => (
          <FeedCard key={f.id} feed={f} mine={f.user_id === profile.id} />
        ))}
      </div>
    </div>
  )
}
