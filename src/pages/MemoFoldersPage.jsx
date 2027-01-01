import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ChevronRight, Folder, FolderPlus, Inbox, SquarePen, Trash2 } from 'lucide-react'
import RecordTabs from '../components/RecordTabs'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { createMemoFolder, deleteMemoFolder, fetchMemoFolders, fetchMemos } from '../lib/api'
import { matches } from '../lib/memo'
import { MemoFiles } from './MemoListPage'

/** 메모 첫 화면 - 파일 목록 (아이폰 메모 앱의 폴더 화면) */
export default function MemoFoldersPage() {
  const { profile } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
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

  return (
    <div className="page notes-page">
      <RecordTabs />
      <div className="notes-topbar">
        <h1 className="notes-large-title">메모</h1>
        {folders.length > 0 && (
          <button type="button" className="notes-link" onClick={() => setEditMode((v) => !v)}>
            {editMode ? '완료' : '편집'}
          </button>
        )}
      </div>

      <input className="notes-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="검색" />

      {query.trim() ? (
        <>
          <p className="notes-group-title">검색 결과 {results.length}개</p>
          <MemoFiles memos={results} />
        </>
      ) : (
        <>
          <div className="notes-group-head">
            <p className="notes-group-title">파일</p>
            {newName === null && (
              <button type="button" className="notes-link small" onClick={() => setNewName('')}>
                <FolderPlus size={18} /> 새 파일
              </button>
            )}
          </div>

          {newName !== null && (
            <form className="new-file" onSubmit={createFile}>
              <Folder size={22} className="notes-icon" />
              <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="파일 이름" maxLength={30} autoFocus />
              <button type="button" className="notes-link" onClick={() => setNewName(null)}>
                취소
              </button>
              <button type="submit" className="notes-link strong">
                만들기
              </button>
            </form>
          )}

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
                <span className="notes-row-label">기본 메모</span>
                <span className="notes-count">{countOf(null)}</span>
                <ChevronRight size={18} className="notes-chev" />
              </Link>
            </li>
            {folders.map((f) => (
              <li key={f.id}>
                <div className="notes-row-wrap">
                  {editMode && (
                    <button type="button" className="notes-delete" onClick={() => removeFile(f)} aria-label={`${f.name} 파일 삭제`}>
                      <Trash2 size={15} />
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
          {folders.length === 0 && newName === null && <p className="notes-hint">'새 파일'을 눌러 메모를 모아 둘 파일을 만들어 보세요.</p>}
        </>
      )}

      <div className="notes-toolbar">
        <span />
        <span className="notes-toolbar-text">메모 {memos.length}개</span>
        <button type="button" className="notes-tool" onClick={() => navigate('/memos/new')} aria-label="새 메모">
          <SquarePen size={24} />
        </button>
      </div>
    </div>
  )
}
