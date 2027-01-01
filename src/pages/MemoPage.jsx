import { useCallback, useEffect, useState } from 'react'
import { NotebookPen, Pencil, Trash2 } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import RecordTabs from '../components/RecordTabs'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { createMemo, deleteMemo, fetchMemos, updateMemo } from '../lib/api'
import { formatStamp } from '../lib/date'

const TINTS = ['tint-cream', 'tint-pink', 'tint-cyan']

/** 메모장 - 작성 / 수정 / 삭제 / 목록 관리 */
export default function MemoPage() {
  const { profile } = useAuth()
  const toast = useToast()
  const [memos, setMemos] = useState([])
  const [draft, setDraft] = useState({ title: '', content: '' })
  const [editing, setEditing] = useState(null) // { id, title, content }

  const load = useCallback(async () => {
    try {
      setMemos(await fetchMemos())
    } catch (e) {
      toast(e.message, 'error')
    }
  }, [toast])

  useEffect(() => {
    load()
  }, [load])

  const add = async (e) => {
    e.preventDefault()
    if (!draft.content.trim()) return
    try {
      const memo = await createMemo(profile.id, draft.title.trim(), draft.content.trim())
      setMemos((list) => [memo, ...list])
      setDraft({ title: '', content: '' })
      toast('메모를 저장했어요')
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  const saveEdit = async () => {
    if (!editing.content.trim()) return toast('내용을 입력해 주세요', 'error')
    try {
      const memo = await updateMemo(editing.id, editing.title.trim(), editing.content.trim())
      setMemos((list) => [memo, ...list.filter((m) => m.id !== memo.id)])
      setEditing(null)
      toast('메모를 수정했어요')
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  const remove = async (memo) => {
    if (!window.confirm('이 메모를 삭제할까요?')) return
    try {
      await deleteMemo(memo.id)
      setMemos((list) => list.filter((m) => m.id !== memo.id))
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  return (
    <div className="page">
      <PageHeader subtitle={`메모 ${memos.length}개`} title="메모장" />
      <RecordTabs />

      <form className="memo-compose" onSubmit={add}>
        <input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="제목 (선택)" maxLength={40} />
        <textarea value={draft.content} onChange={(e) => setDraft({ ...draft, content: e.target.value })} placeholder="떠오르는 생각을 간단히 적어보세요" rows={3} maxLength={1000} />
        <div className="memo-compose-foot">
          <span className="muted small-text">{draft.content.length} / 1000</span>
          <button type="submit" className="btn btn-primary small" disabled={!draft.content.trim()}>
            저장
          </button>
        </div>
      </form>

      {memos.length === 0 ? (
        <div className="empty">
          <NotebookPen size={36} aria-hidden />
          <p>아직 메모가 없어요</p>
        </div>
      ) : (
        <div className="memo-grid">
          {memos.map((m, i) =>
            editing?.id === m.id ? (
              <div key={m.id} className={`memo-card editing ${TINTS[i % 3]}`}>
                <input value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} placeholder="제목" />
                <textarea value={editing.content} onChange={(e) => setEditing({ ...editing, content: e.target.value })} rows={4} autoFocus />
                <div className="memo-actions">
                  <button type="button" className="chip-btn" onClick={() => setEditing(null)}>취소</button>
                  <button type="button" className="chip-btn primary" onClick={saveEdit}>저장</button>
                </div>
              </div>
            ) : (
              <article key={m.id} className={`memo-card ${TINTS[i % 3]}`}>
                {m.title && <h3>{m.title}</h3>}
                <p>{m.content}</p>
                <footer>
                  <time>
                    {formatStamp(m.created_at)}
                    {m.updated_at !== m.created_at && ' · 수정됨'}
                  </time>
                  <div className="memo-actions">
                    <button type="button" className="icon-btn small" onClick={() => setEditing({ id: m.id, title: m.title ?? '', content: m.content })} aria-label="메모 수정">
                      <Pencil size={16} />
                    </button>
                    <button type="button" className="icon-btn small danger" onClick={() => remove(m)} aria-label="메모 삭제">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </footer>
              </article>
            ),
          )}
        </div>
      )}
    </div>
  )
}
