import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import { DurationRecord, DurationSummary } from '../types'
import { useUser } from '../context/UserContext'
import '../styles/duration.css'

export default function DurationPage() {
  const navigate = useNavigate()
  const { userId, durationSummary } = useUser()
  const [records, setRecords] = useState<DurationRecord[]>([])
  const [summary, setSummary] = useState<DurationSummary | null>(null)
  const [activeTab, setActiveTab] = useState('all')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadRecords()
    loadSummary()
  }, [activeTab])

  const loadRecords = async () => {
    setLoading(true)
    try {
      const params: any = { page: 1, pageSize: 50, volunteerId: userId }
      if (activeTab !== 'all') {
        params.status = activeTab
      }
      const result = await api.get('/duration', { params })
      setRecords(result.list || [])
    } catch (e) {
      console.error('Failed to load duration records:', e)
    } finally {
      setLoading(false)
    }
  }

  const loadSummary = async () => {
    try {
      const data = await api.get(`/duration/volunteer/${userId}/summary`)
      setSummary(data)
    } catch (e) {
      console.error('Failed to load summary:', e)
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

  const getStatusText = (status: string) => {
    const statusMap: Record<string, string> = {
      pending: '待确认',
      confirmed: '已确认',
      disputed: '争议中',
      credited: '已入账',
    }
    return statusMap[status] || status
  }

  const getStatusClass = (status: string) => {
    const classMap: Record<string, string> = {
      pending: 'tag-warning',
      confirmed: 'tag-success',
      disputed: 'tag-danger',
      credited: 'tag-primary',
    }
    return classMap[status] || 'tag-secondary'
  }

  const handleRaiseDispute = async (recordId: string) => {
    const reason = prompt('请输入争议原因：')
    if (!reason) return
    try {
      await api.post(`/duration/${recordId}/dispute`, { disputeReason: reason })
      alert('争议已提交，等待处理')
      loadRecords()
    } catch (e: any) {
      alert(e.message || '提交失败')
    }
  }

  const handleGenerateCertificate = async () => {
    try {
      const cert = await api.get(`/duration/certificate/${userId}`, {
        params: { name: '李明' },
      })
      alert(`时长证明已生成！\n证书编号：${cert.certificateNumber}\n总时长：${formatDuration(cert.totalDuration)}\n任务数：${cert.taskCount}`)
    } catch (e: any) {
      alert(e.message || '生成失败')
    }
  }

  const tabs = [
    { key: 'all', label: '全部' },
    { key: 'pending', label: '待确认' },
    { key: 'confirmed', label: '已确认' },
    { key: 'disputed', label: '争议中' },
  ]

  return (
    <div className="duration-page">
      <div className="page-header">
        <button className="back-btn" onClick={() => navigate(-1)}>← 返回</button>
        <h1>时长记录</h1>
        <p>每一分钟都有意义</p>
      </div>

      <div className="container">
        <div className="duration-summary card">
          <div className="summary-grid">
            <div className="summary-item">
              <div className="summary-value">{formatDuration(summary?.totalDuration || 0)}</div>
              <div className="summary-label">总服务时长</div>
            </div>
            <div className="summary-item">
              <div className="summary-value">{summary?.taskCount || 0}</div>
              <div className="summary-label">参与任务</div>
            </div>
            <div className="summary-item">
              <div className="summary-value confirmed">{formatDuration(summary?.confirmedDuration || 0)}</div>
              <div className="summary-label">已确认</div>
            </div>
          </div>
          <button className="btn btn-outline btn-sm" onClick={handleGenerateCertificate}>
            📜 生成时长证明
          </button>
        </div>

        <div className="duration-tabs">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              className={`duration-tab ${activeTab === tab.key ? 'active' : ''}`}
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
        ) : records.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">⏱️</div>
            <p>暂无时长记录</p>
          </div>
        ) : (
          <div className="duration-list">
            {records.map((record) => (
              <div key={record.id} className="duration-item card">
                <div className="duration-item-header">
                  <h4 className="duration-title">{record.taskTitle}</h4>
                  <span className={`tag ${getStatusClass(record.status)}`}>
                    {getStatusText(record.status)}
                  </span>
                </div>
                <div className="duration-item-meta">
                  <span>🏢 {record.orgName}</span>
                </div>
                <div className="duration-item-footer">
                  <span className="duration-time">
                    {formatDuration(record.duration)}
                  </span>
                  <span className="duration-date">
                    {new Date(record.createdAt).toLocaleDateString('zh-CN')}
                  </span>
                </div>
                {record.status === 'confirmed' && (
                  <div className="duration-actions">
                    <button
                      className="btn-link"
                      onClick={() => handleRaiseDispute(record.id)}
                    >
                      有异议？申诉
                    </button>
                  </div>
                )}
                {record.disputeReason && (
                  <div className="dispute-info">
                    争议原因：{record.disputeReason}
                    {record.disputeResolved && ` | 处理结果：${record.disputeResolution}`}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <style>{`
        .btn-link {
          background: none;
          color: var(--primary);
          font-size: 13px;
          padding: 4px 0;
          text-decoration: underline;
        }
      `}</style>
    </div>
  )
}
