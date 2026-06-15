import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import { OrgStats, Task, Application } from '../types'
import '../styles/dashboard.css'

interface DashboardPageProps {
  orgId: string
}

export default function DashboardPage({ orgId }: DashboardPageProps) {
  const navigate = useNavigate()
  const [stats, setStats] = useState<OrgStats | null>(null)
  const [recentTasks, setRecentTasks] = useState<Task[]>([])
  const [pendingApps, setPendingApps] = useState<Application[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadDashboard()
  }, [orgId])

  const loadDashboard = async () => {
    try {
      const [statsData, tasksData, appsData] = await Promise.all([
        api.get(`/stats/organization/${orgId}`),
        api.get('/tasks', { params: { orgId, page: 1, pageSize: 5 } }),
        api.get('/applications', { params: { orgId, status: 'pending', page: 1, pageSize: 5 } }),
      ])
      setStats(statsData)
      setRecentTasks(tasksData.list || [])
      setPendingApps(appsData.list || [])
    } catch (e) {
      console.error('Failed to load dashboard:', e)
    } finally {
      setLoading(false)
    }
  }

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60)
    const mins = Math.round(minutes % 60)
    if (hours > 0) {
      return `${hours}h ${mins}m`
    }
    return `${mins}分钟`
  }

  const statCards = [
    {
      label: '总任务数',
      value: stats?.totalTasks || 0,
      icon: '📋',
      color: 'primary',
    },
    {
      label: '服务人次',
      value: stats?.totalServicePeople || 0,
      icon: '👥',
      color: 'accent',
    },
    {
      label: '总服务时长',
      value: formatDuration(stats?.totalServiceDuration || 0),
      icon: '⏱️',
      color: 'success',
    },
    {
      label: '活跃志愿者',
      value: stats?.activeVolunteers || 0,
      icon: '🔥',
      color: 'warning',
    },
  ]

  const getStatusTag = (status: string) => {
    const statusMap: Record<string, { text: string; class: string }> = {
      draft: { text: '草稿', class: 'tag-secondary' },
      published: { text: '招募中', class: 'tag-primary' },
      recruiting: { text: '招募中', class: 'tag-primary' },
      in_progress: { text: '进行中', class: 'tag-warning' },
      completed: { text: '已完成', class: 'tag-success' },
      cancelled: { text: '已取消', class: 'tag-danger' },
    }
    return statusMap[status] || { text: status, class: 'tag-secondary' }
  }

  return (
    <div className="dashboard-page">
      <div className="page-header">
        <div className="page-header-left">
          <h1>数据概览</h1>
          <p>欢迎回来，查看您组织的志愿服务数据</p>
        </div>
        <div className="page-header-right">
          <button
            className="btn btn-accent"
            onClick={() => navigate('/tasks/create')}
          >
            ➕ 发布任务
          </button>
        </div>
      </div>

      <div className="stats-grid">
        {statCards.map((card, index) => (
          <div key={index} className={`stat-card card ${card.color}`}>
            <div className="stat-icon">{card.icon}</div>
            <div className="stat-info">
              <div className="stat-value">{card.value}</div>
              <div className="stat-label">{card.label}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="dashboard-row">
        <div className="dashboard-col">
          <div className="card section-card">
            <div className="card-header">
              <h3 className="card-title">最近任务</h3>
              <button className="btn-link" onClick={() => navigate('/tasks')}>
                查看全部 →
              </button>
            </div>
            <div className="task-mini-list">
              {recentTasks.map((task) => (
                <div
                  key={task.id}
                  className="task-mini-item"
                  onClick={() => navigate(`/tasks/${task.id}`)}
                >
                  <div className="task-mini-info">
                    <div className="task-mini-title">{task.title}</div>
                    <div className="task-mini-meta">
                      {new Date(task.startTime).toLocaleDateString('zh-CN')} · {task.currentVolunteers}/{task.maxVolunteers}人
                    </div>
                  </div>
                  <span className={`tag ${getStatusTag(task.status).class}`}>
                    {getStatusTag(task.status).text}
                  </span>
                </div>
              ))}
              {recentTasks.length === 0 && (
                <div className="empty-state">
                  <p style={{ fontSize: 13 }}>暂无任务</p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="dashboard-col">
          <div className="card section-card">
            <div className="card-header">
              <h3 className="card-title">待审核报名</h3>
              <button className="btn-link" onClick={() => navigate('/applications')}>
                查看全部 →
              </button>
            </div>
            <div className="application-mini-list">
              {pendingApps.map((app) => (
                <div key={app.id} className="app-mini-item">
                  <div className="app-avatar">👤</div>
                  <div className="app-info">
                    <div className="app-name">{app.volunteerName}</div>
                    <div className="app-task">报名：任务ID {app.taskId.slice(0, 8)}</div>
                  </div>
                  <span className="tag tag-warning">待审核</span>
                </div>
              ))}
              {pendingApps.length === 0 && (
                <div className="empty-state">
                  <p style={{ fontSize: 13 }}>暂无待审核报名</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {stats && stats.monthlyStats.length > 0 && (
        <div className="card section-card">
          <div className="card-header">
            <h3 className="card-title">月度趋势</h3>
          </div>
          <div className="monthly-chart">
            {stats.monthlyStats.slice(0, 6).reverse().map((month) => (
              <div key={month.month} className="chart-bar-wrapper">
                <div className="chart-bar" style={{ height: `${Math.max((month.duration / 6000) * 100, 5)}%` }}>
                </div>
                <div className="chart-label">{month.month.slice(5)}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <style>{`
        .btn-link {
          background: none;
          color: var(--primary);
          font-size: 13px;
          padding: 4px 8px;
        }
        .btn-link:hover {
          text-decoration: underline;
        }
      `}</style>
    </div>
  )
}
