import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Folder, FolderPlus, Inbox, NotebookPen, Search, SquarePen, X } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import RecordTabs from '../components/RecordTabs'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { createMemoFolder, deleteMemoFolder, fetchMemoFolders, fetchMemos } from '../lib/api'
import { matches } from '../lib/memo'
import { MemoFiles } from './MemoListPage'

/** 메모 첫 화면 - 파일 목록 (아이폰 메모 앱 구조를 사이트 스타일로) */
export default function MemoFoldersPage() {
  const { profile } = useAuth()
  const toast = useToast()
  const [folders, setFolders] = useState([])
  const [memos, setMemos] = useState([])
  const [editMode, setEditMode] = useState(false)
  const [query, setQuery] = useState('')
  const [newName, setNewName] = useState(null) // null: 닫힘, 문자열: 새 파일 이름 입력 중

  useEffect(() => {
    Promise.all([fetchMemoFolders(), fetchMemos()])
      .then(([f, m]) => {
        setFolders(f)
        setMemos(m)
      })
      .catch((e) => toast(e.message, 'error'))
  }, [toast])

  const countOf = (id) => memos.filter((m) => (m.folder_id ?? null) === id).length
  const results = useMemo(() => (query.trim() ? memos.filter((m) => matches(m, query)) : []), [memos, query])

  const createFile = async (e) => {
    e.preventDefault()
    const name = newName.trim()
    if (!name) return toast('파일 이름을 입력해 주세요', 'error')
    try {
      const f = await createMemoFolder(profile.id, name.slice(0, 30))
      setFolders((list) => [...list, f])
      setNewName(null)
      toast(`'${f.name}' 파일을 만들었어요`)
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  const removeFile = async (f) => {
    if (!window.confirm(`'${f.name}' 파일을 지울까요?\n안에 있던 메모는 '기본 메모'로 옮겨져요.`)) return
    try {
      await deleteMemoFolder(f.id)
      setFolders((list) => list.filter((x) => x.id !== f.id))
      setMemos((list) => list.map((m) => (m.folder_id === f.id ? { ...m, folder_id: null } : m)))
      toast('파일을 지웠어요')
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  const tiles = [
    { key: 'all', to: '/memos/folder/all', name: '모든 메모', count: memos.length, Icon: Inbox, fixed: true },
    { key: 'none', to: '/memos/folder/none', name: '기본 메모', count: countOf(null), Icon: NotebookPen, fixed: true },
    ...folders.map((f) => ({ key: f.id, to: `/memos/folder/${f.id}`, name: f.name, count: countOf(f.id), Icon: Folder, folder: f })),
  ]

  return (
    <div className="page memo-home">
      <PageHeader
        subtitle={`메모 ${memos.length}개`}
        title="메모"
        actions={
          folders.length > 0 && (
            <button type="button" className={`chip-btn${editMode ? ' primary' : ''}`} onClick={() => setEditMode((v) => !v)}>
              {editMode ? '완료' : '편집'}
            </button>
          )
        }
      />
      <RecordTabs />

      <label className="memo-search">
        <Search size={17} aria-hidden />
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="메모 검색" />
      </label>

      {query.trim() ? (
        <>
          <div className="section-head">
            <h3>검색 결과 {results.length}개</h3>
          </div>
          <MemoFiles memos={results} />
        </>
      ) : (
        <>
          <div className="section-head">
            <h3>파일</h3>
            {newName === null && (
              <button type="button" className="chip-btn" onClick={() => setNewName('')}>
                <FolderPlus size={15} /> 새 파일
              </button>
            )}
          </div>

          {newName !== null && (
            <form className="new-file" onSubmit={createFile}>
              <span className="file-icon">
                <Folder size={20} />
              </span>
              <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="파일 이름" maxLength={30} autoFocus />
              <button type="button" className="chip-btn" onClick={() => setNewName(null)}>
                취소
              </button>
              <button type="submit" className="chip-btn primary">
                만들기
              </button>
            </form>
          )}

          <ul className="file-grid">
            {tiles.map(({ key, to, name, count, Icon, fixed, folder }) => (
              <li key={key} className="file-tile-wrap">
                <Link to={to} className={`file-tile${fixed ? ' fixed' : ''}`}>
                  <span className="file-icon">
                    <Icon size={20} />
                  </span>
                  <strong>{name}</strong>
                  <small>메모 {count}개</small>
                </Link>
                {editMode && folder && (
                  <button type="button" className="file-delete" onClick={() => removeFile(folder)} aria-label={`${name} 파일 삭제`}>
                    <X size={14} strokeWidth={3} />
                  </button>
                )}
              </li>
            ))}
          </ul>
          {folders.length === 0 && newName === null && <p className="muted small-text center">'새 파일'을 눌러 메모를 모아 둘 파일을 만들어 보세요.</p>}
        </>
      )}

      <Link to="/memos/new" className="fab" aria-label="새 메모">
        <SquarePen size={24} />
      </Link>
    </div>
  )
}
