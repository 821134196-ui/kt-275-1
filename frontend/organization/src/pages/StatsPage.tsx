import { useState, useEffect } from 'react'
import api from '../services/api'
import { OrgStats } from '../types'

interface StatsPageProps {
  orgId: string
}

export default function StatsPage({ orgId }: StatsPageProps) {
  const [stats, setStats] = useState<OrgStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadStats()
  }, [orgId])

  const loadStats = async () => {
    try {
      const data = await api.get(`/stats/organization/${orgId}`)
      setStats(data)
    } catch (e) {
      console.error('Failed to load stats:', e)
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

  const statCards = stats ? [
    {
      label: '总任务数',
      value: stats.totalTasks,
      icon: '📋',
      color: 'primary',
    },
    {
      label: '服务总人次',
      value: stats.totalServicePeople,
      icon: '👥',
      color: 'accent',
    },
    {
      label: '总服务时长',
      value: formatDuration(stats.totalServiceDuration),
      icon: '⏱️',
      color: 'success',
    },
    {
      label: '活跃志愿者',
      value: stats.activeVolunteers,
      icon: '🔥',
      color: 'warning',
    },
  ] : []

  const maxDuration = stats?.monthlyStats.reduce((max, m) => Math.max(max, m.duration), 0) || 1

  return (
    <div className="stats-page">
      <div className="page-header">
        <div className="page-header-left">
          <h1>统计报表</h1>
          <p>查看组织志愿服务数据统计与分析</p>
        </div>
      </div>

      <div className="stats-grid">
        {statCards.map((card, index) => (
          <div key={index} className={`stat-card ${card.color}`}>
            <div className="stat-icon">{card.icon}</div>
            <div>
              <div className="stat-value">{card.value}</div>
              <div className="stat-label">{card.label}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="chart-section card">
        <h3 className="section-title">📊 月度服务趋势</h3>
        {stats && stats.monthlyStats.length > 0 ? (
          <div className="monthly-chart-large">
            {stats.monthlyStats.slice(0, 12).reverse().map((month) => (
              <div key={month.month} className="chart-bar-container">
                <div className="chart-bar-group">
                  <div
                    className="chart-bar duration-bar"
                    style={{ height: `${(month.duration / maxDuration) * 100}%` }}
                    title={`时长: ${formatDuration(month.duration)}`}
                  />
                </div>
                <div className="chart-labels">
                  <div className="chart-month">{month.month.slice(5)}</div>
                  <div className="chart-task-count">{month.taskCount}个任务</div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <p>暂无月度数据</p>
          </div>
        )}
      </div>

      <div className="stats-row">
        <div className="card stat-detail">
          <h3 className="section-title">📈 活跃度分析</h3>
          <div className="active-stats">
            <div className="active-stat-item">
              <div className="active-stat-value">{stats?.totalVolunteers || 0}</div>
              <div className="active-stat-label">累计志愿者数</div>
            </div>
            <div className="active-stat-item">
              <div className="active-stat-value">{stats?.activeVolunteers || 0}</div>
              <div className="active-stat-label">近30天活跃</div>
            </div>
            <div className="active-stat-item">
              <div className="active-stat-value">
                {stats?.totalVolunteers
                  ? Math.round((stats.activeVolunteers / stats.totalVolunteers) * 100)
                  : 0}%
              </div>
              <div className="active-stat-label">活跃率</div>
            </div>
          </div>
        </div>

        <div className="card stat-detail">
          <h3 className="section-title">🎯 效率指标</h3>
          <div className="efficiency-stats">
            <div className="eff-item">
              <span className="eff-label">平均每任务时长</span>
              <span className="eff-value">
                {stats && stats.totalTasks > 0
                  ? formatDuration(Math.round(stats.totalServiceDuration / stats.totalTasks))
                  : '-'}
              </span>
            </div>
            <div className="eff-item">
              <span className="eff-label">平均每任务人次</span>
              <span className="eff-value">
                {stats && stats.totalTasks > 0
                  ? Math.round(stats.totalServicePeople / stats.totalTasks)
                  : 0}
              </span>
            </div>
            <div className="eff-item">
              <span className="eff-label">人均服务时长</span>
              <span className="eff-value">
                {stats && stats.totalVolunteers > 0
                  ? formatDuration(Math.round(stats.totalServiceDuration / stats.totalVolunteers))
                  : '-'}
              </span>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .stats-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 20px;
          margin-bottom: 24px;
        }
        .stat-card {
          background: white;
          border-radius: var(--radius-md);
          padding: 24px;
          display: flex;
          align-items: center;
          gap: 16px;
          box-shadow: var(--shadow-sm);
        }
        .stat-card.primary .stat-icon {
          background: rgba(46, 196, 182, 0.1);
          color: var(--primary-dark);
        }
        .stat-card.accent .stat-icon {
          background: rgba(255, 107, 53, 0.1);
          color: var(--accent);
        }
        .stat-card.success .stat-icon {
          background: rgba(0, 184, 148, 0.1);
          color: var(--success);
        }
        .stat-card.warning .stat-icon {
          background: rgba(253, 203, 110, 0.2);
          color: #E17055;
        }
        .stat-icon {
          width: 52px;
          height: 52px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 26px;
        }
        .stat-value {
          font-size: 24px;
          font-weight: 700;
          color: var(--text-primary);
          margin-bottom: 4px;
        }
        .stat-label {
          font-size: 13px;
          color: var(--text-secondary);
        }
        .chart-section {
          padding: 24px;
          margin-bottom: 24px;
        }
        .section-title {
          font-size: 16px;
          font-weight: 600;
          margin-bottom: 20px;
        }
        .monthly-chart-large {
          display: flex;
          align-items: flex-end;
          gap: 20px;
          height: 280px;
          padding: 10px 0;
        }
        .chart-bar-container {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
          height: 100%;
        }
        .chart-bar-group {
          flex: 1;
          width: 100%;
          max-width: 50px;
          display: flex;
          align-items: flex-end;
        }
        .duration-bar {
          width: 100%;
          background: linear-gradient(180deg, var(--primary) 0%, var(--primary-light) 100%);
          border-radius: 4px 4px 0 0;
          min-height: 4px;
          transition: height 0.3s ease;
        }
        .chart-labels {
          text-align: center;
        }
        .chart-month {
          font-size: 12px;
          font-weight: 500;
          color: var(--text-secondary);
        }
        .chart-task-count {
          font-size: 11px;
          color: var(--text-light);
          margin-top: 2px;
        }
        .stats-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 20px;
        }
        .stat-detail {
          padding: 24px;
        }
        .active-stats {
          display: flex;
          justify-content: space-around;
          text-align: center;
        }
        .active-stat-item {
          padding: 10px;
        }
        .active-stat-value {
          font-size: 28px;
          font-weight: 700;
          color: var(--primary-dark);
          margin-bottom: 4px;
        }
        .active-stat-label {
          font-size: 13px;
          color: var(--text-secondary);
        }
        .efficiency-stats {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        .eff-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 12px 0;
          border-bottom: 1px solid var(--border);
        }
        .eff-item:last-child {
          border-bottom: none;
        }
        .eff-label {
          font-size: 14px;
          color: var(--text-secondary);
        }
        .eff-value {
          font-size: 16px;
          font-weight: 600;
          color: var(--text-primary);
        }
        @media (max-width: 900px) {
          .stats-grid {
            grid-template-columns: repeat(2, 1fr);
          }
          .stats-row {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  )
}
