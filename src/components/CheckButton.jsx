import { Check } from 'lucide-react'

/** 완료 체크용 동그란 체크박스 (터치 영역 44px) */
export default function CheckButton({ checked, onChange, color = 'var(--cyan-strong)', label = '완료 체크', size = 'md' }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      className={`check-btn check-${size}${checked ? ' checked' : ''}`}
      style={{ '--check-color': color }}
      onClick={(e) => {
        e.stopPropagation()
        e.preventDefault()
        onChange(!checked)
      }}
    >
      <span className="check-box">{checked && <Check size={size === 'sm' ? 13 : 16} strokeWidth={3} />}</span>
    </button>
  )
}
