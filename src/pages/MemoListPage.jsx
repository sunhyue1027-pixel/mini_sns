import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ChevronLeft, SquarePen } from 'lucide-react'
import { useToast } from '../context/ToastContext'
import { fetchMemoFolders, fetchMemos } from '../lib/api'
import { MemoRows } from './MemoFoldersPage'

/** 선택한 폴더의 메모 목록. folderId: 'all' | 'none' | 숫자 */
export default function MemoListPage() {
  const { folderId } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const [memos, setMemos] = useState([])
  const [folders, setFolders] = useState([])
  const [query, setQuery] = useState('')

  useEffect(() => {
    Promise.all([fetchMemos(), fetchMemoFolders()])
      .then(([m, f]) => {
        setMemos(m)
        setFolders(f)
      })
      .catch((e) => toast(e.message, 'error'))
  }, [toast])

  const title = folderId === 'all' ? '모든 메모' : folderId === 'none' ? '메모' : (folders.find((f) => String(f.id) === folderId)?.name ?? '')

  const list = useMemo(() => {
    const inFolder = memos.filter((m) => folderId === 'all' || (folderId === 'none' ? m.folder_id == null : String(m.folder_id) === folderId))
    const q = query.trim().toLowerCase()
    return q ? inFolder.filter((m) => `${m.title ?? ''}\n${m.content}`.toLowerCase().includes(q)) : inFolder
  }, [memos, folderId, query])

  const newMemo = () => navigate(`/memos/new${/^\d+$/.test(folderId) ? `?folder=${folderId}` : ''}`)

  return (
    <div className="page notes-page">
      <div className="notes-topbar">
        <button type="button" className="notes-link back" onClick={() => navigate('/memos')}>
          <ChevronLeft size={24} /> 폴더
        </button>
      </div>
      <h1 className="notes-large-title">{title}</h1>

      <input className="notes-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="검색" />

      <MemoRows memos={list} />

      <div className="notes-toolbar">
        <span />
        <span className="notes-toolbar-text">{list.length}개의 메모</span>
        <button type="button" className="notes-tool" onClick={newMemo} aria-label="새 메모">
          <SquarePen size={24} />
        </button>
      </div>
    </div>
  )
}
