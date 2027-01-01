import { useEffect, useState } from 'react'
import { Bell, BellRing, CalendarRange, Camera, ChevronRight, KeyRound, LogOut, Moon, Palette, Plus, Tags, Trash2, UserPen } from 'lucide-react'
import Avatar from '../components/Avatar'
import PageHeader from '../components/PageHeader'
import { PRESET_COLORS } from './PostFormPage'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { Link } from 'react-router-dom'
import { createCategory, deleteCategory, fetchCategories, fetchFeeds, fetchStats, updateProfile, uploadAvatar } from '../lib/api'
import { supabase } from '../lib/supabase'
import { REMIND_OPTIONS } from '../lib/date'

/** 마이페이지 - 회원정보 / 프로필 / 알림 / 앱 환경 설정 / 로그아웃 */
export default function MyPage() {
  const { profile, setProfile, signOut, user } = useAuth()
  const toast = useToast()
  const [stats, setStats] = useState({ posts: 0, done: 0, memos: 0, shared: 0 })
  const [open, setOpen] = useState(null) // 'profile' | 'password' | 'categories'
  const [edit, setEdit] = useState(null)
  const [password, setPassword] = useState('')
  const [categories, setCategories] = useState([])
  const [newCat, setNewCat] = useState({ name: '', color: PRESET_COLORS[4] })
  const [permission, setPermission] = useState(() => ('Notification' in window ? Notification.permission : 'unsupported'))

  const [uploading, setUploading] = useState(false)
  const [myFeeds, setMyFeeds] = useState([])

  useEffect(() => {
    fetchStats(profile.id).then(setStats).catch(() => {})
    fetchCategories(profile.id).then(setCategories).catch(() => {})
    fetchFeeds({ userId: profile.id, limit: 9 }).then(setMyFeeds).catch(() => {})
  }, [profile.id])

  // 프로필 사진 업로드 (Supabase Storage → avatar_url 저장)
  const onAvatarFile = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setUploading(true)
    try {
      const url = await uploadAvatar(user.id, file)
      await patch({ avatar_url: url }, '프로필 사진을 바꿨어요')
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setUploading(false)
    }
  }

  const patch = async (values, message) => {
    try {
      const next = await updateProfile(profile.id, values)
      setProfile(next)
      if (message) toast(message)
      return true
    } catch (e) {
      toast(e.message, 'error')
      return false
    }
  }

  const toggleSection = (key) => {
    setOpen((cur) => (cur === key ? null : key))
    if (key === 'profile') setEdit({ display_name: profile.display_name, bio: profile.bio ?? '', avatar_color: profile.avatar_color })
  }

  const saveProfile = async (e) => {
    e.preventDefault()
    if (!edit.display_name.trim()) return toast('이름을 입력해 주세요', 'error')
    if (await patch({ ...edit, display_name: edit.display_name.trim() }, '프로필을 저장했어요')) setOpen(null)
  }

  const changePassword = async (e) => {
    e.preventDefault()
    if (password.length < 6) return toast('비밀번호는 6자 이상이어야 해요', 'error')
    const { error } = await supabase.auth.updateUser({ password })
    if (error) return toast(error.message, 'error')
    setPassword('')
    setOpen(null)
    toast('비밀번호를 변경했어요')
  }

  const requestPermission = async () => {
    if (!('Notification' in window)) return toast('이 브라우저는 알림을 지원하지 않아요', 'error')
    const result = await Notification.requestPermission()
    setPermission(result)
    toast(result === 'granted' ? '브라우저 알림이 켜졌어요 🔔' : '알림 권한이 거부되었어요', result === 'granted' ? 'info' : 'error')
  }

  const addCat = async () => {
    if (!newCat.name.trim()) return
    try {
      const c = await createCategory(profile.id, newCat.name.trim(), newCat.color)
      setCategories((l) => [...l, c])
      setNewCat({ name: '', color: PRESET_COLORS[4] })
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  const removeCat = async (c) => {
    if (!window.confirm(`'${c.name}' 카테고리를 삭제할까요?\n해당 일정은 '카테고리 없음'으로 바뀌어요.`)) return
    try {
      await deleteCategory(c.id)
      setCategories((l) => l.filter((x) => x.id !== c.id))
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  const isGuest = !!user?.is_anonymous
  const provider = isGuest ? 'guest' : (user?.app_metadata?.provider ?? 'email')
  const joined = new Date(profile.created_at)

  return (
    <div className="page my-page">
      <PageHeader title="마이페이지" />

      <section className="profile-card">
        <label className={`avatar-upload${uploading ? ' busy' : ''}`} title="프로필 사진 변경">
          <Avatar user={profile} size={76} className="avatar-lg" />
          <span className="avatar-cam"><Camera size={15} /></span>
          <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={onAvatarFile} disabled={uploading} aria-label="프로필 사진 업로드" />
        </label>
        <div className="profile-info">
          <h2>{profile.display_name}</h2>
          {profile.bio && <p className="bio">{profile.bio}</p>}
          {profile.avatar_url && (
            <button type="button" className="link-btn" onClick={() => patch({ avatar_url: null }, '기본 프로필로 바꿨어요')}>
              사진 삭제
            </button>
          )}
          <p className="muted small-text">
            {isGuest
              ? `비회원 이용 중 · ${joined.getFullYear()}.${joined.getMonth() + 1}.${joined.getDate()} 시작`
              : `${user?.email} · ${provider === 'email' ? '이메일' : provider} 계정 · ${joined.getFullYear()}.${joined.getMonth() + 1}.${joined.getDate()} 가입`}
          </p>
        </div>
      </section>

      <section className="stats">
        <div>
          <strong>{stats.posts}</strong>
          <span>전체 일정</span>
        </div>
        <div>
          <strong>{stats.done}</strong>
          <span>완료</span>
        </div>
        <div>
          <strong>{stats.posts ? Math.round((stats.done / stats.posts) * 100) : 0}%</strong>
          <span>달성률</span>
        </div>
        <div>
          <strong>{stats.shared}</strong>
          <span>게시물</span>
        </div>
      </section>

      <div className="settings-title row">
        <span>내 게시물</span>
        <Link to="/feed/new" className="link-btn">+ 새 게시물</Link>
      </div>
      {myFeeds.length === 0 ? (
        <p className="muted small-text center">아직 올린 게시물이 없어요</p>
      ) : (
        <div className="my-grid">
          {myFeeds.map((f) => (
            <Link key={f.id} to={`/feed/${f.id}`} aria-label="내 게시물 보기">
              <img src={f.image_url} alt="" loading="lazy" />
            </Link>
          ))}
        </div>
      )}

      <h3 className="settings-title">계정</h3>
      <ul className="settings">
        <li>
          <button type="button" className="setting-row" onClick={() => toggleSection('profile')} aria-expanded={open === 'profile'}>
            <span className="setting-icon cyan"><UserPen size={18} /></span>
            <span className="setting-label">회원정보 · 프로필 수정</span>
            <ChevronRight size={18} className={`chev${open === 'profile' ? ' open' : ''}`} />
          </button>
          {open === 'profile' && edit && (
            <form className="setting-panel form" onSubmit={saveProfile}>
              <label className="field">
                <span className="field-label">이름</span>
                <input value={edit.display_name} onChange={(e) => setEdit({ ...edit, display_name: e.target.value })} maxLength={20} />
              </label>
              <label className="field">
                <span className="field-label">한 줄 소개</span>
                <input value={edit.bio} onChange={(e) => setEdit({ ...edit, bio: e.target.value })} maxLength={60} placeholder="예: 오늘도 계획대로!" />
              </label>
              <div className="field">
                <span className="field-label">프로필 색상</span>
                <div className="swatches">
                  {PRESET_COLORS.map((c) => (
                    <button key={c} type="button" className={`swatch${edit.avatar_color === c ? ' on' : ''}`} style={{ background: c }} onClick={() => setEdit({ ...edit, avatar_color: c })} aria-label={`색상 ${c}`} />
                  ))}
                </div>
              </div>
              <button type="submit" className="btn btn-primary btn-block">저장</button>
            </form>
          )}
        </li>
        {provider === 'email' && (
          <li>
            <button type="button" className="setting-row" onClick={() => toggleSection('password')} aria-expanded={open === 'password'}>
              <span className="setting-icon pink"><KeyRound size={18} /></span>
              <span className="setting-label">비밀번호 변경</span>
              <ChevronRight size={18} className={`chev${open === 'password' ? ' open' : ''}`} />
            </button>
            {open === 'password' && (
              <form className="setting-panel form" onSubmit={changePassword}>
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="새 비밀번호 (6자 이상)" autoComplete="new-password" />
                <button type="submit" className="btn btn-primary btn-block">변경하기</button>
              </form>
            )}
          </li>
        )}
      </ul>

      <h3 className="settings-title">알림 설정</h3>
      <ul className="settings">
        <li className="setting-row static">
          <span className="setting-icon cyan"><Bell size={18} /></span>
          <span className="setting-label">일정 리마인더 받기</span>
          <label className="switch">
            <input type="checkbox" checked={profile.notify_enabled} onChange={(e) => patch({ notify_enabled: e.target.checked }, e.target.checked ? '리마인더를 켰어요' : '리마인더를 껐어요')} />
            <span className="slider" />
          </label>
        </li>
        <li className="setting-row static">
          <span className="setting-icon cream"><CalendarRange size={18} /></span>
          <span className="setting-label">새 일정 기본 알림</span>
          <select
            className="compact-select"
            value={profile.default_remind_minutes === null ? '' : String(profile.default_remind_minutes)}
            onChange={(e) => patch({ default_remind_minutes: e.target.value === '' ? null : Number(e.target.value) }, '기본 알림을 변경했어요')}
          >
            {REMIND_OPTIONS.map((o) => (
              <option key={o.label} value={o.value === null ? '' : String(o.value)}>{o.label}</option>
            ))}
          </select>
        </li>
        <li className="setting-row static">
          <span className="setting-icon pink"><BellRing size={18} /></span>
          <span className="setting-label">
            브라우저 푸시 알림
            <small>{{ granted: '허용됨', denied: '차단됨 (브라우저 설정에서 변경)', default: '아직 설정 안 함', unsupported: '지원하지 않는 브라우저' }[permission]}</small>
          </span>
          {permission === 'default' && (
            <button type="button" className="chip-btn primary" onClick={requestPermission}>허용하기</button>
          )}
        </li>
      </ul>

      <h3 className="settings-title">앱 환경 설정</h3>
      <ul className="settings">
        <li className="setting-row static">
          <span className="setting-icon cyan"><Moon size={18} /></span>
          <span className="setting-label">다크 모드</span>
          <label className="switch">
            <input type="checkbox" checked={profile.theme === 'dark'} onChange={(e) => patch({ theme: e.target.checked ? 'dark' : 'light' })} />
            <span className="slider" />
          </label>
        </li>
        <li className="setting-row static">
          <span className="setting-icon cream"><Palette size={18} /></span>
          <span className="setting-label">한 주의 시작</span>
          <div className="segmented small">
            <button type="button" className={profile.week_start === 0 ? 'on' : ''} onClick={() => patch({ week_start: 0 })}>일요일</button>
            <button type="button" className={profile.week_start === 1 ? 'on' : ''} onClick={() => patch({ week_start: 1 })}>월요일</button>
          </div>
        </li>
        <li>
          <button type="button" className="setting-row" onClick={() => toggleSection('categories')} aria-expanded={open === 'categories'}>
            <span className="setting-icon pink"><Tags size={18} /></span>
            <span className="setting-label">카테고리 관리 <small>{categories.length}개</small></span>
            <ChevronRight size={18} className={`chev${open === 'categories' ? ' open' : ''}`} />
          </button>
          {open === 'categories' && (
            <div className="setting-panel">
              <ul className="category-list">
                {categories.map((c) => (
                  <li key={c.id} style={{ '--tag-color': c.color }}>
                    <span className="dot" /> {c.name}
                    <button type="button" className="icon-btn small danger" onClick={() => removeCat(c)} aria-label={`${c.name} 삭제`}>
                      <Trash2 size={15} />
                    </button>
                  </li>
                ))}
              </ul>
              <div className="inline-create">
                <input type="color" value={newCat.color} onChange={(e) => setNewCat({ ...newCat, color: e.target.value })} aria-label="카테고리 색상" />
                <input value={newCat.name} onChange={(e) => setNewCat({ ...newCat, name: e.target.value })} placeholder="새 카테고리" maxLength={12} />
                <button type="button" className="chip-btn primary" onClick={addCat}><Plus size={14} /> 추가</button>
              </div>
            </div>
          )}
        </li>
      </ul>

      <button type="button" className="btn btn-ghost btn-block logout" onClick={() => signOut().then(() => toast('로그아웃했어요'))}>
        <LogOut size={18} /> 로그아웃
      </button>
      <p className="muted center small-text">MO:ON v1.0 · 회원번호 #{profile.id}</p>
    </div>
  )
}
