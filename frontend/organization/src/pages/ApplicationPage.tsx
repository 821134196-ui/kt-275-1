import { useState, useEffect } from 'react'
import api from '../services/api'
import { Application } from '../types'

interface ApplicationPageProps {
  orgId: string
}

export default function ApplicationPage({ orgId }: ApplicationPageProps) {
  const [applications, setApplications] = useState<Application[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('pending')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const pageSize = 10

  useEffect(() => {
    loadApplications()
  }, [orgId, activeTab, page])

  const loadApplications = async () => {
    setLoading(true)
    try {
      const result = await api.get('/applications', {
        params: { orgId, status: activeTab, page, pageSize },
      })
      setApplications(result.list || [])
      setTotal(result.total || 0)
    } catch (e) {
      console.error('Failed to load applications:', e)
    } finally {
      setLoading(false)
    }
  }

  const tabs = [
    { key: 'pending', label: '待审核' },
    { key: 'approved', label: '已通过' },
    { key: 'rejected', label: '已拒绝' },
    { key: 'waitlisted', label: '候补中' },
  ]

  const handleApprove = async (appId: string) => {
    try {
      await api.put(`/applications/${appId}/approve`, { reviewedBy: 'admin' })
      alert('审核通过')
      loadApplications()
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
      loadApplications()
    } catch (e: any) {
      alert(e.message || '操作失败')
    }
  }

  const batchApprove = async () => {
    if (!confirm('确定要批量通过所有待审核报名吗？')) return
    let successCount = 0
    for (const app of applications) {
      if (app.status === 'pending') {
        try {
          await api.put(`/applications/${app.id}/approve`, { reviewedBy: 'admin' })
          successCount++
        } catch (e) {
          console.error('Failed to approve:', app.id)
        }
      }
    }
    alert(`已通过 ${successCount} 条报名`)
    loadApplications()
  }

  return (
    <div className="application-page">
      <div className="page-header">
        <div className="page-header-left">
          <h1>报名审核</h1>
          <p>管理志愿者的任务报名申请</p>
        </div>
        <div className="page-header-right">
          {activeTab === 'pending' && applications.length > 0 && (
            <button className="btn btn-primary" onClick={batchApprove}>
              批量通过
            </button>
          )}
        </div>
      </div>

      <div className="card">
        <div className="table-tabs">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              className={`table-tab ${activeTab === tab.key ? 'active' : ''}`}
              onClick={() => { setActiveTab(tab.key); setPage(1) }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="empty-state">
            <p>加载中...</p>
          </div>
        ) : applications.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📋</div>
            <p>暂无{tabs.find(t => t.key === activeTab)?.label}的报名</p>
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>志愿者</th>
                <th>任务</th>
                <th>报名理由</th>
                <th>报名时间</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {applications.map((app) => (
                <tr key={app.id}>
                  <td>
                    <div className="volunteer-cell">
                      <div className="volunteer-avatar">👤</div>
                      <div className="volunteer-info">
                        <div className="volunteer-name">{app.volunteerName}</div>
                      </div>
                    </div>
                  </td>
                  <td style={{ fontSize: 13 }}>
                    任务ID: {app.taskId.slice(0, 12)}...
                  </td>
                  <td style={{ maxWidth: 250, fontSize: 13, color: 'var(--text-secondary)' }}>
                    {app.applyReason}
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
                    {app.rejectReason && (
                      <span style={{ fontSize: 12, color: 'var(--text-light)' }}>
                        原因: {app.rejectReason}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {total > pageSize && (
          <div className="pagination">
            <button
              className="btn btn-outline btn-sm"
              onClick={() => setPage(Math.max(1, page - 1))}
              disabled={page === 1}
            >
              上一页
            </button>
            <span className="page-info">
              第 {page} 页 / 共 {Math.ceil(total / pageSize)} 页
            </span>
            <button
              className="btn btn-outline btn-sm"
              onClick={() => setPage(page + 1)}
              disabled={page * pageSize >= total}
            >
              下一页
            </button>
          </div>
        )}
      </div>

      <style>{`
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
        .pagination {
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 16px;
          padding: 20px;
          border-top: 1px solid var(--border);
        }
        .page-info {
          font-size: 13px;
          color: var(--text-secondary);
        }
      `}</style>
    </div>
  )
}
