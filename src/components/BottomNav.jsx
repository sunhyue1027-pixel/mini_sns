import { NavLink, useLocation } from 'react-router-dom'
import { BookHeart, CalendarDays, ListChecks, NotebookPen, UserRound } from 'lucide-react'
import { RECORD_PATHS } from './RecordTabs'

// 하단 탭 네비게이션: 일정 - 메모 - 캘린더 - 기록(다이어리·하루 일정·시간표) - 마이
const TABS = [
  { to: '/posts', label: '일정', Icon: ListChecks },
  { to: '/memos', label: '메모', Icon: NotebookPen },
  { to: '/', label: '캘린더', Icon: CalendarDays, end: true, center: true },
  { to: '/diary', label: '기록', Icon: BookHeart, group: RECORD_PATHS },
  { to: '/my', label: '마이', Icon: UserRound },
]

export default function BottomNav() {
  const { pathname } = useLocation()
  return (
    <nav className="bottom-nav" aria-label="주요 메뉴">
      {TABS.map(({ to, label, Icon, end, center, group }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) => {
            const active = isActive || group?.some((p) => pathname.startsWith(p))
            return `nav-item${active ? ' active' : ''}${center ? ' center' : ''}`
          }}
        >
          <span className="nav-icon">
            <Icon size={center ? 24 : 22} strokeWidth={2} aria-hidden />
          </span>
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  )
}
