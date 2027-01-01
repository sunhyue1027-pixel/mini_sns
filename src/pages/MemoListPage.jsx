import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ChevronLeft, SquarePen } from 'lucide-react'
import { useToast } from '../context/ToastContext'
import { fetchMemoFolders, fetchMemos } from '../lib/api'
import { matches, memoName, memoText, shortDate } from '../lib/memo'

/** 파일을 열면 안의 메모가 종이 파일처럼 보임. folderId: 'all' | 'none' | 숫자 */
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

  const title = folderId === 'all' ? '모든 메모' : folderId === 'none' ? '기본 메모' : (folders.find((f) => String(f.id) === folderId)?.name ?? '')

  const list = useMemo(() => {
    const inFolder = memos.filter((m) => folderId === 'all' || (folderId === 'none' ? m.folder_id == null : String(m.folder_id) === folderId))
    return query.trim() ? inFolder.filter((m) => matches(m, query)) : inFolder
  }, [memos, folderId, query])

  const newMemo = () => navigate(`/memos/new${/^\d+$/.test(folderId) ? `?folder=${folderId}` : ''}`)

  return (
    <div className="page notes-page">
      <div className="notes-topbar">
        <button type="button" className="notes-link back" onClick={() => navigate('/memos')}>
          <ChevronLeft size={24} /> 메모
        </button>
      </div>
      <h1 className="notes-large-title">{title}</h1>

      <input className="notes-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="검색" />

      <MemoFiles memos={list} onNew={newMemo} />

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

/** 메모를 종이 파일 모양으로 나열 (아이폰 메모 앱의 갤러리 보기) */
export function MemoFiles({ memos, onNew }) {
  if (memos.length === 0)
    return (
      <div className="notes-empty">
        <p>메모 없음</p>
        {onNew && (
          <button type="button" className="notes-link" onClick={onNew}>
            새 메모 쓰기
          </button>
        )}
      </div>
    )
  return (
    <ul className="memo-files">
      {memos.map((m) => (
        <li key={m.id}>
          <Link to={`/memos/${m.id}`} className="memo-file">
            <span className="memo-paper">{memoText(m).slice(0, 220)}</span>
            <strong>{memoName(m)}</strong>
            <small>{shortDate(m.updated_at)}</small>
          </Link>
        </li>
      ))}
    </ul>
  )
}
