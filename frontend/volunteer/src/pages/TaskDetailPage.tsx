import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../services/api'
import { Task, Application } from '../types'
import { useUser } from '../context/UserContext'
import '../styles/task-detail.css'

export default function TaskDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { userId } = useUser()
  const [task, setTask] = useState<Task | null>(null)
  const [loading, setLoading] = useState(true)
  const [application, setApplication] = useState<Application | null>(null)
  const [applyReason, setApplyReason] = useState('')
  const [showApplyModal, setShowApplyModal] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (id) {
      loadTask()
      checkApplication()
    }
  }, [id])

  const loadTask = async () => {
    try {
      const data = await api.get(`/tasks/${id}`)
      setTask(data)
    } catch (e) {
      console.error('Failed to load task:', e)
    } finally {
      setLoading(false)
    }
  }

  const checkApplication = async () => {
    try {
      const result = await api.get('/applications', {
        params: { taskId: id, volunteerId: userId, page: 1, pageSize: 10 },
      })
      if (result.list && result.list.length > 0) {
        setApplication(result.list[0])
      }
    } catch (e) {
      console.error('Failed to check application:', e)
    }
  }

  const handleApply = async () => {
    if (!applyReason.trim()) {
      alert('请填写报名理由')
      return
    }
    setSubmitting(true)
    try {
      const result = await api.post('/applications/apply', {
        taskId: id,
        volunteerId: userId,
        volunteerName: '李明',
        applyReason,
      })
      setApplication(result.application)
      setShowApplyModal(false)
      alert(result.isWaitlisted ? '已加入候补队列' : '报名成功，等待审核')
    } catch (e: any) {
      alert(e.message || '报名失败')
    } finally {
      setSubmitting(false)
    }
  }

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
  }

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    if (hours > 0) {
      return `${hours}小时${mins > 0 ? mins + '分钟' : ''}`
    }
    return `${mins}分钟`
  }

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

  if (loading) {
    return <div className="page-container"><p className="container" style={{padding: 40, textAlign: 'center', color: 'var(--text-light)'}}>加载中...</p></div>
  }

  if (!task) {
    return <div className="page-container"><p className="container" style={{padding: 40, textAlign: 'center', color: 'var(--text-light)'}}>任务不存在</p></div>
  }

  const isFull = task.currentVolunteers >= task.maxVolunteers

  return (
    <div className="task-detail-page">
      <div className="detail-header">
        <button className="back-btn" onClick={() => navigate(-1)}>
          ← 返回
        </button>
        {task.priority === 'urgent' && (
          <span className="badge-urgent">紧急招募</span>
        )}
      </div>

      <div className="container">
        <div className="detail-content">
          <h1 className="task-title">{task.title}</h1>
          <div className="task-org">{task.orgName}</div>

          <div className="detail-info-card card">
            <div className="info-row">
              <span className="info-icon">📍</span>
              <div className="info-content">
                <div className="info-label">服务地点</div>
                <div className="info-value">{task.location.address}</div>
              </div>
            </div>
            <div className="info-divider"></div>
            <div className="info-row">
              <span className="info-icon">⏰</span>
              <div className="info-content">
                <div className="info-label">服务时间</div>
                <div className="info-value">{formatDate(task.startTime)}</div>
                <div className="info-sub">预计 {formatDuration(task.estimatedDuration)}</div>
              </div>
            </div>
            <div className="info-divider"></div>
            <div className="info-row">
              <span className="info-icon">👥</span>
              <div className="info-content">
                <div className="info-label">招募人数</div>
                <div className="info-value">
                  {task.currentVolunteers} / {task.maxVolunteers} 人
                  {isFull && <span className="full-tag">已满</span>}
                </div>
              </div>
            </div>
          </div>

          <div className="detail-section">
            <h3 className="section-subtitle">技能标签</h3>
            <div className="skill-tags">
              {task.skillTags.map((tag) => (
                <span key={tag} className="tag tag-secondary">{tag}</span>
              ))}
            </div>
          </div>

          <div className="detail-section">
            <h3 className="section-subtitle">任务详情</h3>
            <p className="task-description">{task.description}</p>
          </div>

          {application && (
            <div className="detail-section">
              <h3 className="section-subtitle">我的报名</h3>
              <div className="card application-status-card">
                <div className="app-status">
                  <span className={`tag ${getStatusClass(application.status)}`}>
                    {getStatusText(application.status)}
                  </span>
                </div>
                <p className="app-reason">报名理由：{application.applyReason}</p>
                {application.rejectReason && (
                  <p className="app-reject">拒绝原因：{application.rejectReason}</p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="detail-footer">
        {!application ? (
          <button
            className={`btn btn-block ${isFull ? 'btn-outline' : 'btn-primary'}`}
            onClick={() => !isFull && setShowApplyModal(true)}
            disabled={isFull}
          >
            {isFull ? '名额已满' : '立即报名'}
          </button>
        ) : (
          <button
            className="btn btn-block btn-outline"
            onClick={() => {
              if (confirm('确定要取消报名吗？')) {
                api.put(`/applications/${application.id}/cancel`)
                  .then(() => {
                    setApplication(null)
                    loadTask()
                  })
              }
            }}
          >
            取消报名
          </button>
        )}
      </div>

      {showApplyModal && (
        <div className="modal-overlay" onClick={() => setShowApplyModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>报名确认</h3>
            <p className="modal-tip">请填写您的报名理由，以便组织审核</p>
            <textarea
              className="apply-textarea"
              placeholder="请输入您的报名理由..."
              value={applyReason}
              onChange={(e) => setApplyReason(e.target.value)}
              rows={4}
            />
            <div className="modal-actions">
              <button className="btn btn-outline" onClick={() => setShowApplyModal(false)}>
                取消
              </button>
              <button
                className="btn btn-primary"
                onClick={handleApply}
                disabled={submitting}
              >
                {submitting ? '提交中...' : '确认报名'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
