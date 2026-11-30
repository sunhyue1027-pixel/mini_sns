// Supabase 데이터 접근 함수 모음 (RLS로 본인 데이터만 조회/수정됩니다)
import { supabase } from './supabase'

const POST_SELECT = '*, category:moon_categories(id, name, color)'

/** 일정이 바뀌었음을 알림(리마인더 재예약 등) */
export const notifyPostsChanged = () => window.dispatchEvent(new Event('moon:posts-changed'))

function check({ data, error }) {
  if (error) throw error
  return data
}

/* ---------- 카테고리 ---------- */
export const fetchCategories = async () =>
  check(await supabase.from('moon_categories').select('*').order('id'))

export const createCategory = async (userId, name, color) =>
  check(await supabase.from('moon_categories').insert({ user_id: userId, name, color }).select().single())

export const deleteCategory = async (id) => check(await supabase.from('moon_categories').delete().eq('id', id))

/* ---------- 일정(게시물) ---------- */
export const fetchPostsInRange = async (from, to) =>
  check(
    await supabase
      .from('moon_posts')
      .select(POST_SELECT)
      .gte('start_date', from)
      .lte('start_date', to)
      .order('start_date')
      .order('start_time', { nullsFirst: true }),
  )

export const fetchAllPosts = async () =>
  check(
    await supabase
      .from('moon_posts')
      .select(POST_SELECT)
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

export const createMemo = async (userId, title, content) =>
  check(await supabase.from('moon_memos').insert({ user_id: userId, title, content }).select().single())

export const updateMemo = async (id, title, content) =>
  check(await supabase.from('moon_memos').update({ title, content }).eq('id', id).select().single())

export const deleteMemo = async (id) => check(await supabase.from('moon_memos').delete().eq('id', id))

/* ---------- 프로필 ---------- */
export const updateProfile = async (id, values) =>
  check(await supabase.from('moon_users').update(values).eq('id', id).select().single())

export async function fetchStats() {
  const [posts, done, memos] = await Promise.all([
    supabase.from('moon_posts').select('id', { count: 'exact', head: true }),
    supabase.from('moon_posts').select('id', { count: 'exact', head: true }).eq('is_done', true),
    supabase.from('moon_memos').select('id', { count: 'exact', head: true }),
  ])
  return { posts: posts.count ?? 0, done: done.count ?? 0, memos: memos.count ?? 0 }
}
