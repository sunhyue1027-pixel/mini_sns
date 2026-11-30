import { useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { remindLabel, toKey } from '../lib/date'
import { useToast } from '../context/ToastContext'

/**
 * 알림 및 리마인더
 * - 앞으로 이틀 안의 미완료 일정 중 알림이 설정된 일정을 찾아 타이머를 예약
 * - 시간이 되면 앱 내 토스트 + (권한 허용 시) 브라우저 알림 표시
 * - 시간이 없는 '종일' 일정은 오전 9시 기준
 */
export function useReminders(profile) {
  const toast = useToast()
  const profileId = profile?.id
  const enabled = profile?.notify_enabled

  useEffect(() => {
    if (!profileId || !enabled) return undefined
    let timers = []
    let cancelled = false

    const fire = (p) => {
      const msg = p.remind_minutes === 0 ? `'${p.title}' 일정이 지금 시작해요` : `'${p.title}' 일정 ${remindLabel(p.remind_minutes)}이에요`
      toast(`🔔 ${msg}`, 'remind')
      if ('Notification' in window && Notification.permission === 'granted') {
        try {
          new Notification('MO:ON 리마인더', { body: msg, icon: `${import.meta.env.BASE_URL}favicon.svg` })
        } catch {
          /* 일부 모바일 브라우저는 페이지에서 직접 알림 생성을 지원하지 않아요 */
        }
      }
    }

    const schedule = async () => {
      timers.forEach(clearTimeout)
      timers = []
      const now = Date.now()
      const { data } = await supabase
        .from('moon_posts')
        .select('id, title, start_date, start_time, remind_minutes')
        .eq('user_id', profileId)
        .eq('is_done', false)
        .not('remind_minutes', 'is', null)
        .gte('start_date', toKey(new Date(now)))
        .lte('start_date', toKey(new Date(now + 2 * 86400000)))
      if (cancelled || !data) return
      data.forEach((p) => {
        const [y, m, d] = p.start_date.split('-').map(Number)
        const [hh, mm] = (p.start_time ?? '09:00').split(':').map(Number)
        const delay = new Date(y, m - 1, d, hh, mm).getTime() - p.remind_minutes * 60000 - Date.now()
        if (delay > 0) timers.push(setTimeout(() => fire(p), delay))
      })
    }

    schedule()
    window.addEventListener('moon:posts-changed', schedule)
    const interval = setInterval(schedule, 30 * 60000)
    return () => {
      cancelled = true
      timers.forEach(clearTimeout)
      clearInterval(interval)
      window.removeEventListener('moon:posts-changed', schedule)
    }
  }, [profileId, enabled, toast])
}
