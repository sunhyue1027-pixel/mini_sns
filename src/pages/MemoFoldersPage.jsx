import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ChevronRight, Folder, FolderPlus, Inbox, SquarePen, Trash2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { createMemoFolder, deleteMemoFolder, fetchMemoFolders, fetchMemos } from '../lib/api'

/** 메모 - 폴더 목록 (아이폰 메모장 첫 화면) */
export default function MemoFoldersPage() {
  const { profile } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [folders, setFolders] = useState([])
  const [memos, setMemos] = useState([])
  const [editMode, setEditMode] = useState(false)
  const [query, setQuery] = useState('')

  useEffect(() => {
    Promise.all([fetchMemoFolders(), fetchMemos()])
      .then(([f, m]) => {
        setFolders(f)
        setMemos(m)
      })
      .catch((e) => toast(e.message, 'error'))
  }, [toast])

  const countOf = (id) => memos.filter((m) => (m.folder_id ?? null) === id).length

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    return memos.filter((m) => `${m.title ?? ''}\n${m.content}`.toLowerCase().includes(q))
  }, [memos, query])

  const addFolder = async () => {
    const name = window.prompt('새 폴더 이름')?.trim()
    if (!name) return
    try {
      const f = await createMemoFolder(profile.id, name.slice(0, 30))
      setFolders((list) => [...list, f])
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  const removeFolder = async (f) => {
    if (!window.confirm(`'${f.name}' 폴더를 지울까요?\n안에 있던 메모는 기본 '메모' 폴더로 옮겨져요.`)) return
    try {
      await deleteMemoFolder(f.id)
      setFolders((list) => list.filter((x) => x.id !== f.id))
      setMemos((list) => list.map((m) => (m.folder_id === f.id ? { ...m, folder_id: null } : m)))
      toast('폴더를 지웠어요')
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  return (
    <div className="page notes-page">
      <div className="notes-topbar">
        <span />
        <button type="button" className="notes-link" onClick={() => setEditMode((v) => !v)}>
          {editMode ? '완료' : '편집'}
        </button>
      </div>
      <h1 className="notes-large-title">폴더</h1>

      <input className="notes-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="검색" />

      {query.trim() ? (
        <>
          <p className="notes-group-title">검색 결과 {results.length}개</p>
          <MemoRows memos={results} />
        </>
      ) : (
        <>
          <p className="notes-group-title">나의 메모</p>
          <ul className="notes-group">
            <li>
              <Link to="/memos/folder/all" className="notes-row">
                <Inbox size={22} className="notes-icon" />
                <span className="notes-row-label">모든 메모</span>
                <span className="notes-count">{memos.length}</span>
                <ChevronRight size={18} className="notes-chev" />
              </Link>
            </li>
            <li>
              <Link to="/memos/folder/none" className="notes-row">
                <Folder size={22} className="notes-icon" />
                <span className="notes-row-label">메모</span>
                <span className="notes-count">{countOf(null)}</span>
                <ChevronRight size={18} className="notes-chev" />
              </Link>
            </li>
            {folders.map((f) => (
              <li key={f.id}>
                <div className="notes-row-wrap">
                  {editMode && (
                    <button type="button" className="notes-delete" onClick={() => removeFolder(f)} aria-label={`${f.name} 폴더 삭제`}>
                      <Trash2 size={16} />
                    </button>
                  )}
                  <Link to={`/memos/folder/${f.id}`} className="notes-row">
                    <Folder size={22} className="notes-icon" />
                    <span className="notes-row-label">{f.name}</span>
                    <span className="notes-count">{countOf(f.id)}</span>
                    <ChevronRight size={18} className="notes-chev" />
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="notes-toolbar">
        <button type="button" className="notes-tool" onClick={addFolder} aria-label="새 폴더">
          <FolderPlus size={24} />
        </button>
        <span className="notes-toolbar-text">폴더 {folders.length + 1}개</span>
        <button type="button" className="notes-tool" onClick={() => navigate('/memos/new')} aria-label="새 메모">
          <SquarePen size={24} />
        </button>
      </div>
    </div>
  )
}

/** 메모 한 줄 목록 (제목 / 날짜 + 첫 줄 미리보기) */
export function MemoRows({ memos }) {
  if (memos.length === 0) return <p className="notes-empty">메모 없음</p>
  return (
    <ul className="notes-group">
      {memos.map((m) => {
        const [first, ...rest] = `${m.title ? `${m.title}\n` : ''}${m.content}`.split('\n')
        const preview = rest.join(' ').trim() || '추가 텍스트 없음'
        return (
          <li key={m.id}>
            <Link to={`/memos/${m.id}`} className="note-item">
              <strong>{first || '새로운 메모'}</strong>
              <span>
                <time>{shortDate(m.updated_at)}</time> {preview}
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

/** 오늘이면 시간, 올해면 월.일, 아니면 연.월.일 */
export function shortDate(ts) {
  const d = new Date(ts)
  const now = new Date()
  if (d.toDateString() === now.toDateString()) return `${d.getHours() < 12 ? '오전' : '오후'} ${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`
  if (d.getFullYear() === now.getFullYear()) return `${d.getMonth() + 1}. ${d.getDate()}.`
  return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`
}
