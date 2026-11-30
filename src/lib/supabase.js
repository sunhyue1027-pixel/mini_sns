import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!url || !key) {
  console.error('[MO:ON] Supabase 환경 변수가 설정되지 않았어요. .env 파일을 확인해 주세요.')
}

// HashRouter(#/경로)와 충돌하지 않도록 PKCE 방식(?code=)으로 OAuth 콜백을 받습니다.
export const supabase = createClient(url, key, {
  auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
})

// 앱 주소 (OAuth / 이메일 인증 후 돌아올 위치)
export const APP_URL = window.location.origin + import.meta.env.BASE_URL
