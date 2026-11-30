import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { fetchMyProfile } from '../lib/api'

const AuthContext = createContext(null)

/** 로그인 세션과 MO:ON 프로필(moon_users)을 앱 전체에 제공 */
export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  const loadProfile = useCallback(async (user) => {
    if (!user) {
      setProfile(null)
      return
    }
    try {
      setProfile(await fetchMyProfile(user.id))
    } catch (error) {
      console.error(error)
      setProfile(null)
    }
  }, [])

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session)
      await loadProfile(data.session?.user)
      setLoading(false)
    })
    // onAuthStateChange 안에서 바로 supabase 호출 시 교착이 생길 수 있어 setTimeout으로 분리
    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next)
      setTimeout(() => loadProfile(next?.user), 0)
    })
    return () => sub.subscription.unsubscribe()
  }, [loadProfile])

  // 앱 테마(라이트/다크) 적용
  useEffect(() => {
    document.documentElement.dataset.theme = profile?.theme ?? 'light'
  }, [profile?.theme])

  const value = {
    session,
    user: session?.user ?? null,
    profile,
    setProfile,
    loading,
    refreshProfile: () => loadProfile(session?.user),
    signOut: () => supabase.auth.signOut(),
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
