import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ChevronLeft, Trash2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { createMemo, deleteMemo, fetchMemo, fetchMemoFolders, updateMemo } from '../lib/api'
import { formatStamp } from '../lib/date'
import { memoText } from '../lib/memo'

/** 메모 한 페이지 - 제목/내용 구분 없이 자유롭게 쓰고, 입력하면 자동 저장 */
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
  const saved = useRef('') // 마지막으로 저장된 글
  const memoRef = useRef(null)
  const textRef = useRef(null)

  useEffect(() => {
    fetchMemoFolders()
      .then(setFolders)
      .catch(() => {})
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
        setText(memoText(m))
        saved.current = memoText(m)
      })
      .catch((e) => toast(e.message, 'error'))
  }, [id, navigate, toast])

  const save = useCallback(
    async (value, folder) => {
      if (value === saved.current && (memoRef.current?.folder_id ?? null) === folder) return
      if (!value.trim()) return
      setStatus('저장 중...')
      try {
        // 한 페이지 그대로 content 에 저장 (title 은 비움)
        const m = memoRef.current ? await updateMemo(memoRef.current.id, { title: '', content: value, folder_id: folder }) : await createMemo(profile.id, '', value, folder)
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

  const backTo = folderId ? `/memos/folder/${folderId}` : '/memos/folder/none'

  const back = async () => {
    await save(text, folderId)
    navigate(backTo)
  }

  const remove = async () => {
    if (!memoRef.current) return navigate(backTo)
    if (!window.confirm('이 메모를 삭제할까요?')) return
    try {
      await deleteMemo(memoRef.current.id)
      toast('메모를 삭제했어요')
      navigate(backTo, { replace: true })
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  const folderName = folderId ? (folders.find((f) => f.id === folderId)?.name ?? '파일') : '기본 메모'

  return (
    <div className="page note-edit">
      <header className="page-header">
        <button type="button" className="icon-btn" onClick={back} aria-label={`${folderName}(으)로 돌아가기`}>
          <ChevronLeft size={24} />
        </button>
        <div className="page-header-text">
          <p className="page-subtitle">{folderName}</p>
          <h1 className="page-title">{memo ? '메모' : '새 메모'}</h1>
        </div>
        <div className="page-header-actions">
          <button type="button" className="icon-btn danger" onClick={remove} aria-label="메모 삭제">
            <Trash2 size={19} />
          </button>
          <button type="button" className="chip-btn primary" onClick={() => textRef.current?.blur()}>
            완료
          </button>
        </div>
      </header>

      <div className="note-sheet">
        <p className="note-meta">
          {memo ? formatStamp(memo.updated_at) : '새로운 메모'}
          {status && <span className={`note-status${status === '저장됨' ? ' ok' : ''}`}>{status}</span>}
        </p>

        <textarea
          ref={textRef}
          className="note-textarea"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onBlur={() => save(text, folderId)}
          placeholder="메모를 입력하세요"
          maxLength={5000}
        />
      </div>

      <label className="note-folder">
        <span>파일</span>
        <select value={folderId ?? ''} onChange={(e) => setFolderId(e.target.value ? Number(e.target.value) : null)}>
          <option value="">기본 메모</option>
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
