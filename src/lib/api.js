// Supabase 데이터 접근 함수 모음 (RLS로 권한이 있는 데이터만 조회/수정됩니다)
import { supabase } from './supabase'

// moon_users 조회 가능한 컬럼 (이메일은 다른 사용자에게 숨김 처리되어 있어 제외)
export const PROFILE_COLS =
  'id, auth_id, username, display_name, bio, avatar_color, avatar_url, notify_enabled, default_remind_minutes, theme, week_start, show_timetable, created_at'
const POST_SELECT = '*, category:moon_categories(id, name, color)'

/** 일정이 바뀌었음을 알림(리마인더 재예약 등) */
export const notifyPostsChanged = () => window.dispatchEvent(new Event('moon:posts-changed'))

function check({ data, error }) {
  if (error) throw error
  return data
}

/* ---------- 카테고리 ---------- */
export const fetchCategories = async (userId) =>
  check(await supabase.from('moon_categories').select('*').eq('user_id', userId).order('id'))

export const createCategory = async (userId, name, color) =>
  check(await supabase.from('moon_categories').insert({ user_id: userId, name, color }).select().single())

export const deleteCategory = async (id) => check(await supabase.from('moon_categories').delete().eq('id', id))

/* ---------- 내 일정(게시물) ---------- */
export const fetchPostsInRange = async (userId, from, to) =>
  check(
    await supabase
      .from('moon_posts')
      .select(POST_SELECT)
      .eq('user_id', userId)
      .gte('start_date', from)
      .lte('start_date', to)
      .order('start_date')
      .order('start_time', { nullsFirst: true }),
  )

export const fetchAllPosts = async (userId) =>
  check(
    await supabase
      .from('moon_posts')
      .select(POST_SELECT)
      .eq('user_id', userId)
      .order('start_date')
      .order('start_time', { nullsFirst: true }),
  )

export async function fetchPost(id) {
  const post = check(
    await supabase.from('moon_posts').select(`${POST_SELECT}, todos:moon_todos(*)`).eq('id', id).maybeSingle(),
  )
  if (post) post.todos = [...(post.todos ?? [])].sort((a, b) => a.id - b.id)
  return post
}

export async function savePost(userId, values, id) {
  const payload = { ...values, user_id: userId }
  const query = id
    ? supabase.from('moon_posts').update(payload).eq('id', id)
    : supabase.from('moon_posts').insert(payload)
  const data = check(await query.select().single())
  notifyPostsChanged()
  return data
}

export async function setPostDone(id, isDone) {
  const data = check(await supabase.from('moon_posts').update({ is_done: isDone }).eq('id', id).select().single())
  notifyPostsChanged()
  return data
}

export async function deletePost(id) {
  check(await supabase.from('moon_posts').delete().eq('id', id))
  notifyPostsChanged()
}

/* ---------- 투두리스트 ---------- */
export const addTodo = async (userId, postId, content) =>
  check(await supabase.from('moon_todos').insert({ user_id: userId, post_id: postId, content }).select().single())

export const setTodoDone = async (id, isDone) =>
  check(await supabase.from('moon_todos').update({ is_done: isDone }).eq('id', id).select().single())

export const deleteTodo = async (id) => check(await supabase.from('moon_todos').delete().eq('id', id))

/* ---------- 메모 ---------- */
export const fetchMemos = async () =>
  check(await supabase.from('moon_memos').select('*').order('updated_at', { ascending: false }))

export const fetchMemo = async (id) => check(await supabase.from('moon_memos').select('*').eq('id', id).maybeSingle())

export const createMemo = async (userId, title, content, folderId = null) =>
  check(await supabase.from('moon_memos').insert({ user_id: userId, title, content, folder_id: folderId }).select().single())

export const updateMemo = async (id, values) =>
  check(await supabase.from('moon_memos').update({ ...values, updated_at: new Date().toISOString() }).eq('id', id).select().single())

export const deleteMemo = async (id) => check(await supabase.from('moon_memos').delete().eq('id', id))

/* ---------- 메모 폴더 (folder_id 가 null 이면 기본 '메모' 폴더) ---------- */
export const fetchMemoFolders = async () => check(await supabase.from('moon_memo_folders').select('*').order('created_at'))

export const createMemoFolder = async (userId, name) =>
  check(await supabase.from('moon_memo_folders').insert({ user_id: userId, name }).select().single())

export const renameMemoFolder = async (id, name) =>
  check(await supabase.from('moon_memo_folders').update({ name }).eq('id', id).select().single())

export const deleteMemoFolder = async (id) => check(await supabase.from('moon_memo_folders').delete().eq('id', id))

/* ---------- 프로필 ---------- */
export const fetchMyProfile = async (authId) =>
  check(await supabase.from('moon_users').select(PROFILE_COLS).eq('auth_id', authId).maybeSingle())

export const updateProfile = async (id, values) =>
  check(await supabase.from('moon_users').update(values).eq('id', id).select(PROFILE_COLS).single())

/** 프로필 사진 업로드 → 공개 URL 반환 (Storage: moon-avatars/{auth uid}/...) */
export async function uploadAvatar(authId, file) {
  if (file.size > 2 * 1024 * 1024) throw new Error('2MB 이하의 이미지만 올릴 수 있어요')
  const ext = (file.name.split('.').pop() || 'png').toLowerCase()
  const path = `${authId}/avatar-${Date.now()}.${ext}`
  const { error } = await supabase.storage.from('moon-avatars').upload(path, file, { contentType: file.type })
  if (error) throw error
  return supabase.storage.from('moon-avatars').getPublicUrl(path).data.publicUrl
}

export async function fetchStats(userId) {
  const [posts, done, memos, diaries] = await Promise.all([
    supabase.from('moon_posts').select('id', { count: 'exact', head: true }).eq('user_id', userId),
    supabase.from('moon_posts').select('id', { count: 'exact', head: true }).eq('user_id', userId).eq('is_done', true),
    supabase.from('moon_memos').select('id', { count: 'exact', head: true }),
    supabase.from('moon_diaries').select('id', { count: 'exact', head: true }),
  ])
  return { posts: posts.count ?? 0, done: done.count ?? 0, memos: memos.count ?? 0, diaries: diaries.count ?? 0 }
}

/* ---------- 다이어리 (하루 1개) ---------- */
export const fetchDiariesInRange = async (from, to) =>
  check(
    await supabase
      .from('moon_diaries')
      .select('id, entry_date, title, content, image_url, drawing_url')
      .gte('entry_date', from)
      .lte('entry_date', to)
      .order('entry_date'),
  )

export const fetchRecentDiaries = async (limit = 6) =>
  check(await supabase.from('moon_diaries').select('*').order('entry_date', { ascending: false }).limit(limit))

export const fetchDiary = async (date) =>
  check(await supabase.from('moon_diaries').select('*').eq('entry_date', date).maybeSingle())

/** 같은 날짜가 있으면 수정, 없으면 작성 */
export const saveDiary = async (userId, date, values) =>
  check(
    await supabase
      .from('moon_diaries')
      .upsert({ ...values, user_id: userId, entry_date: date, updated_at: new Date().toISOString() }, { onConflict: 'user_id,entry_date' })
      .select()
      .single(),
  )

export const deleteDiary = async (id) => check(await supabase.from('moon_diaries').delete().eq('id', id))

/** 다이어리 사진 업로드 (Storage: moon-feed/{auth uid}/diary-...) */
export async function uploadDiaryImage(authId, file) {
  if (file.size > 5 * 1024 * 1024) throw new Error('5MB 이하의 이미지만 올릴 수 있어요')
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase()
  const path = `${authId}/diary-${Date.now()}.${ext}`
  const { error } = await supabase.storage.from('moon-feed').upload(path, file, { contentType: file.type })
  if (error) throw error
  return supabase.storage.from('moon-feed').getPublicUrl(path).data.publicUrl
}

/** 일기장에 연필로 그린 그림(PNG) 업로드 */
export async function uploadDiaryDrawing(authId, blob) {
  const path = `${authId}/drawing-${Date.now()}.png`
  const { error } = await supabase.storage.from('moon-feed').upload(path, blob, { contentType: 'image/png' })
  if (error) throw error
  return supabase.storage.from('moon-feed').getPublicUrl(path).data.publicUrl
}

/* ---------- 주간 시간표 (day 0=월 ... 6=일) ---------- */
export const fetchTimetable = async () =>
  check(await supabase.from('moon_timetable').select('*').order('day').order('start_time'))

export async function saveTimetableItem(userId, item) {
  const { id, ...values } = item
  const q = id
    ? supabase.from('moon_timetable').update(values).eq('id', id)
    : supabase.from('moon_timetable').insert({ ...values, user_id: userId })
  return check(await q.select().single())
}

export const deleteTimetableItem = async (id) => check(await supabase.from('moon_timetable').delete().eq('id', id))
