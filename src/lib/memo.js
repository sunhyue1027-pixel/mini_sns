// 메모는 한 페이지 글(content)로 저장. 예전에 제목을 따로 저장한 메모도 한 페이지로 합쳐서 보여줌
export const memoText = (m) => (m.title ? `${m.title}\n${m.content}` : m.content)

/** 목록에 보일 이름: 첫 줄 */
export const memoName = (m) => memoText(m).split('\n').find((l) => l.trim())?.trim() || '새로운 메모'

/** 오늘이면 시간, 올해면 월.일, 아니면 연.월.일 */
export function shortDate(ts) {
  const d = new Date(ts)
  const now = new Date()
  if (d.toDateString() === now.toDateString()) return `${d.getHours() < 12 ? '오전' : '오후'} ${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`
  if (d.getFullYear() === now.getFullYear()) return `${d.getMonth() + 1}. ${d.getDate()}.`
  return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`
}

export const matches = (m, q) => memoText(m).toLowerCase().includes(q.trim().toLowerCase())
