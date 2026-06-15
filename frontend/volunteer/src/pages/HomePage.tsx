import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import { Task, RankingItem } from '../types'
import TaskCard from '../components/TaskCard'
import { useUser } from '../context/UserContext'
import '../styles/home.css'

export default function HomePage() {
  const navigate = useNavigate()
  const { currentUser, durationSummary, pointSummary, loading } = useUser()
  const [tasks, setTasks] = useState<Task[]>([])
  const [ranking, setRanking] = useState<RankingItem[]>([])
  const [activeTab, setActiveTab] = useState('all')

  useEffect(() => {
    loadTasks()
    loadRanking()
  }, [activeTab])

  const loadTasks = async () => {
    try {
      const params: any = { page: 1, pageSize: 20 }
      if (activeTab !== 'all') {
        params.status = activeTab
      }
      const result = await api.get('/tasks', { params })
      setTasks(result.list)
    } catch (e) {
      console.error('Failed to load tasks:', e)
    }
  }

  const loadRanking = async () => {
    try {
      const data = await api.get('/incentive/ranking', { params: { limit: 5 } })
      setRanking(data)
    } catch (e) {
      console.error('Failed to load ranking:', e)
    }
  }

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    if (hours > 0) {
      return `${hours}小时${mins > 0 ? mins + '分钟' : ''}`
    }
    return `${mins}分钟`
  }

  return (
    <div className="home-page">
      <div className="hero-section">
        <div className="hero-bg"></div>
        <div className="hero-content">
          <div className="greeting">
            <h1>你好，{currentUser?.name || '志愿者'} 👋</h1>
            <p>让爱与温暖同行</p>
          </div>
          <div className="stats-row">
            <div className="stat-card">
              <div className="stat-value">{durationSummary?.taskCount || 0}</div>
              <div className="stat-label">参与任务</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{formatDuration(durationSummary?.confirmedDuration || 0)}</div>
              <div className="stat-label">服务时长</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{pointSummary?.totalPoints || 0}</div>
              <div className="stat-label">积分</div>
            </div>
          </div>
        </div>
      </div>

      <div className="container">
        <div className="quick-actions">
          <div className="quick-action" onClick={() => navigate('/checkin')}>
            <div className="quick-action-icon">📱</div>
            <span>扫码签到</span>
          </div>
          <div className="quick-action" onClick={() => navigate('/my-tasks')}>
            <div className="quick-action-icon">📋</div>
            <span>我的任务</span>
          </div>
          <div className="quick-action" onClick={() => navigate('/duration')}>
            <div className="quick-action-icon">⏱️</div>
            <span>时长记录</span>
          </div>
          <div className="quick-action" onClick={() => navigate('/badges')}>
            <div className="quick-action-icon">🏅</div>
            <span>我的勋章</span>
          </div>
        </div>

        <div className="ranking-section">
          <div className="section-title">
            志愿之星
            <span className="see-more" onClick={() => navigate('/ranking')}>查看更多 →</span>
          </div>
          <div className="ranking-list">
            {ranking.map((item, index) => (
              <div key={item.volunteerId} className="ranking-item">
                <div className={`ranking-rank rank-${index + 1}`}>{item.rank}</div>
                <img src={item.avatar} alt="" className="ranking-avatar" />
                <div className="ranking-info">
                  <div className="ranking-name">{item.volunteerName}</div>
                  <div className="ranking-duration">{formatDuration(item.totalDuration)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="tasks-section">
          <div className="section-title">
            任务广场
          </div>
          <div className="task-tabs">
            <button
              className={`task-tab ${activeTab === 'all' ? 'active' : ''}`}
              onClick={() => setActiveTab('all')}
            >
              全部
            </button>
            <button
              className={`task-tab ${activeTab === 'published' ? 'active' : ''}`}
              onClick={() => setActiveTab('published')}
            >
              招募中
            </button>
            <button
              className={`task-tab ${activeTab === 'in_progress' ? 'active' : ''}`}
              onClick={() => setActiveTab('in_progress')}
            >
              进行中
            </button>
          </div>
          <div className="task-list">
            {tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                onClick={() => navigate(`/task/${task.id}`)}
              />
            ))}
            {tasks.length === 0 && (
              <div className="empty-state">
                <div className="empty-state-icon">📭</div>
                <p>暂无任务</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
