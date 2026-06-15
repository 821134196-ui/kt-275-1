interface TaskCardProps {
  task: {
    id: string
    title: string
    orgName: string
    location: { address: string }
    startTime: string
    skillTags: string[]
    maxVolunteers: number
    currentVolunteers: number
    estimatedDuration: number
    priority: string
    status: string
  }
  onClick?: () => void
}

export default function TaskCard({ task, onClick }: TaskCardProps) {
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return `${date.getMonth() + 1}月${date.getDate()}日 ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
  }

  const progress = (task.currentVolunteers / task.maxVolunteers) * 100
  const isFull = task.currentVolunteers >= task.maxVolunteers

  return (
    <div className="task-card card" onClick={onClick}>
      <div className="task-card-header">
        <h3 className="task-card-title">{task.title}</h3>
        {task.priority === 'urgent' && (
          <span className="badge-urgent">紧急招募</span>
        )}
      </div>
      <div className="task-card-org">{task.orgName}</div>
      <div className="task-card-info">
        <span className="info-item">
          <span className="info-icon">📍</span>
          {task.location.address}
        </span>
        <span className="info-item">
          <span className="info-icon">⏰</span>
          {formatDate(task.startTime)}
        </span>
        <span className="info-item">
          <span className="info-icon">⏱️</span>
          约 {Math.round(task.estimatedDuration / 60)} 小时
        </span>
      </div>
      <div className="task-card-tags">
        {task.skillTags.slice(0, 3).map((tag) => (
          <span key={tag} className="tag tag-secondary">{tag}</span>
        ))}
      </div>
      <div className="task-card-progress">
        <div className="progress-info">
          <span>报名进度</span>
          <span className={isFull ? 'full' : ''}>
            {task.currentVolunteers}/{task.maxVolunteers}人
          </span>
        </div>
        <div className="progress-bar">
          <div
            className="progress-fill"
            style={{ width: `${Math.min(progress, 100)}%` }}
          />
        </div>
      </div>
      <style>{`
        .task-card {
          padding: 20px;
          cursor: pointer;
          margin-bottom: 16px;
        }
        .task-card-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 8px;
          gap: 12px;
        }
        .task-card-title {
          font-size: 17px;
          font-weight: 700;
          color: var(--text-primary);
          line-height: 1.4;
          flex: 1;
        }
        .task-card-org {
          color: var(--text-secondary);
          font-size: 13px;
          margin-bottom: 12px;
        }
        .task-card-info {
          display: flex;
          flex-wrap: wrap;
          gap: 16px;
          margin-bottom: 14px;
          font-size: 13px;
          color: var(--text-secondary);
        }
        .info-item {
          display: flex;
          align-items: center;
          gap: 4px;
        }
        .info-icon {
          font-size: 14px;
        }
        .task-card-tags {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-bottom: 14px;
        }
        .task-card-progress {
          margin-top: 4px;
        }
        .progress-info {
          display: flex;
          justify-content: space-between;
          font-size: 12px;
          color: var(--text-secondary);
          margin-bottom: 6px;
        }
        .progress-info .full {
          color: var(--danger);
          font-weight: 600;
        }
        .progress-bar {
          height: 6px;
          background: var(--border);
          border-radius: 3px;
          overflow: hidden;
        }
        .progress-fill {
          height: 100%;
          background: var(--gradient-primary);
          border-radius: 3px;
          transition: width 0.3s ease;
        }
      `}</style>
    </div>
  )
}
