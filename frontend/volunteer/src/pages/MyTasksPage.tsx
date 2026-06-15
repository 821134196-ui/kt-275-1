import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import { Task, Application } from '../types'
import { useUser } from '../context/UserContext'
import TaskCard from '../components/TaskCard'
import '../styles/my-tasks.css'

export default function MyTasksPage() {
  const navigate = useNavigate()
  const { userId } = useUser()
  const [activeTab, setActiveTab] = useState('all')
  const [applications, setApplications] = useState<Application[]>([])
  const [tasks, setTasks] = useState<Map<string, Task>>(new Map())
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadApplications()
  }, [activeTab])

  const loadApplications = async () => {
    setLoading(true)
    try {
      const params: any = { page: 1, pageSize: 50, volunteerId: userId }
      if (activeTab !== 'all') {
        params.status = activeTab
      }
      const result = await api.get('/applications', { params })
      setApplications(result.list || [])

      const taskMap = new Map<string, Task>()
      for (const app of result.list || []) {
        try {
          const task = await api.get(`/tasks/${app.taskId}`)
          taskMap.set(app.taskId, task)
        } catch (e) {
          console.error('Failed to load task:', e)
        }
      }
      setTasks(taskMap)
    } catch (e) {
      console.error('Failed to load applications:', e)
    } finally {
      setLoading(false)
    }
  }

  const tabs = [
    { key: 'all', label: '全部' },
    { key: 'pending', label: '待审核' },
    { key: 'approved', label: '已通过' },
    { key: 'rejected', label: '已拒绝' },
    { key: 'waitlisted', label: '候补中' },
  ]

  const getStatusText = (status: string) => {
    const statusMap: Record<string, string> = {
      pending: '待审核',
      approved: '已通过',
      rejected: '已拒绝',
      waitlisted: '候补中',
      cancelled: '已取消',
    }
    return statusMap[status] || status
  }

  const getStatusClass = (status: string) => {
    const classMap: Record<string, string> = {
      pending: 'tag-warning',
      approved: 'tag-success',
      rejected: 'tag-danger',
      waitlisted: 'tag-secondary',
      cancelled: 'tag-secondary',
    }
    return classMap[status] || 'tag-secondary'
  }

  return (
    <div className="my-tasks-page">
      <div className="page-header">
        <h1>我的任务</h1>
        <p>记录每一次温暖的旅程</p>
      </div>

      <div className="container">
        <div className="task-tabs">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              className={`task-tab ${activeTab === tab.key ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="empty-state">
            <div className="empty-state-icon">⏳</div>
            <p>加载中...</p>
          </div>
        ) : applications.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📋</div>
            <p>暂无任务记录</p>
            <button
              className="btn btn-primary"
              style={{ marginTop: 16 }}
              onClick={() => navigate('/')}
            >
              去报名
            </button>
          </div>
        ) : (
          <div className="task-list">
            {applications.map((app) => {
              const task = tasks.get(app.taskId)
              if (!task) return null
              return (
                <div key={app.id} className="my-task-item card">
                  <div onClick={() => navigate(`/task/${task.id}`)}>
                    <div className="my-task-header">
                      <h3 className="my-task-title">{task.title}</h3>
                      <span className={`tag ${getStatusClass(app.status)}`}>
                        {getStatusText(app.status)}
                      </span>
                    </div>
                    <div className="my-task-meta">
                      <span>📍 {task.location.address}</span>
                    </div>
                    <div className="my-task-meta">
                      <span>⏰ {new Date(task.startTime).toLocaleString('zh-CN')}</span>
                    </div>
                  </div>
                  {app.status === 'approved' && (
                    <div className="my-task-actions">
                      <button
                        className="btn btn-primary btn-sm btn-block"
                        onClick={() => navigate('/checkin')}
                      >
                        去签到
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
