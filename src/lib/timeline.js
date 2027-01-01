// 시간 블록 배치 유틸 (하루 일정 · 시간표 공용)
export const HOUR_H = 56 // 1시간 높이(px)

/** '14:30:00' → 870 (분) */
export const toMin = (t) => {
  if (!t) return null
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}

/** 870 → '14:30' */
export const minToTime = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

/**
 * 겹치는 블록을 옆으로 나란히 배치
 * items: [{ start, end, ... }] (분 단위) → 각 항목에 lane, lanes 추가
 */
export function layoutBlocks(items) {
  const sorted = [...items].sort((a, b) => a.start - b.start || b.end - a.end)
  const out = []
  let group = []
  let groupEnd = -1
  const flush = () => {
    const laneEnds = []
    group.forEach((it) => {
      let lane = laneEnds.findIndex((end) => end <= it.start)
      if (lane === -1) lane = laneEnds.length
      laneEnds[lane] = it.end
      it.lane = lane
    })
    group.forEach((it) => out.push({ ...it, lanes: laneEnds.length }))
    group = []
  }
  sorted.forEach((it) => {
    if (group.length && it.start >= groupEnd) flush()
    group.push({ ...it })
    groupEnd = Math.max(groupEnd, it.end)
  })
  if (group.length) flush()
  return out
}

/** 블록 위치 스타일 */
export const blockStyle = (it, fromHour = 0) => ({
  top: ((it.start - fromHour * 60) / 60) * HOUR_H,
  height: Math.max(((it.end - it.start) / 60) * HOUR_H - 2, 22),
  left: `calc(${(it.lane / it.lanes) * 100}% + 2px)`,
  width: `calc(${100 / it.lanes}% - 4px)`,
})
