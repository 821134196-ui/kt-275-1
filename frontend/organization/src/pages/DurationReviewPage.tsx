import { useState, useEffect } from 'react'
import api from '../services/api'
import { DurationRecord } from '../types'

interface DurationReviewPageProps {
  orgId: string
}

export default function DurationReviewPage({ orgId }: DurationReviewPageProps) {
  const [records, setRecords] = useState<DurationRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('pending')

  useEffect(() => {
    loadRecords()
  }, [orgId, activeTab])

  const loadRecords = async () => {
    setLoading(true)
    try {
      const result = await api.get('/duration', {
        params: { orgId, status: activeTab, page: 1, pageSize: 50 },
      })
      setRecords(result.list || [])
    } catch (e) {
      console.error('Failed to load duration records:', e)
    } finally {
      setLoading(false)
    }
  }

  const tabs = [
    { key: 'pending', label: '待确认' },
    { key: 'confirmed', label: '已确认' },
    { key: 'disputed', label: '有争议' },
    { key: 'credited', label: '已入账' },
  ]

  const handleConfirm = async (recordId: string) => {
    try {
      await api.put(`/duration/${recordId}/confirm`, { confirmedBy: 'admin' })
      alert('时长已确认')
      loadRecords()
    } catch (e: any) {
      alert(e.message || '操作失败')
    }
  }

  const handleBatchConfirm = async () => {
    if (!confirm('确定要批量确认所有待确认的时长记录吗？')) return
    try {
      const ids = records.filter((r) => r.status === 'pending').map((r) => r.id)
      const result = await api.post('/duration/batch-confirm', {
        ids,
        confirmedBy: 'admin',
      })
      alert(`已确认 ${result.confirmed} 条，跳过 ${result.skipped} 条`)
      loadRecords()
    } catch (e: any) {
      alert(e.message || '操作失败')
    }
  }

  const handleResolveDispute = async (recordId: string) => {
    const resolution = prompt(
      '请选择处理方式：\n1 - 确认时长\n2 - 拒绝争议\n3 - 调整时长',
      '1'
    )
    if (!resolution) return

    let type: 'confirm' | 'reject' | 'adjust' = 'confirm'
    let adjustedDuration: number | undefined

    if (resolution === '1') type = 'confirm'
    else if (resolution === '2') type = 'reject'
    else if (resolution === '3') {
      type = 'adjust'
      const dur = prompt('请输入调整后的时长（分钟）：')
      if (dur) adjustedDuration = parseInt(dur)
    }

    const note = prompt('请输入处理说明：') || ''

    try {
      await api.post(`/duration/${recordId}/resolve-dispute`, {
        resolution: type,
        resolutionNote: note,
        adjustedDuration,
      })
      alert('争议已处理')
      loadRecords()
    } catch (e: any) {
      alert(e.message || '操作失败')
    }
  }

  const getStatusTag = (status: string) => {
    const statusMap: Record<string, { text: string; class: string }> = {
      pending: { text: '待确认', class: 'tag-warning' },
      confirmed: { text: '已确认', class: 'tag-success' },
      disputed: { text: '争议中', class: 'tag-danger' },
      credited: { text: '已入账', class: 'tag-primary' },
    }
    return statusMap[status] || { text: status, class: 'tag-secondary' }
  }

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    if (hours > 0) {
      return `${hours}小时${mins > 0 ? mins + '分钟' : ''}`
    }
    return `${mins}分钟`
  }

  const pendingCount = records.filter((r) => r.status === 'pending').length

  return (
    <div className="duration-review-page">
      <div className="page-header">
        <div className="page-header-left">
          <h1>时长审核</h1>
          <p>审核并确认志愿者的服务时长</p>
        </div>
        <div className="page-header-right">
          {activeTab === 'pending' && pendingCount > 0 && (
            <button className="btn btn-primary" onClick={handleBatchConfirm}>
              批量确认
            </button>
          )}
        </div>
      </div>

      <div className="stats-summary">
        <div className="stat-mini-card">
          <div className="stat-num">{pendingCount}</div>
          <div className="stat-label">待确认</div>
        </div>
        <div className="stat-mini-card">
          <div className="stat-num">
            {records.filter((r) => r.status === 'confirmed').length}
          </div>
          <div className="stat-label">已确认</div>
        </div>
        <div className="stat-mini-card">
          <div className="stat-num">
            {records.filter((r) => r.status === 'disputed').length}
          </div>
          <div className="stat-label">争议中</div>
        </div>
        <div className="stat-mini-card highlight">
          <div className="stat-num">
            {formatDuration(
              records
                .filter((r) => r.status === 'confirmed' || r.status === 'credited')
                .reduce((sum, r) => sum + r.duration, 0)
            )}
          </div>
          <div className="stat-label">累计确认总时长</div>
        </div>
      </div>

      <div className="card">
        <div className="table-tabs">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              className={`table-tab ${activeTab === tab.key ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="empty-state">
            <p>加载中...</p>
          </div>
        ) : records.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">⏱️</div>
            <p>暂无{tabs.find(t => t.key === activeTab)?.label}的时长记录</p>
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>志愿者</th>
                <th>任务名称</th>
                <th>时长</th>
                <th>状态</th>
                <th>签到ID</th>
                <th>提交时间</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {records.map((record) => {
                const status = getStatusTag(record.status)
                return (
                  <tr key={record.id}>
                    <td>
                      <div className="volunteer-cell">
                        <div className="volunteer-avatar">👤</div>
                        <span>{record.volunteerId.slice(0, 8)}...</span>
                      </div>
                    </td>
                    <td style={{ maxWidth: 200, fontSize: 13 }}>
                      {record.taskTitle}
                    </td>
                    <td>
                      <span className="duration-value">
                        {formatDuration(record.duration)}
                      </span>
                    </td>
                    <td>
                      <span className={`tag ${status.class}`}>{status.text}</span>
                    </td>
                    <td style={{ fontSize: 11, fontFamily: 'monospace', color: 'var(--text-light)' }}>
                      {record.checkinId.slice(0, 10)}...
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--text-light)' }}>
                      {new Date(record.createdAt).toLocaleString('zh-CN')}
                    </td>
                    <td>
                      {record.status === 'pending' && (
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => handleConfirm(record.id)}
                        >
                          确认
                        </button>
                      )}
                      {record.status === 'disputed' && (
                        <div>
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => handleResolveDispute(record.id)}
                          >
                            处理
                          </button>
                          {record.disputeReason && (
                            <p style={{ fontSize: 11, color: 'var(--text-light)', marginTop: 4 }}>
                              争议：{record.disputeReason.slice(0, 20)}...
                            </p>
                          )}
                        </div>
                      )}
                      {record.confirmedBy && (
                        <span style={{ fontSize: 11, color: 'var(--text-light)' }}>
                          由 {record.confirmedBy} 确认
                        </span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      <div className="idempotent-note card">
        <h4>💡 关于时长幂等说明</h4>
        <p>
          系统采用幂等设计确保时长不会重复累计：
        </p>
        <ul>
          <li>每条签到记录生成唯一的幂等键（volunteerId + taskId + checkinId）</li>
          <li>同一签到记录只能生成一次时长记录，重复操作不会重复累计</li>
          <li>使用版本号乐观锁防止并发更新冲突</li>
          <li>时长状态机：待确认 → 已确认 → 已入账</li>
        </ul>
      </div>

      <style>{`
        .stats-summary {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 16px;
          margin-bottom: 20px;
        }
        .stat-mini-card {
          background: white;
          border-radius: var(--radius-md);
          padding: 20px;
          text-align: center;
          box-shadow: var(--shadow-sm);
        }
        .stat-mini-card.highlight {
          background: linear-gradient(135deg, rgba(46, 196, 182, 0.1));
        }
        .stat-mini-card .stat-num {
          font-size: 24px;
          font-weight: 700;
          color: var(--text-primary);
          margin-bottom: 4px;
        }
        .stat-mini-card.highlight .stat-num {
          color: var(--primary-dark);
        }
        .stat-mini-card .stat-label {
          font-size: 13px;
          color: var(--text-secondary);
        }
        .table-tabs {
          display: flex;
          gap: 4px;
          padding: 12px 20px;
          border-bottom: 1px solid var(--border);
        }
        .table-tab {
          padding: 8px 16px;
          border-radius: var(--radius-sm);
          font-size: 13px;
          color: var(--text-secondary);
          transition: all 0.2s ease;
        }
        .table-tab.active {
          background: rgba(46, 196, 182, 0.1);
          color: var(--primary-dark);
          font-weight: 500;
        }
        .volunteer-cell {
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .volunteer-avatar {
          width: 28px;
          height: 28px;
          border-radius: 50%;
          background: var(--bg);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 14px;
        }
        .duration-value {
          font-weight: 600;
          color: var(--primary-dark);
        }
        .idempotent-note {
          margin-top: 20px;
          padding: 20px;
          background: rgba(255, 248, 245, 0.5);
        }
        .idempotent-note h4 {
          font-size: 14px;
          font-weight: 600;
          margin-bottom: 10px;
          color: var(--primary-dark);
        }
        .idempotent-note p {
          font-size: 13px;
          color: var(--text-secondary);
          margin-bottom: 8px;
        }
        .idempotent-note ul {
          padding-left: 20px;
        }
        .idempotent-note li {
          font-size: 12px;
          color: var(--text-secondary);
          padding: 3px 0;
        }
        @media (max-width: 900px) {
          .stats-summary {
            grid-template-columns: repeat(2, 1fr);
          }
        }
      `}</style>
    </div>
  )
}
