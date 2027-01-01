import { useState } from 'react'
import { Check } from 'lucide-react'

// ---- CMYK ↔ HEX 변환 (C·M·Y·K는 0~100%) ----
const clamp = (n) => Math.min(100, Math.max(0, Math.round(Number(n) || 0)))

export function cmykToHex({ c, m, y, k }) {
  const ch = (v) => Math.round(255 * (1 - v / 100) * (1 - k / 100)).toString(16).padStart(2, '0')
  return `#${ch(c)}${ch(m)}${ch(y)}`.toUpperCase()
}

export function hexToCmyk(hex) {
  const n = parseInt((hex ?? '#000000').replace('#', '').padEnd(6, '0').slice(0, 6), 16)
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => v / 255)
  const k = 1 - Math.max(r, g, b)
  if (k >= 1) return { c: 0, m: 0, y: 0, k: 100 }
  const f = (v) => clamp(((1 - v - k) / (1 - k)) * 100)
  return { c: f(r), m: f(g), y: f(b), k: clamp(k * 100) }
}

// 밝은 색 위에서는 체크 표시를 어둡게
const isLight = (hex) => {
  const n = parseInt(hex.slice(1), 16)
  return ((n >> 16) & 255) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114 > 170
}

// ---- 컬러표: CMYK 값으로 정의한 4가지 묶음 ----
const group = (label, list) => ({ label, colors: list.map(([c, m, y, k]) => cmykToHex({ c, m, y, k })) })

export const COLOR_TABLE = [
  group('파스텔', [[30, 0, 5, 0], [0, 25, 5, 0], [0, 10, 40, 0], [20, 0, 30, 0], [20, 20, 0, 0], [0, 25, 30, 0], [15, 5, 0, 0], [5, 15, 0, 0]]),
  group('비비드', [[70, 0, 10, 0], [0, 70, 20, 0], [0, 15, 85, 0], [60, 0, 80, 0], [55, 60, 0, 0], [0, 55, 75, 0], [85, 35, 0, 0], [0, 85, 85, 0]]),
  group('딥', [[90, 30, 30, 20], [20, 90, 50, 20], [10, 40, 100, 20], [80, 20, 90, 30], [70, 80, 10, 20], [30, 70, 90, 25], [100, 70, 10, 30], [40, 100, 90, 30]]),
  group('뉴트럴', [[0, 0, 0, 5], [0, 0, 0, 20], [0, 0, 0, 45], [0, 0, 0, 75], [5, 10, 20, 0], [15, 25, 40, 10], [30, 40, 55, 35], [20, 10, 0, 60]]),
]

const CHANNELS = [
  ['c', 'C', '시안'],
  ['m', 'M', '마젠타'],
  ['y', 'Y', '옐로'],
  ['k', 'K', '블랙'],
]

/** CMYK 슬라이더 + 컬러표. value/onChange 는 HEX 문자열 */
export default function ColorPicker({ value, onChange }) {
  const hex = (value ?? '#000000').toUpperCase()
  // 슬라이더를 움직일 때 HEX 반올림으로 값이 튀지 않도록 CMYK 를 따로 기억
  const [state, setState] = useState({ hex, cmyk: hexToCmyk(hex) })
  if (state.hex !== hex) setState({ hex, cmyk: hexToCmyk(hex) })
  const cmyk = state.hex === hex ? state.cmyk : hexToCmyk(hex)

  const setChannel = (key, v) => {
    const next = { ...cmyk, [key]: clamp(v) }
    const nextHex = cmykToHex(next)
    setState({ hex: nextHex, cmyk: next })
    onChange(nextHex)
  }

  return (
    <div className="color-picker">
      <div className="cmyk-head">
        <span className="cmyk-preview" style={{ background: hex }} aria-hidden />
        <div>
          <strong>
            C {cmyk.c} · M {cmyk.m} · Y {cmyk.y} · K {cmyk.k}
          </strong>
          <small>{hex}</small>
        </div>
      </div>

      {CHANNELS.map(([key, short, name]) => (
        <label key={key} className="cmyk-row">
          <span className={`cmyk-key ${key}`}>{short}</span>
          <input
            type="range"
            min={0}
            max={100}
            value={cmyk[key]}
            onChange={(e) => setChannel(key, e.target.value)}
            style={{ '--track': `linear-gradient(90deg, ${cmykToHex({ ...cmyk, [key]: 0 })}, ${cmykToHex({ ...cmyk, [key]: 100 })})` }}
            aria-label={`${name} ${cmyk[key]}%`}
          />
          <input type="number" min={0} max={100} value={cmyk[key]} onChange={(e) => setChannel(key, e.target.value)} aria-label={`${name} 값`} />
        </label>
      ))}

      <div className="color-table">
        {COLOR_TABLE.map((g) => (
          <div key={g.label} className="color-table-row">
            <span className="color-table-label">{g.label}</span>
            <div className="color-table-swatches">
              {g.colors.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`table-swatch${c === hex ? ' on' : ''}`}
                  style={{ background: c, color: isLight(c) ? '#2b2b2b' : '#fff' }}
                  onClick={() => onChange(c)}
                  title={`${c} (C${hexToCmyk(c).c} M${hexToCmyk(c).m} Y${hexToCmyk(c).y} K${hexToCmyk(c).k})`}
                  aria-label={`색상 ${c}`}
                >
                  {c === hex && <Check size={13} strokeWidth={3} />}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
