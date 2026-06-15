import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import { Task } from '../types'

interface TaskListPageProps {
  orgId: string
}

export default function TaskListPage({ orgId }: TaskListPageProps) {
  const navigate = useNavigate()
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('all')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const pageSize = 10

  useEffect(() => {
    loadTasks()
  }, [orgId, activeTab, page])

  const loadTasks = async () => {
    setLoading(true)
    try {
      const params: any = { orgId, page, pageSize }
      if (activeTab !== 'all') {
        params.status = activeTab
      }
      const result = await api.get('/tasks', { params })
      setTasks(result.list || [])
      setTotal(result.total || 0)
    } catch (e) {
      console.error('Failed to load tasks:', e)
    } finally {
      setLoading(false)
    }
  }

  const tabs = [
    { key: 'all', label: '全部' },
    { key: 'published', label: '招募中' },
    { key: 'in_progress', label: '进行中' },
    { key: 'completed', label: '已完成' },
    { key: 'cancelled', label: '已取消' },
  ]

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

  const handleCancelTask = async (taskId: string) => {
    if (!confirm('确定要取消该任务吗？')) return
    try {
      await api.post(`/tasks/${taskId}/cancel`)
      alert('任务已取消')
      loadTasks()
    } catch (e: any) {
      alert(e.message || '操作失败')
    }
  }

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return date.toLocaleString('zh-CN', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  return (
    <div className="task-list-page">
      <div className="page-header">
        <div className="page-header-left">
          <h1>任务列表</h1>
          <p>管理您组织发布的所有志愿服务任务</p>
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
        ) : (
          <table>
            <thead>
              <tr>
                <th>任务名称</th>
                <th>状态</th>
                <th>时间</th>
                <th>报名人数</th>
                <th>时长</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {tasks.map((task) => {
                const status = getStatusTag(task.status)
                return (
                  <tr key={task.id}>
                    <td>
                      <div className="task-name-cell">
                        {task.priority === 'urgent' && (
                          <span className="urgent-badge">紧急</span>
                        )}
                        <span
                          className="task-title-link"
                          onClick={() => navigate(`/tasks/${task.id}`)}
                        >
                          {task.title}
                        </span>
                      </div>
                    </td>
                    <td>
                      <span className={`tag ${status.class}`}>{status.text}</span>
                    </td>
                    <td style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                      {formatDate(task.startTime)}
                    </td>
                    <td>
                      <span className={task.currentVolunteers >= task.maxVolunteers ? 'text-danger' : ''}>
                        {task.currentVolunteers} / {task.maxVolunteers}
                      </span>
                    </td>
                    <td style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                      {Math.round(task.estimatedDuration / 60)}小时
                    </td>
                    <td>
                      <div className="action-buttons">
                        <button
                          className="btn btn-outline btn-sm"
                          onClick={() => navigate(`/tasks/${task.id}`)}
                        >
                          详情
                        </button>
                        {task.status !== 'completed' && task.status !== 'cancelled' && (
                          <button
                            className="btn btn-outline btn-sm text-danger"
                            onClick={() => handleCancelTask(task.id)}
                          >
                            取消
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}

        {tasks.length === 0 && !loading && (
          <div className="empty-state">
            <div className="empty-state-icon">📋</div>
            <p>暂无任务</p>
            <button
              className="btn btn-primary"
              style={{ marginTop: 16 }}
              onClick={() => navigate('/tasks/create')}
            >
              发布第一个任务
            </button>
          </div>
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
        .task-name-cell {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .task-title-link {
          color: var(--text-primary);
          cursor: pointer;
          font-weight: 500;
        }
        .task-title-link:hover {
          color: var(--primary);
        }
        .urgent-badge {
          background: var(--gradient-accent);
          color: white;
          padding: 2px 8px;
          border-radius: 4px;
          font-size: 11px;
          font-weight: 600;
        }
        .action-buttons {
          display: flex;
          gap: 8px;
        }
        .text-danger {
          color: var(--danger);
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
