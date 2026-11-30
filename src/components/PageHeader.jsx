import { useNavigate } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'

/** 페이지 상단 헤더 (뒤로가기 / 제목 / 우측 액션) */
export default function PageHeader({ title, subtitle, back = false, actions }) {
  const navigate = useNavigate()
  return (
    <header className="page-header">
      {back && (
        <button type="button" className="icon-btn" onClick={() => navigate(-1)} aria-label="뒤로가기">
          <ChevronLeft size={24} />
        </button>
      )}
      <div className="page-header-text">
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
        <h1 className="page-title">{title}</h1>
      </div>
      {actions && <div className="page-header-actions">{actions}</div>}
    </header>
  )
}
