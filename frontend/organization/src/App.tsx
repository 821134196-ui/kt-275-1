import { Routes, Route, Navigate } from 'react-router-dom'
import Sidebar from './components/Sidebar'
import DashboardPage from './pages/DashboardPage'
import TaskListPage from './pages/TaskListPage'
import TaskCreatePage from './pages/TaskCreatePage'
import TaskDetailPage from './pages/TaskDetailPage'
import ApplicationPage from './pages/ApplicationPage'
import CheckinManagePage from './pages/CheckinManagePage'
import DurationReviewPage from './pages/DurationReviewPage'
import StatsPage from './pages/StatsPage'
import './styles/layout.css'

const MOCK_ORG_ID = 'org-001'

export default function App() {
  return (
    <div className="app-layout">
      <Sidebar orgId={MOCK_ORG_ID} />
      <main className="main-content">
        <div className="content-wrapper">
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardPage orgId={MOCK_ORG_ID} />} />
            <Route path="/tasks" element={<TaskListPage orgId={MOCK_ORG_ID} />} />
            <Route path="/tasks/create" element={<TaskCreatePage orgId={MOCK_ORG_ID} />} />
            <Route path="/tasks/:id" element={<TaskDetailPage orgId={MOCK_ORG_ID} />} />
            <Route path="/applications" element={<ApplicationPage orgId={MOCK_ORG_ID} />} />
            <Route path="/checkin" element={<CheckinManagePage orgId={MOCK_ORG_ID} />} />
            <Route path="/duration" element={<DurationReviewPage orgId={MOCK_ORG_ID} />} />
            <Route path="/stats" element={<StatsPage orgId={MOCK_ORG_ID} />} />
          </Routes>
        </div>
      </main>
    </div>
  )
}
