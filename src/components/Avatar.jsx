/** 프로필 사진(없으면 이름 첫 글자 + 프로필 색상) */
export default function Avatar({ user, size = 40, className = '' }) {
  const style = { width: size, height: size, fontSize: size * 0.42, background: user?.avatar_color ?? 'var(--cyan)' }
  return (
    <span className={`avatar-img ${className}`} style={style} aria-hidden>
      {user?.avatar_url ? <img src={user.avatar_url} alt="" /> : (user?.display_name ?? '?').slice(0, 1)}
    </span>
  )
}
