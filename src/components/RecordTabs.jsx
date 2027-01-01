import { NavLink } from 'react-router-dom'

// '기록' 탭 안의 하위 메뉴: 다이어리 / 하루 일정 / 시간표 / 메모
export const RECORD_PATHS = ['/diary', '/day', '/timetable', '/memos']

const TABS = [
  { to: '/diary', label: '다이어리' },
  { to: '/day', label: '하루 일정' },
  { to: '/timetable', label: '시간표' },
  { to: '/memos', label: '메모' },
]

export default function RecordTabs() {
  return (
    <nav className="record-tabs" aria-label="기록 메뉴">
      {TABS.map((t) => (
        <NavLink key={t.to} to={t.to} className={({ isActive }) => (isActive ? 'on' : '')}>
          {t.label}
        </NavLink>
      ))}
    </nav>
  )
}
