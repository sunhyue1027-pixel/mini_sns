import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { NotebookPen, Search, SquarePen } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import { useToast } from '../context/ToastContext'
import { fetchMemoFolders, fetchMemos } from '../lib/api'
import { matches, memoName, memoText, shortDate } from '../lib/memo'

/** 파일을 열면 안의 메모가 종이 카드처럼 보임. folderId: 'all' | 'none' | 숫자 */
export default function MemoListPage() {
  const { folderId } = useParams()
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

  const inFolder = useMemo(
    () => memos.filter((m) => folderId === 'all' || (folderId === 'none' ? m.folder_id == null : String(m.folder_id) === folderId)),
    [memos, folderId],
  )
  const list = query.trim() ? inFolder.filter((m) => matches(m, query)) : inFolder
  const newLink = `/memos/new${/^\d+$/.test(folderId) ? `?folder=${folderId}` : ''}`

  return (
    <div className="page memo-home">
      <PageHeader back subtitle={`메모 ${inFolder.length}개`} title={title} />

      <label className="memo-search">
        <Search size={17} aria-hidden />
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`${title || '파일'}에서 검색`} />
      </label>

      <MemoFiles memos={list} />

      <Link to={newLink} className="fab" aria-label="새 메모">
        <SquarePen size={24} />
      </Link>
    </div>
  )
}

/** 메모를 종이 카드로 나열 (아이폰 메모 앱의 갤러리 보기를 사이트 스타일로) */
export function MemoFiles({ memos }) {
  if (memos.length === 0)
    return (
      <div className="empty">
        <NotebookPen size={34} aria-hidden />
        <p>아직 메모가 없어요</p>
      </div>
    )
  return (
    <ul className="memo-files">
      {memos.map((m) => (
        <li key={m.id}>
          <Link to={`/memos/${m.id}`} className="memo-file">
            <span className="memo-paper">{memoText(m).slice(0, 220)}</span>
            <span className="memo-file-info">
              <strong>{memoName(m)}</strong>
              <small>{shortDate(m.updated_at)}</small>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
