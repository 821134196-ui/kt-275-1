import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../services/api'
import { Task, Application, CheckinRecord } from '../types'

interface TaskDetailPageProps {
  orgId: string
}

export default function TaskDetailPage({ orgId }: TaskDetailPageProps) {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [task, setTask] = useState<Task | null>(null)
  const [applications, setApplications] = useState<Application[]>([])
  const [checkins, setCheckins] = useState<CheckinRecord[]>([])
  const [activeTab, setActiveTab] = useState('info')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (id) {
      loadTaskDetail()
    }
  }, [id, activeTab])

  const loadTaskDetail = async () => {
    setLoading(true)
    try {
      const taskData = await api.get(`/tasks/${id}`)
      setTask(taskData)

      if (activeTab === 'applications') {
        const appsData = await api.get('/applications', {
          params: { taskId: id, page: 1, pageSize: 50 },
        })
        setApplications(appsData.list || [])
      }

      if (activeTab === 'checkin') {
        const checkinData = await api.get('/checkin', {
          params: { taskId: id, page: 1, pageSize: 50 },
        })
        setCheckins(checkinData.list || [])
      }
    } catch (e) {
      console.error('Failed to load task:', e)
    } finally {
      setLoading(false)
    }
  }

  const handleApprove = async (appId: string) => {
    try {
      await api.put(`/applications/${appId}/approve`, { reviewedBy: 'admin' })
      alert('审核通过')
      loadTaskDetail()
    } catch (e: any) {
      alert(e.message || '操作失败')
    }
  }

  const handleReject = async (appId: string) => {
    const reason = prompt('请输入拒绝原因：')
    if (!reason) return
    try {
      await api.put(`/applications/${appId}/reject`, {
        reviewedBy: 'admin',
        rejectReason: reason,
      })
      alert('已拒绝')
      loadTaskDetail()
    } catch (e: any) {
      alert(e.message || '操作失败')
    }
  }

  const handleStartTask = async () => {
    try {
      await api.post(`/tasks/${id}/start`)
      alert('任务已开始')
      loadTaskDetail()
    } catch (e: any) {
      alert(e.message || '操作失败')
    }
  }

  const handleCompleteTask = async () => {
    try {
      await api.post(`/tasks/${id}/complete`)
      alert('任务已完成')
      loadTaskDetail()
    } catch (e: any) {
      alert(e.message || '操作失败')
    }
  }

  const getStatusTag = (status: string) => {
    const statusMap: Record<string, { text: string; class: string }> = {
      draft: { text: '草稿', class: 'tag-info' },
      published: { text: '招募中', class: 'tag-primary' },
      recruiting: { text: '招募中', class: 'tag-primary' },
      in_progress: { text: '进行中', class: 'tag-warning' },
      completed: { text: '已完成', class: 'tag-success' },
      cancelled: { text: '已取消', class: 'tag-danger' },
    }
    return statusMap[status] || { text: status, class: 'tag-secondary' }
  }

  const getAppStatusTag = (status: string) => {
    const statusMap: Record<string, { text: string; class: string }> = {
      pending: { text: '待审核', class: 'tag-warning' },
      approved: { text: '已通过', class: 'tag-success' },
      rejected: { text: '已拒绝', class: 'tag-danger' },
      waitlisted: { text: '候补中', class: 'tag-info' },
      cancelled: { text: '已取消', class: 'tag-secondary' },
    }
    return statusMap[status] || { text: status, class: 'tag-secondary' }
  }

  const getCheckinStatusTag = (status: string) => {
    const statusMap: Record<string, { text: string; class: string }> = {
      pending: { text: '待签到', class: 'tag-warning' },
      checked_in: { text: '已签到', class: 'tag-primary' },
      checked_out: { text: '已签退', class: 'tag-success' },
      absent: { text: '缺勤', class: 'tag-danger' },
    }
    return statusMap[status] || { text: status, class: 'tag-secondary' }
  }

  if (loading) {
    return <div className="page-container"><p style={{padding: 40, textAlign: 'center'}}>加载中...</p></div>
  }

  if (!task) {
    return <div className="page-container"><p style={{padding: 40, textAlign: 'center'}}>任务不存在</p></div>
  }

  const tabs = [
    { key: 'info', label: '任务信息' },
    { key: 'applications', label: `报名管理 (${applications.length})` },
    { key: 'checkin', label: '签到记录' },
  ]

  return (
    <div className="task-detail-page">
      <div className="page-header">
        <div className="page-header-left">
          <button className="btn btn-outline btn-sm" onClick={() => navigate('/tasks')} style={{ marginBottom: 8 }}>
            ← 返回列表
          </button>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {task.title}
            <span className={`tag ${getStatusTag(task.status).class}`}>
              {getStatusTag(task.status).text}
            </span>
            {task.priority === 'urgent' && (
              <span className="tag tag-accent">紧急</span>
            )}
          </h1>
          <p>{task.orgName}</p>
        </div>
        <div className="page-header-right">
          {task.status === 'published' && (
            <button className="btn btn-primary" onClick={handleStartTask}>
              开始任务
            </button>
          )}
          {task.status === 'in_progress' && (
            <button className="btn btn-primary" onClick={handleCompleteTask}>
              完成任务
            </button>
          )}
        </div>
      </div>

      <div className="detail-tabs card">
        <div className="tab-nav">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              className={`tab-btn ${activeTab === tab.key ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="tab-content">
          {activeTab === 'info' && (
            <div className="info-section">
              <div className="info-grid">
                <div className="info-item">
                  <div className="info-label">服务地点</div>
                  <div className="info-value">📍 {task.location.address}</div>
                </div>
                <div className="info-item">
                  <div className="info-label">服务时间</div>
                  <div className="info-value">
                    ⏰ {new Date(task.startTime).toLocaleString('zh-CN')}
                  </div>
                </div>
                <div className="info-item">
                  <div className="info-label">预计时长</div>
                  <div className="info-value">⏱️ {Math.round(task.estimatedDuration / 60)}小时</div>
                </div>
                <div className="info-item">
                  <div className="info-label">招募人数</div>
                  <div className="info-value">
                    👥 {task.currentVolunteers} / {task.maxVolunteers} 人
                  </div>
                </div>
              </div>

              <div className="info-block">
                <h4>技能标签</h4>
                <div className="skill-tags">
                  {task.skillTags.map((tag) => (
                    <span key={tag} className="tag tag-primary">{tag}</span>
                  ))}
                </div>
              </div>

              <div className="info-block">
                <h4>任务详情</h4>
                <p className="task-desc">{task.description}</p>
              </div>
            </div>
          )}

          {activeTab === 'applications' && (
            <div className="app-section">
              {applications.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state-icon">📋</div>
                  <p>暂无报名记录</p>
                </div>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>志愿者</th>
                      <th>报名理由</th>
                      <th>状态</th>
                      <th>报名时间</th>
                      <th>操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {applications.map((app) => {
                      const status = getAppStatusTag(app.status)
                      return (
                        <tr key={app.id}>
                          <td>
                            <div className="volunteer-cell">
                              <div className="volunteer-avatar">👤</div>
                              <div className="volunteer-info">
                                <div className="volunteer-name">{app.volunteerName}</div>
                              </div>
                            </div>
                          </td>
                          <td style={{ maxWidth: 200 }}>{app.applyReason}</td>
                          <td>
                            <span className={`tag ${status.class}`}>{status.text}</span>
                          </td>
                          <td style={{ fontSize: 12, color: 'var(--text-light)' }}>
                            {new Date(app.createdAt).toLocaleString('zh-CN')}
                          </td>
                          <td>
                            {app.status === 'pending' && (
                              <div className="action-buttons">
                                <button
                                  className="btn btn-primary btn-sm"
                                  onClick={() => handleApprove(app.id)}
                                >
                                  通过
                                </button>
                                <button
                                  className="btn btn-outline btn-sm"
                                  onClick={() => handleReject(app.id)}
                                >
                                  拒绝
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {activeTab === 'checkin' && (
            <div className="checkin-section">
              {checkins.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state-icon">📱</div>
                  <p>暂无签到记录</p>
                </div>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>志愿者</th>
                      <th>状态</th>
                      <th>签到时间</th>
                      <th>签退时间</th>
                      <th>实际时长</th>
                      <th>是否补签</th>
                    </tr>
                  </thead>
                  <tbody>
                    {checkins.map((record) => {
                      const status = getCheckinStatusTag(record.status)
                      return (
                        <tr key={record.id}>
                          <td>
                            <div className="volunteer-cell">
                              <div className="volunteer-avatar">👤</div>
                              <div className="volunteer-info">
                                <div className="volunteer-name">{record.volunteerName}</div>
                              </div>
                            </div>
                          </td>
                          <td>
                            <span className={`tag ${status.class}`}>{status.text}</span>
                          </td>
                          <td style={{ fontSize: 12 }}>
                            {record.checkinTime ? new Date(record.checkinTime).toLocaleString('zh-CN') : '-'}
                          </td>
                          <td style={{ fontSize: 12 }}>
                            {record.checkoutTime ? new Date(record.checkoutTime).toLocaleString('zh-CN') : '-'}
                          </td>
                          <td>{record.actualDuration}分钟</td>
                          <td>
                            {record.isMakeup ? (
                              <span className="tag tag-warning">补签</span>
                            ) : (
                              <span className="tag tag-success">正常</span>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>
      </div>

      <style>{`
        .detail-tabs {
          overflow: hidden;
        }
        .tab-nav {
          display: flex;
          border-bottom: 1px solid var(--border);
          padding: 0 20px;
        }
        .tab-btn {
          padding: 14px 20px;
          font-size: 14px;
          color: var(--text-secondary);
          border-bottom: 2px solid transparent;
          margin-bottom: -1px;
          transition: all 0.2s ease;
        }
        .tab-btn.active {
          color: var(--primary-dark);
          border-bottom-color: var(--primary);
          font-weight: 600;
        }
        .tab-content {
          padding: 24px;
        }
        .info-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 20px;
          margin-bottom: 24px;
        }
        .info-item {
          padding: 16px;
          background: var(--bg);
          border-radius: var(--radius-sm);
        }
        .info-label {
          font-size: 12px;
          color: var(--text-secondary);
          margin-bottom: 6px;
        }
        .info-value {
          font-size: 14px;
          font-weight: 500;
        }
        .info-block {
          margin-bottom: 24px;
        }
        .info-block h4 {
          font-size: 14px;
          font-weight: 600;
          margin-bottom: 12px;
        }
        .skill-tags {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }
        .task-desc {
          color: var(--text-secondary);
          line-height: 1.8;
          font-size: 14px;
        }
        .volunteer-cell {
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .volunteer-avatar {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          background: var(--bg);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 16px;
        }
        .volunteer-name {
          font-weight: 500;
          font-size: 14px;
        }
        .action-buttons {
          display: flex;
          gap: 8px;
        }
      `}</style>
    </div>
  )
}
