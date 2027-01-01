import { useState } from 'react'
import { Eye, EyeOff, Lock, Mail, UserRound } from 'lucide-react'
import { supabase, APP_URL } from '../lib/supabase'
import { useToast } from '../context/ToastContext'

// SNS 로그인 버튼 (세로 나열). Supabase 대시보드 > Authentication > Providers 에서 활성화 필요
const SOCIALS = [
  { provider: 'kakao', label: '카카오로 계속하기', className: 'kakao', mark: 'K' },
  { provider: 'google', label: 'Google로 계속하기', className: 'google', mark: 'G' },
  { provider: 'github', label: 'GitHub로 계속하기', className: 'github', mark: 'GH' },
]

const ERROR_KO = {
  'Invalid login credentials': '이메일 또는 비밀번호가 올바르지 않아요.',
  'Email not confirmed': '이메일 인증이 아직 완료되지 않았어요. 메일함을 확인해 주세요.',
  'User already registered': '이미 가입된 이메일이에요.',
}
const ko = (msg) => ERROR_KO[msg] ?? msg

/** 로그인 / 회원가입 (탭 메뉴) */
export default function AuthPage() {
  const toast = useToast()
  const [tab, setTab] = useState('login')
  const [showPw, setShowPw] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [form, setForm] = useState({ email: '', password: '', password2: '', displayName: '' })
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    setNotice('')
    if (tab === 'signup') {
      if (form.password.length < 6) return toast('비밀번호는 6자 이상이어야 해요', 'error')
      if (form.password !== form.password2) return toast('비밀번호가 서로 달라요', 'error')
    }
    setBusy(true)
    try {
      if (tab === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email: form.email, password: form.password })
        if (error) throw error
        toast('다시 만나서 반가워요 👋')
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: form.email,
          password: form.password,
          options: {
            emailRedirectTo: APP_URL,
            data: { display_name: form.displayName.trim() },
          },
        })
        if (error) throw error
        if (!data.session) {
          setNotice(`${form.email} 로 인증 메일을 보냈어요. 메일의 링크를 누른 뒤 로그인해 주세요.`)
          setTab('login')
        } else toast('가입을 환영해요! 🎉')
      }
    } catch (err) {
      toast(ko(err.message), 'error')
    } finally {
      setBusy(false)
    }
  }

  const social = async (provider) => {
    const { error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo: APP_URL } })
    if (error) {
      toast(
        error.message.includes('not enabled') || error.message.includes('Unsupported provider')
          ? '아직 준비 중인 로그인 방식이에요. 이메일로 로그인해 주세요.'
          : ko(error.message),
        'error',
      )
    }
  }

  // 비회원 시작: Supabase 익명 로그인 → 게스트마다 별도 임시 계정이 생겨 데이터가 섞이지 않음
  // Supabase 대시보드 > Authentication > Sign In / Providers > "Allow anonymous sign-ins" 활성화 필요
  const guest = async () => {
    setBusy(true)
    const { error } = await supabase.auth.signInAnonymously({ options: { data: { display_name: '게스트' } } })
    setBusy(false)
    if (error) {
      toast(
        error.message.toLowerCase().includes('anonymous')
          ? '비회원 이용이 아직 준비 중이에요. 이메일로 로그인해 주세요.'
          : ko(error.message),
        'error',
      )
    } else toast('비회원으로 둘러보는 중이에요 👀')
  }

  return (
    <div className="auth-page">
      <div className="auth-hero">
        <div className="brand-logo large">
          MO<span>:</span>ON
        </div>
        <p>캘린더와 스케쥴을 카테고리별로 깔끔하게</p>
      </div>

      <div className="auth-card">
        <div className="tabs" role="tablist">
          {[
            ['login', '로그인'],
            ['signup', '회원가입'],
          ].map(([key, label]) => (
            <button key={key} type="button" role="tab" aria-selected={tab === key} className={tab === key ? 'on' : ''} onClick={() => setTab(key)}>
              {label}
            </button>
          ))}
        </div>

        {notice && <p className="notice">{notice}</p>}

        <form className="form" onSubmit={submit}>
          {tab === 'signup' && (
            <>
              <label className="input-icon">
                <UserRound size={18} aria-hidden />
                <input value={form.displayName} onChange={set('displayName')} placeholder="이름 (예: 배서은)" required maxLength={20} />
              </label>
            </>
          )}
          <label className="input-icon">
            <Mail size={18} aria-hidden />
            <input type="email" value={form.email} onChange={set('email')} placeholder="이메일" required autoComplete="email" />
          </label>
          <label className="input-icon">
            <Lock size={18} aria-hidden />
            <input
              type={showPw ? 'text' : 'password'}
              value={form.password}
              onChange={set('password')}
              placeholder="비밀번호 (6자 이상)"
              required
              autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
            />
            <button type="button" className="icon-btn small" onClick={() => setShowPw((v) => !v)} aria-label="비밀번호 보기">
              {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </label>
          {tab === 'signup' && (
            <label className="input-icon">
              <Lock size={18} aria-hidden />
              <input type={showPw ? 'text' : 'password'} value={form.password2} onChange={set('password2')} placeholder="비밀번호 확인" required autoComplete="new-password" />
            </label>
          )}
          <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
            {busy ? '잠시만요...' : tab === 'login' ? '이메일로 로그인' : '회원가입'}
          </button>
        </form>

        <div className="divider">
          <span>또는 SNS 계정으로</span>
        </div>

        <div className="social-list">
          {SOCIALS.map((s) => (
            <button key={s.provider} type="button" className={`social-btn ${s.className}`} onClick={() => social(s.provider)}>
              <span className="social-mark" aria-hidden>
                {s.mark}
              </span>
              {s.label}
            </button>
          ))}
        </div>

        <button type="button" className="guest-btn" onClick={guest} disabled={busy}>
          가입 없이 비회원으로 시작하기
        </button>
        <p className="guest-note">비회원 데이터는 로그아웃하면 다시 볼 수 없어요.</p>
      </div>
    </div>
  )
}
