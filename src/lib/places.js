// 장소 검색 & 주변 추천 (OpenStreetMap 기반, API 키 불필요)
// - 장소 검색: Nominatim
// - 주변 맛집/카페/놀거리: Overpass API (서버 장애 대비 여러 곳 순차 시도)

const NOMINATIM = 'https://nominatim.openstreetmap.org/search'
const OVERPASS_SERVERS = [
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
]

/** 장소 검색 → [{ name, address, lat, lng }] */
export async function searchPlaces(query) {
  const params = new URLSearchParams({
    q: query,
    format: 'jsonv2',
    countrycodes: 'kr',
    'accept-language': 'ko',
    limit: '6',
  })
  const res = await fetch(`${NOMINATIM}?${params}`)
  if (!res.ok) throw new Error('장소 검색에 실패했어요. 잠시 후 다시 시도해 주세요.')
  const data = await res.json()
  return data.map((d) => ({
    name: d.name || d.display_name.split(',')[0],
    address: d.display_name.split(',').slice(0, 4).reverse().join(' ').trim(),
    lat: Number(d.lat),
    lng: Number(d.lon),
  }))
}

/* ---------- 주변 추천 ---------- */
export const NEARBY_TABS = [
  { key: 'food', label: '맛집', emoji: '🍽️' },
  { key: 'cafe', label: '카페·디저트', emoji: '☕' },
  { key: 'play', label: '놀 곳', emoji: '🎡' },
]

const CUISINE_KO = {
  korean: '한식', japanese: '일식', chinese: '중식', italian: '이탈리안', pizza: '피자', burger: '버거',
  chicken: '치킨', sushi: '스시', ramen: '라멘', noodle: '면요리', barbecue: '고기구이', coffee_shop: '커피',
  western: '양식', vietnamese: '베트남', thai: '태국', indian: '인도', mexican: '멕시칸', seafood: '해산물',
  steak_house: '스테이크', bakery: '베이커리', dessert: '디저트', ice_cream: '아이스크림', donut: '도넛',
  sandwich: '샌드위치', curry: '카레', asian: '아시안', french: '프렌치', brunch: '브런치', tea: '차',
}
const KIND_KO = {
  restaurant: '음식점', fast_food: '패스트푸드', cafe: '카페', bakery: '베이커리', ice_cream: '아이스크림',
  park: '공원', escape_game: '방탈출', bowling_alley: '볼링장', amusement_arcade: '오락실', sports_centre: '스포츠',
  attraction: '명소', museum: '박물관', gallery: '갤러리', viewpoint: '전망 명소', theme_park: '테마파크', zoo: '동물원',
  aquarium: '아쿠아리움', cinema: '영화관', theatre: '공연장', arts_centre: '문화공간', karaoke_box: '노래방',
}

function buildQuery(lat, lng) {
  const near = (r) => `(around:${r},${lat},${lng})`
  return `[out:json][timeout:20];(
nwr${near(700)}["amenity"~"^(restaurant|fast_food)$"]["name"];
nwr${near(700)}["amenity"~"^(cafe|ice_cream)$"]["name"];
nwr${near(700)}["shop"~"^(bakery|pastry)$"]["name"];
nwr${near(1500)}["leisure"~"^(park|escape_game|bowling_alley|amusement_arcade|sports_centre)$"]["name"];
nwr${near(1500)}["tourism"~"^(attraction|museum|gallery|viewpoint|theme_park|zoo|aquarium)$"]["name"];
nwr${near(1500)}["amenity"~"^(cinema|theatre|arts_centre|karaoke_box)$"]["name"];
);out center 300;`
}

function distanceM(lat1, lng1, lat2, lng2) {
  const R = 6371000
  const rad = (d) => (d * Math.PI) / 180
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2
  return Math.round(2 * R * Math.asin(Math.sqrt(a)))
}

function classify(tags) {
  if (['restaurant', 'fast_food'].includes(tags.amenity)) return 'food'
  if (['cafe', 'ice_cream'].includes(tags.amenity) || tags.shop) return 'cafe'
  return 'play'
}

function describe(tags) {
  const kind = KIND_KO[tags.amenity] || KIND_KO[tags.shop] || KIND_KO[tags.leisure] || KIND_KO[tags.tourism] || '장소'
  const cuisine = (tags.cuisine ?? '').split(';').map((c) => CUISINE_KO[c.trim()]).filter(Boolean)[0]
  return cuisine ? `${cuisine} · ${kind}` : kind
}

/** 주변 추천 → { food: [...], cafe: [...], play: [...] } (거리순, 결과는 세션 동안 캐시) */
export async function fetchNearby(lat, lng) {
  const cacheKey = `moon:nearby:${lat.toFixed(4)},${lng.toFixed(4)}`
  const cached = sessionStorage.getItem(cacheKey)
  if (cached) return JSON.parse(cached)

  const body = new URLSearchParams({ data: buildQuery(lat, lng) })
  let data = null
  for (const server of OVERPASS_SERVERS) {
    try {
      const res = await fetch(server, { method: 'POST', body })
      if (res.ok) {
        data = await res.json()
        break
      }
    } catch {
      /* 다음 서버 시도 */
    }
  }
  if (!data) throw new Error('추천 서버가 바빠요. 잠시 후 다시 시도해 주세요.')

  const seen = new Set()
  const result = { food: [], cafe: [], play: [] }
  data.elements.forEach((el) => {
    const t = el.tags ?? {}
    const pLat = el.lat ?? el.center?.lat
    const pLng = el.lon ?? el.center?.lon
    const name = t['name:ko'] || t.name
    if (!name || pLat == null || seen.has(name)) return
    seen.add(name)
    result[classify(t)].push({
      id: `${el.type}/${el.id}`,
      name,
      kind: describe(t),
      distance: distanceM(lat, lng, pLat, pLng),
      lat: pLat,
      lng: pLng,
    })
  })
  Object.values(result).forEach((list) => list.sort((a, b) => a.distance - b.distance))
  sessionStorage.setItem(cacheKey, JSON.stringify(result))
  return result
}

export const formatDistance = (m) => (m < 1000 ? `${m}m` : `${(m / 1000).toFixed(1)}km`)
// 도보 약 70m/분
export const walkMinutes = (m) => Math.max(1, Math.round(m / 70))

/** 카카오맵 링크 (후기·영업시간은 카카오맵에서 확인) */
export const kakaoMapLink = (name, lat, lng) =>
  lat != null ? `https://map.kakao.com/link/map/${encodeURIComponent(name)},${lat},${lng}` : `https://map.kakao.com/link/search/${encodeURIComponent(name)}`
export const kakaoSearchLink = (q) => `https://map.kakao.com/link/search/${encodeURIComponent(q)}`
