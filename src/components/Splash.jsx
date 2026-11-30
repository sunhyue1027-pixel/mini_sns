export default function Splash({ text = '불러오는 중...' }) {
  return (
    <div className="splash">
      <div className="brand-logo">
        MO<span>:</span>ON
      </div>
      <p>{text}</p>
    </div>
  )
}
