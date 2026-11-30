// 날짜/시간 관련 유틸 함수 모음
export const pad = (n) => String(n).padStart(2, '0')
export const WEEK = ['일', '월', '화', '수', '목', '금', '토']

/** Date → 'YYYY-MM-DD' (로컬 기준) */
export const toKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

/** 'YYYY-MM-DD' → Date */
export const fromKey = (key) => {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const todayKey = () => toKey(new Date())

/** 달력에 그릴 날짜 배열 (5주 또는 6주) */
export function monthGrid(year, month, weekStart = 0) {
  const first = new Date(year, month, 1)
  const offset = (first.getDay() - weekStart + 7) % 7
  const cells = Array.from({ length: 42 }, (_, i) => new Date(year, month, 1 - offset + i))
  return cells[35].getMonth() !== month ? cells.slice(0, 35) : cells
}

/** '11월 30일 (월)' */
export function formatDateKo(key) {
  const d = fromKey(key)
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${WEEK[d.getDay()]})`
}

/** '2026년 11월 30일 월요일' */
export function formatDateLong(key) {
  const d = fromKey(key)
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 ${WEEK[d.getDay()]}요일`
}

/** '14:30:00' → '오후 2:30' */
export function formatTime(t) {
  if (!t) return ''
  const [h, m] = t.split(':').map(Number)
  const ap = h < 12 ? '오전' : '오후'
  const hh = h % 12 === 0 ? 12 : h % 12
  return `${ap} ${hh}:${pad(m)}`
}

export function formatTimeRange(start, end) {
  if (!start) return '종일'
  return end ? `${formatTime(start)} - ${formatTime(end)}` : formatTime(start)
}

/** timestamp → '2026.11.30 14:05' */
export function formatStamp(ts) {
  const d = new Date(ts)
  return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** '방금 전', '5분 전', '3시간 전', '2일 전', 이후엔 날짜 */
export function timeAgo(ts) {
  const sec = Math.floor((Date.now() - new Date(ts).getTime()) / 1000)
  if (sec < 60) return '방금 전'
  if (sec < 3600) return `${Math.floor(sec / 60)}분 전`
  if (sec < 86400) return `${Math.floor(sec / 3600)}시간 전`
  if (sec < 86400 * 7) return `${Math.floor(sec / 86400)}일 전`
  return formatStamp(ts).slice(0, 10)
}

/** 오늘 기준 상대 표시 */
export function relativeDay(key) {
  const diff = Math.round((fromKey(key) - fromKey(todayKey())) / 86400000)
  if (diff === 0) return '오늘'
  if (diff === 1) return '내일'
  if (diff === -1) return '어제'
  return diff > 0 ? `D-${diff}` : `${-diff}일 전`
}

export const REMIND_OPTIONS = [
  { value: null, label: '알림 없음' },
  { value: 0, label: '정시' },
  { value: 10, label: '10분 전' },
  { value: 30, label: '30분 전' },
  { value: 60, label: '1시간 전' },
  { value: 1440, label: '하루 전' },
]

export const remindLabel = (v) => REMIND_OPTIONS.find((o) => o.value === v)?.label ?? `${v}분 전`

/** 일정 정렬용 키 */
export const sortKey = (p) => `${p.start_date} ${p.start_time ?? '00:00:00'}`
