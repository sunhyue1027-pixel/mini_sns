import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import BottomNav from './components/BottomNav'
import Splash from './components/Splash'
import { useAuth } from './context/AuthContext'
import { useReminders } from './hooks/useReminders'
import AuthPage from './pages/AuthPage'
import CalendarPage from './pages/CalendarPage'
import DayPage from './pages/DayPage'
import DiaryFormPage from './pages/DiaryFormPage'
import DiaryPage from './pages/DiaryPage'
import DiaryViewPage from './pages/DiaryViewPage'
import FeedPage from './pages/FeedPage'
import FeedDetailPage from './pages/FeedDetailPage'
import FeedFormPage from './pages/FeedFormPage'
import MemoPage from './pages/MemoPage'
import MyPage from './pages/MyPage'
import PostDetailPage from './pages/PostDetailPage'
import PostFormPage from './pages/PostFormPage'
import PostListPage from './pages/PostListPage'
import TimetablePage from './pages/TimetablePage'

export default function App() {
  const { user, profile, loading } = useAuth()
  const location = useLocation()
  useReminders(profile)

  if (loading) return <Splash />
  if (!user) return <AuthPage />
  if (!profile) return <Splash text="프로필을 준비하고 있어요..." />

  // 작성/수정 화면에서는 하단 탭을 숨겨 입력에 집중
  const hideNav = /\/(posts|feed)\/(new|\d+\/edit)$|^\/diary\/[\d-]+\/edit$/.test(location.pathname)

  return (
    <div className={`app-shell${hideNav ? ' no-nav' : ''}`}>
      <main className="app-main">
        <Routes>
          <Route path="/" element={<CalendarPage />} />
          <Route path="/posts" element={<PostListPage />} />
          <Route path="/posts/new" element={<PostFormPage />} />
          <Route path="/posts/:id" element={<PostDetailPage key={location.pathname} />} />
          <Route path="/posts/:id/edit" element={<PostFormPage />} />
          <Route path="/feed" element={<FeedPage />} />
          <Route path="/feed/new" element={<FeedFormPage />} />
          <Route path="/feed/:id" element={<FeedDetailPage key={location.pathname} />} />
          <Route path="/feed/:id/edit" element={<FeedFormPage />} />
          <Route path="/diary" element={<DiaryPage />} />
          <Route path="/diary/:date" element={<DiaryViewPage />} />
          <Route path="/diary/:date/edit" element={<DiaryFormPage key={location.pathname} />} />
          <Route path="/day" element={<DayPage />} />
          <Route path="/timetable" element={<TimetablePage />} />
          <Route path="/memos" element={<MemoPage />} />
          <Route path="/my" element={<MyPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      {!hideNav && <BottomNav />}
    </div>
  )
}
