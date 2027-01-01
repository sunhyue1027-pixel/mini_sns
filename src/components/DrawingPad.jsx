import { useCallback, useEffect, useRef, useState } from 'react'
import { Eraser, Pencil, RotateCcw, Trash2 } from 'lucide-react'

const COLORS = ['#2b2b2b', '#3a9ee0', '#ff8fa3', '#81c784', '#ffb74d', '#9575cd']
const SIZES = [
  { value: 2, label: '가늘게' },
  { value: 4, label: '보통' },
  { value: 8, label: '굵게' },
]
const RATIO = 3 / 4 // 세로 / 가로

/**
 * 연필로 그림 그리기 (마우스 · 손가락 · 펜)
 * padRef.current = { isDirty(), isEmpty(), toBlob() } 로 상위에서 저장할 때 사용
 * initialUrl: 예전에 저장한 그림이 있으면 바탕으로 불러옴
 */
export default function DrawingPad({ padRef, initialUrl }) {
  const canvasRef = useRef(null)
  const wrapRef = useRef(null)
  const strokes = useRef([]) // { color, size, erase, points: [[x,y], ...] } (0~1 비율 좌표)
  const current = useRef(null)
  const base = useRef(null) // 불러온 예전 그림
  const [tool, setTool] = useState('pencil')
  const [color, setColor] = useState(COLORS[0])
  const [size, setSize] = useState(4)
  const [count, setCount] = useState(0) // 획 수 (되돌리기 버튼 상태용)
  const dirty = useRef(false)

  // 캔버스 전체 다시 그리기
  const redraw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const { width: w, height: h } = canvas
    ctx.clearRect(0, 0, w, h)
    if (base.current) ctx.drawImage(base.current, 0, 0, w, h)
    const scale = w / 600 // 굵기는 가로 600px 기준
    for (const s of [...strokes.current, current.current].filter(Boolean)) {
      ctx.save()
      ctx.globalCompositeOperation = s.erase ? 'destination-out' : 'source-over'
      ctx.strokeStyle = s.color
      ctx.fillStyle = s.color
      ctx.lineWidth = s.size * scale * (s.erase ? 3 : 1)
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      const pts = s.points.map(([x, y]) => [x * w, y * h])
      if (pts.length === 1) {
        ctx.beginPath()
        ctx.arc(pts[0][0], pts[0][1], ctx.lineWidth / 2, 0, Math.PI * 2)
        ctx.fill()
      } else {
        ctx.beginPath()
        ctx.moveTo(pts[0][0], pts[0][1])
        // 점 사이를 부드럽게 이어서 연필 느낌
        for (let i = 1; i < pts.length - 1; i++) {
          const mx = (pts[i][0] + pts[i + 1][0]) / 2
          const my = (pts[i][1] + pts[i + 1][1]) / 2
          ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my)
        }
        const last = pts[pts.length - 1]
        ctx.lineTo(last[0], last[1])
        ctx.stroke()
      }
      ctx.restore()
    }
  }, [])

  // 화면 크기에 맞춰 캔버스 해상도 조절
  useEffect(() => {
    const resize = () => {
      const canvas = canvasRef.current
      const wrap = wrapRef.current
      if (!canvas || !wrap) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = wrap.clientWidth
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(w * RATIO * dpr)
      canvas.style.height = `${w * RATIO}px`
      redraw()
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(wrapRef.current)
    return () => ro.disconnect()
  }, [redraw])

  // 예전 그림 불러오기
  useEffect(() => {
    if (!initialUrl) return
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      base.current = img
      redraw()
    }
    img.src = initialUrl
  }, [initialUrl, redraw])

  const point = (e) => {
    const rect = canvasRef.current.getBoundingClientRect()
    return [(e.clientX - rect.left) / rect.width, (e.clientY - rect.top) / rect.height]
  }

  const down = (e) => {
    e.preventDefault()
    canvasRef.current.setPointerCapture(e.pointerId)
    current.current = { color, size, erase: tool === 'eraser', points: [point(e)] }
    redraw()
  }
  const move = (e) => {
    if (!current.current) return
    current.current.points.push(point(e))
    redraw()
  }
  const up = () => {
    if (!current.current) return
    strokes.current.push(current.current)
    current.current = null
    dirty.current = true
    setCount(strokes.current.length)
    redraw()
  }

  const undo = () => {
    strokes.current.pop()
    dirty.current = true
    setCount(strokes.current.length)
    redraw()
  }
  const clear = () => {
    if (!window.confirm('그림을 모두 지울까요?')) return
    strokes.current = []
    base.current = null
    dirty.current = true
    setCount(0)
    redraw()
  }

  // 상위(일기 저장)에서 쓰는 함수들
  useEffect(() => {
    if (!padRef) return
    padRef.current = {
      isDirty: () => dirty.current,
      isEmpty: () => !base.current && strokes.current.every((s) => s.erase),
      toBlob: () => new Promise((resolve) => canvasRef.current.toBlob(resolve, 'image/png')),
    }
  }, [padRef])

  return (
    <div className="drawing-pad">
      <div className="drawing-tools">
        <div className="segmented small">
          <button type="button" className={tool === 'pencil' ? 'on' : ''} onClick={() => setTool('pencil')}>
            <Pencil size={14} /> 연필
          </button>
          <button type="button" className={tool === 'eraser' ? 'on' : ''} onClick={() => setTool('eraser')}>
            <Eraser size={14} /> 지우개
          </button>
        </div>
        <div className="drawing-actions">
          <button type="button" className="icon-btn small" onClick={undo} disabled={count === 0} aria-label="되돌리기">
            <RotateCcw size={17} />
          </button>
          <button type="button" className="icon-btn small danger" onClick={clear} aria-label="전체 지우기">
            <Trash2 size={17} />
          </button>
        </div>
      </div>

      <div className="drawing-tools">
        <div className="drawing-colors">
          {COLORS.map((c) => (
            <button
              key={c}
              type="button"
              className={`drawing-color${color === c && tool === 'pencil' ? ' on' : ''}`}
              style={{ background: c }}
              onClick={() => {
                setColor(c)
                setTool('pencil')
              }}
              aria-label={`색 ${c}`}
            />
          ))}
        </div>
        <div className="drawing-sizes">
          {SIZES.map((s) => (
            <button key={s.value} type="button" className={size === s.value ? 'on' : ''} onClick={() => setSize(s.value)} aria-label={s.label} title={s.label}>
              <i style={{ width: s.value + 2, height: s.value + 2 }} />
            </button>
          ))}
        </div>
      </div>

      <div className="drawing-canvas-wrap" ref={wrapRef}>
        <canvas
          ref={canvasRef}
          className={`drawing-canvas${tool === 'eraser' ? ' erasing' : ''}`}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onPointerLeave={up}
        />
      </div>
    </div>
  )
}
