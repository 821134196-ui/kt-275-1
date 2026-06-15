import { useState, useEffect } from 'react'
import api from '../services/api'
import { Task, CheckinRecord, QRCodePayload } from '../types'

interface CheckinManagePageProps {
  orgId: string
}

export default function CheckinManagePage({ orgId }: CheckinManagePageProps) {
  const [tasks, setTasks] = useState<Task[]>([])
  const [selectedTask, setSelectedTask] = useState<string>('')
  const [checkins, setCheckins] = useState<CheckinRecord[]>([])
  const [qrCode, setQRCode] = useState<QRCodePayload | null>(null)
  const [qrRefreshTimer, setQrRefreshTimer] = useState(30)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadTasks()
  }, [orgId])

  useEffect(() => {
    if (selectedTask) {
      loadCheckins()
    }
  }, [selectedTask])

  useEffect(() => {
    if (qrCode && qrRefreshTimer > 0) {
      const timer = setInterval(() => {
        setQrRefreshTimer((prev) => {
          if (prev <= 1) {
            generateQRCode()
            return 30
          }
          return prev - 1
        })
      }, 1000)
      return () => clearInterval(timer)
    }
  }, [qrCode, selectedTask])

  const loadTasks = async () => {
    try {
      const result = await api.get('/tasks', {
        params: { orgId, status: 'in_progress', page: 1, pageSize: 20 },
      })
      setTasks(result.list || [])
      if (result.list && result.list.length > 0) {
        setSelectedTask(result.list[0].id)
      }
    } catch (e) {
      console.error('Failed to load tasks:', e)
    } finally {
      setLoading(false)
    }
  }

  const loadCheckins = async () => {
    try {
      const result = await api.get('/checkin', {
        params: { taskId: selectedTask, page: 1, pageSize: 50 },
      })
      setCheckins(result.list || [])
    } catch (e) {
      console.error('Failed to load checkins:', e)
    }
  }

  const generateQRCode = async () => {
    if (!selectedTask) return
    try {
      const qr = await api.post('/checkin/qrcode', {
        taskId: selectedTask,
        orgId,
      })
      setQRCode(qr)
      setQrRefreshTimer(30)
    } catch (e) {
      console.error('Failed to generate QR code:', e)
    }
  }

  const handleApproveMakeup = async (checkinId: string) => {
    try {
      await api.put(`/checkin/makeup/${checkinId}/approve`, { approvedBy: 'admin' })
      alert('补签已通过')
      loadCheckins()
    } catch (e: any) {
      alert(e.message || '操作失败')
    }
  }

  const handleRejectMakeup = async (checkinId: string) => {
    const reason = prompt('请输入拒绝原因：')
    if (!reason) return
    try {
      await api.put(`/checkin/makeup/${checkinId}/reject`, { rejectReason: reason })
      alert('补签已拒绝')
      loadCheckins()
    } catch (e: any) {
      alert(e.message || '操作失败')
    }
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

  const pendingMakeupCount = checkins.filter((c) => c.isMakeup && c.status === 'pending').length

  return (
    <div className="checkin-manage-page">
      <div className="page-header">
        <div className="page-header-left">
          <h1>签到管理</h1>
          <p>管理任务签到和生成签到二维码</p>
        </div>
      </div>

      <div className="checkin-layout">
        <div className="checkin-main">
          <div className="card">
            <div className="card-header" style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
              <h3 className="card-title">签到记录</h3>
              <select
                className="task-select"
                value={selectedTask}
                onChange={(e) => setSelectedTask(e.target.value)}
              >
                {tasks.map((task) => (
                  <option key={task.id} value={task.id}>
                    {task.title}
                  </option>
                ))}
                {tasks.length === 0 && (
                  <option value="">暂无进行中的任务</option>
                )}
              </select>
            </div>

            {loading ? (
              <div className="empty-state"><p>加载中...</p></div>
            ) : checkins.length === 0 ? (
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
                    <th>时长</th>
                    <th>类型</th>
                    <th>操作</th>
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
                            <span>{record.volunteerName}</span>
                          </div>
                        </td>
                        <td>
                          <span className={`tag ${status.class}`}>{status.text}</span>
                        </td>
                        <td style={{ fontSize: 12 }}>
                          {record.checkinTime ? new Date(record.checkinTime).toLocaleTimeString('zh-CN') : '-'}
                        </td>
                        <td style={{ fontSize: 12 }}>
                          {record.checkoutTime ? new Date(record.checkoutTime).toLocaleTimeString('zh-CN') : '-'}
                        </td>
                        <td>{record.actualDuration > 0 ? record.actualDuration + '分钟' : '-'}</td>
                        <td>
                          {record.isMakeup ? (
                            <span className="tag tag-warning">补签</span>
                          ) : (
                            <span className="tag tag-success">正常</span>
                          )}
                        </td>
                        <td>
                          {record.isMakeup && record.status === 'pending' && (
                            <div className="action-buttons">
                              <button
                                className="btn btn-primary btn-sm"
                                onClick={() => handleApproveMakeup(record.id)}
                              >
                                通过
                              </button>
                              <button
                                className="btn btn-outline btn-sm"
                                onClick={() => handleRejectMakeup(record.id)}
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

            {pendingMakeupCount > 0 && (
              <div className="makeup-notice">
                ⚠️ 有 {pendingMakeupCount} 条补签申请待审核
              </div>
            )}
          </div>
        </div>

        <div className="checkin-sidebar">
          <div className="card qr-card">
            <h3 className="card-title" style={{ marginBottom: 16 }}>签到二维码</h3>
            <p className="qr-tip" style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 16 }}>
              让志愿者使用手机扫描二维码完成签到
            </p>

            {qrCode ? (
              <div className="qr-display">
                <div className="qr-placeholder">
                  <div className="qr-icon">📱</div>
                  <p style={{ fontSize: 11, color: 'var(--text-light)', marginTop: 8 }}>
                    二维码Token: {qrCode.token.slice(0, 12)}...
                  </p>
                </div>
                <div className="qr-countdown">
                  <span className="countdown-value">{qrRefreshTimer}</span>
                  <span className="countdown-label">秒后刷新</span>
                </div>
              </div>
            ) : (
              <div className="qr-empty">
                <p>选择任务后生成签到二维码</p>
                <button
                  className="btn btn-primary btn-block"
                  onClick={generateQRCode}
                  disabled={!selectedTask}
                >
                  生成二维码
                </button>
              </div>
            )}

            <div className="anti-cheat-tips">
              <h4>🔒 防作弊说明</h4>
              <ul>
                <li>二维码每30秒自动刷新</li>
                <li>需在任务地点500米内签到</li>
                <li>同一设备不能多人签到</li>
                <li>签到有时间窗口限制</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .checkin-layout {
          display: grid;
          grid-template-columns: 1fr 320px;
          gap: 20px;
        }
        .task-select {
          padding: 8px 12px;
          border: 1px solid var(--border);
          border-radius: var(--radius-sm);
          font-size: 13px;
          background: white;
          min-width: 200px;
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
        .action-buttons {
          display: flex;
          gap: 6px;
        }
        .makeup-notice {
          padding: 12px 20px;
          background: rgba(253, 203, 110, 0.1);
          color: #E17055;
          font-size: 13px;
          border-top: 1px solid var(--border);
        }
        .qr-card {
          padding: 20px;
          position: sticky;
          top: 24px;
        }
        .qr-display {
          text-align: center;
        }
        .qr-placeholder {
          width: 100%;
          aspect-ratio: 1;
          background: var(--bg);
          border-radius: var(--radius-md);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          margin-bottom: 16px;
          border: 2px dashed var(--border);
        }
        .qr-icon {
          font-size: 64px;
        }
        .qr-countdown {
          display: flex;
          align-items: baseline;
          justify-content: center;
          gap: 4px;
        }
        .countdown-value {
          font-size: 32px;
          font-weight: 700;
          color: var(--primary);
        }
        .countdown-label {
          font-size: 12px;
          color: var(--text-secondary);
        }
        .qr-empty {
          text-align: center;
          padding: 20px 0;
        }
        .qr-empty p {
          color: var(--text-secondary);
          margin-bottom: 16px;
          font-size: 13px;
        }
        .anti-cheat-tips {
          margin-top: 20px;
          padding: 16px;
          background: rgba(46, 196, 182, 0.05);
          border-radius: var(--radius-sm);
        }
        .anti-cheat-tips h4 {
          font-size: 13px;
          font-weight: 600;
          margin-bottom: 10px;
          color: var(--primary-dark);
        }
        .anti-cheat-tips ul {
          list-style: none;
          padding: 0;
        }
        .anti-cheat-tips li {
          font-size: 12px;
          color: var(--text-secondary);
          padding: 4px 0;
          padding-left: 16px;
          position: relative;
        }
        .anti-cheat-tips li::before {
          content: '✓';
          position: absolute;
          left: 0;
          color: var(--primary);
          font-weight: 700;
          font-size: 11px;
        }
        @media (max-width: 900px) {
          .checkin-layout {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  )
}
