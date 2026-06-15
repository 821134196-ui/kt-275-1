import { NavLink, useNavigate } from 'react-router-dom'

const navItems = [
  { path: '/', label: '首页', icon: '🏠' },
  { path: '/my-tasks', label: '任务', icon: '📋' },
  { path: '/checkin', label: '签到', icon: '📱' },
  { path: '/profile', label: '我的', icon: '👤' },
]

export default function BottomNav() {
  const navigate = useNavigate()

  return (
    <nav className="bottom-nav">
      {navItems.map((item) => (
        <NavLink
          key={item.path}
          to={item.path}
          className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
        >
          <span className="nav-item-icon">{item.icon}</span>
          <span>{item.label}</span>
        </NavLink>
      ))}
    </nav>
  )
}
