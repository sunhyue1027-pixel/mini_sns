import { NavLink } from 'react-router-dom'
import { CalendarDays, ListChecks, NotebookPen, Sparkles, UserRound } from 'lucide-react'

// 하단 탭 네비게이션: 일정(스크립트) - 피드 - 캘린더 - 메모 - 마이
const TABS = [
  { to: '/posts', label: '일정', Icon: ListChecks },
  { to: '/feed', label: '피드', Icon: Sparkles },
  { to: '/', label: '캘린더', Icon: CalendarDays, end: true, center: true },
  { to: '/memos', label: '메모', Icon: NotebookPen },
  { to: '/my', label: '마이', Icon: UserRound },
]

export default function BottomNav() {
  return (
    <nav className="bottom-nav" aria-label="주요 메뉴">
      {TABS.map(({ to, label, Icon, end, center }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) => `nav-item${isActive ? ' active' : ''}${center ? ' center' : ''}`}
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
