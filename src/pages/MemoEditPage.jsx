import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ChevronLeft, Trash2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { createMemo, deleteMemo, fetchMemo, fetchMemoFolders, updateMemo } from '../lib/api'
import { formatStamp } from '../lib/date'

// 첫 줄은 제목, 나머지는 본문 (아이폰 메모장 방식)
const split = (text) => {
  const [first, ...rest] = text.split('\n')
  return { title: first.trim().slice(0, 80), content: rest.join('\n').trim() }
}
const join = (m) => (m.title ? `${m.title}\n${m.content}` : m.content)

/** 메모 작성 / 수정 - 입력하면 자동 저장 */
export default function MemoEditPage() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const { profile } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const [text, setText] = useState('')
  const [memo, setMemo] = useState(null)
  const [folderId, setFolderId] = useState(() => (params.get('folder') ? Number(params.get('folder')) : null))
  const [folders, setFolders] = useState([])
  const [status, setStatus] = useState('')
  const saved = useRef('') // 마지막으로 저장된 내용
  const memoRef = useRef(null)
  const textRef = useRef(null)

  useEffect(() => {
    fetchMemoFolders().then(setFolders).catch(() => {})
    if (id === 'new') {
      textRef.current?.focus()
      return
    }
    // 새 메모를 처음 저장해서 주소만 바뀐 경우에는 다시 불러오지 않음 (입력 중 내용 유지)
    if (memoRef.current && String(memoRef.current.id) === id) return
    fetchMemo(id)
      .then((m) => {
        if (!m) return navigate('/memos', { replace: true })
        setMemo(m)
        memoRef.current = m
        setFolderId(m.folder_id)
        setText(join(m))
        saved.current = join(m)
      })
      .catch((e) => toast(e.message, 'error'))
  }, [id, navigate, toast])

  const save = useCallback(
    async (value, folder) => {
      if (value === saved.current && (memoRef.current?.folder_id ?? null) === folder) return
      if (!value.trim()) return
      setStatus('저장 중...')
      try {
        const { title, content } = split(value)
        const m = memoRef.current
          ? await updateMemo(memoRef.current.id, { title, content, folder_id: folder })
          : await createMemo(profile.id, title, content, folder)
        if (!memoRef.current) navigate(`/memos/${m.id}`, { replace: true })
        memoRef.current = m
        setMemo(m)
        saved.current = value
        setStatus('저장됨')
      } catch (e) {
        setStatus('')
        toast(e.message, 'error')
      }
    },
    [navigate, profile.id, toast],
  )

  // 입력이 멈추고 0.7초 뒤 자동 저장
  useEffect(() => {
    const t = setTimeout(() => save(text, folderId), 700)
    return () => clearTimeout(t)
  }, [text, folderId, save])

  const back = async () => {
    await save(text, folderId)
    navigate(folderId ? `/memos/folder/${folderId}` : '/memos/folder/none')
  }

  const remove = async () => {
    if (!memoRef.current) return navigate(-1)
    if (!window.confirm('이 메모를 삭제할까요?')) return
    try {
      await deleteMemo(memoRef.current.id)
      toast('메모를 삭제했어요')
      navigate(folderId ? `/memos/folder/${folderId}` : '/memos/folder/none', { replace: true })
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  const folderName = folderId ? (folders.find((f) => f.id === folderId)?.name ?? '폴더') : '메모'

  return (
    <div className="page notes-page note-edit">
      <div className="notes-topbar">
        <button type="button" className="notes-link back" onClick={back}>
          <ChevronLeft size={24} /> {folderName}
        </button>
        <div className="notes-topbar-actions">
          <button type="button" className="notes-tool" onClick={remove} aria-label="메모 삭제">
            <Trash2 size={21} />
          </button>
          <button type="button" className="notes-link strong" onClick={() => textRef.current?.blur()}>
            완료
          </button>
        </div>
      </div>

      <p className="note-meta">
        {memo ? formatStamp(memo.updated_at) : '새로운 메모'}
        {status && ` · ${status}`}
      </p>

      <textarea
        ref={textRef}
        className="note-textarea"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={() => save(text, folderId)}
        placeholder="첫 줄은 제목이 돼요"
        maxLength={5000}
      />

      <label className="note-folder">
        <span>폴더</span>
        <select value={folderId ?? ''} onChange={(e) => setFolderId(e.target.value ? Number(e.target.value) : null)}>
          <option value="">메모</option>
          {folders.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}
