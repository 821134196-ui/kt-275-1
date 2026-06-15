import { useNavigate } from 'react-router-dom'
import { useUser } from '../context/UserContext'
import '../styles/profile.css'

export default function ProfilePage() {
  const navigate = useNavigate()
  const { currentUser, durationSummary, pointSummary, loading } = useUser()

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    if (hours > 0) {
      return `${hours}小时${mins > 0 ? mins + '分钟' : ''}`
    }
    return `${mins}分钟`
  }

  const menuItems = [
    { icon: '⏱️', label: '时长记录', path: '/duration' },
    { icon: '🏅', label: '我的勋章', path: '/badges' },
    { icon: '🏆', label: '志愿之星', path: '/ranking' },
    { icon: '🎁', label: '积分兑换', path: '/exchange' },
    { icon: '📜', label: '时长证明', path: '/certificate' },
    { icon: '⚙️', label: '设置', path: '/settings' },
  ]

  return (
    <div className="profile-page">
      <div className="profile-header">
        <div className="profile-bg"></div>
        <div className="profile-content">
          <div className="avatar-section">
            <img
              src={currentUser?.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=default'}
              alt="头像"
              className="profile-avatar"
            />
            <div className="profile-info">
              <h2 className="profile-name">{currentUser?.name || '加载中...'}</h2>
              <div className="profile-badges">
                <span className="tag tag-primary">信用分 {currentUser?.creditScore || 0}</span>
                <span className="tag tag-secondary">
                  {currentUser?.joinDate ? new Date(currentUser.joinDate).getFullYear() + '年加入' : ''}
                </span>
              </div>
            </div>
          </div>

          <div className="profile-stats">
            <div className="profile-stat">
              <div className="stat-num">{durationSummary?.taskCount || 0}</div>
              <div className="stat-label">参与任务</div>
            </div>
            <div className="profile-stat">
              <div className="stat-num">{formatDuration(durationSummary?.confirmedDuration || 0)}</div>
              <div className="stat-label">服务时长</div>
            </div>
            <div className="profile-stat">
              <div className="stat-num">{pointSummary?.totalPoints || 0}</div>
              <div className="stat-label">积分</div>
            </div>
          </div>
        </div>
      </div>

      <div className="container">
        <div className="profile-section card">
          <h3 className="section-title">技能标签</h3>
          <div className="skill-tags">
            {currentUser?.skills.map((skill) => (
              <span key={skill} className="tag tag-secondary">{skill}</span>
            ))}
          </div>
        </div>

        <div className="profile-section card">
          <h3 className="section-title">服务领域</h3>
          <div className="skill-tags">
            {currentUser?.serviceAreas.map((area) => (
              <span key={area} className="tag tag-primary">{area}</span>
            ))}
          </div>
        </div>

        <div className="profile-section card">
          <h3 className="section-title">个人简介</h3>
          <p className="bio-text">{currentUser?.bio || '暂无简介'}</p>
        </div>

        <div className="menu-list card">
          {menuItems.map((item) => (
            <div
              key={item.path}
              className="menu-item"
              onClick={() => navigate(item.path)}
            >
              <span className="menu-icon">{item.icon}</span>
              <span className="menu-label">{item.label}</span>
              <span className="menu-arrow">›</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
