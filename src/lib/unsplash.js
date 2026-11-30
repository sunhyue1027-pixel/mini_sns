// Unsplash 랜덤 이미지 가져오기
// - VITE_UNSPLASH_ACCESS_KEY가 있으면 Unsplash API(/photos/random) 사용
// - 키가 없거나 요청 실패(한도 초과 등) 시 Picsum(Unsplash 사진 기반)으로 대체
const KEY = import.meta.env.VITE_UNSPLASH_ACCESS_KEY

export async function fetchRandomImages(count = 6, query = '') {
  if (KEY) {
    try {
      const params = new URLSearchParams({ count: String(count), orientation: 'landscape' })
      if (query.trim()) params.set('query', query.trim())
      const res = await fetch(`https://api.unsplash.com/photos/random?${params}`, {
        headers: { Authorization: `Client-ID ${KEY}` },
      })
      if (res.ok) {
        const data = await res.json()
        return data.map((p) => ({
          id: p.id,
          thumb: p.urls.small,
          url: p.urls.regular,
          author: p.user?.name ?? 'Unsplash',
        }))
      }
    } catch (e) {
      console.warn('Unsplash 요청 실패, 대체 이미지를 사용합니다.', e)
    }
  }
  const seed = Math.random().toString(36).slice(2, 8)
  return Array.from({ length: count }, (_, i) => {
    const s = `${seed}${i}`
    return {
      id: s,
      thumb: `https://picsum.photos/seed/${s}/400/260`,
      url: `https://picsum.photos/seed/${s}/1080/700`,
      author: 'Unsplash via Picsum',
    }
  })
}

export const hasUnsplashKey = Boolean(KEY)
