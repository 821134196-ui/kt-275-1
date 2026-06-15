import { Routes, Route, useLocation, useNavigate } from 'react-router-dom'
import { UserProvider } from './context/UserContext'
import HomePage from './pages/HomePage'
import TaskDetailPage from './pages/TaskDetailPage'
import MyTasksPage from './pages/MyTasksPage'
import CheckinPage from './pages/CheckinPage'
import ProfilePage from './pages/ProfilePage'
import BadgePage from './pages/BadgePage'
import RankingPage from './pages/RankingPage'
import DurationPage from './pages/DurationPage'
import BottomNav from './components/BottomNav'
import './styles/layout.css'

function AppContent() {
  const location = useLocation()
  const navigate = useNavigate()
  const showNav = !['/task/'].some(path => location.pathname.startsWith(path)) || false

  return (
    <div className="app-container">
      <main className="main-content">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/task/:id" element={<TaskDetailPage />} />
          <Route path="/my-tasks" element={<MyTasksPage />} />
          <Route path="/checkin" element={<CheckinPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/badges" element={<BadgePage />} />
          <Route path="/ranking" element={<RankingPage />} />
          <Route path="/duration" element={<DurationPage />} />
        </Routes>
      </main>
      {showNav && <BottomNav />}
    </div>
  )
}

export default function App() {
  return (
    <UserProvider>
      <AppContent />
    </UserProvider>
  )
}
