import { NavLink, useLocation } from 'react-router-dom'
import { useState, useEffect } from 'react'
import api from '../services/api'
import { Organization } from '../types'

interface SidebarProps {
  orgId: string
}

const navItems = [
  { group: '工作台', items: [
    { path: '/dashboard', label: '数据概览', icon: '📊' },
  ]},
  { group: '任务管理', items: [
    { path: '/tasks', label: '任务列表', icon: '📋' },
    { path: '/tasks/create', label: '发布任务', icon: '➕' },
    { path: '/applications', label: '报名审核', icon: '✅' },
  ]},
  { group: '服务管理', items: [
    { path: '/checkin', label: '签到管理', icon: '📱' },
    { path: '/duration', label: '时长审核', icon: '⏱️' },
  ]},
  { group: '数据分析', items: [
    { path: '/stats', label: '统计报表', icon: '📈' },
  ]},
]

export default function Sidebar({ orgId }: SidebarProps) {
  const [org, setOrg] = useState<Organization | null>(null)
  const location = useLocation()

  useEffect(() => {
    loadOrgInfo()
  }, [orgId])

  const loadOrgInfo = async () => {
    try {
      const data = await api.get(`/profile/organizations/${orgId}`)
      setOrg(data)
    } catch (e) {
      console.error('Failed to load org info:', e)
    }
  }

  const isActive = (path: string) => {
    if (path === '/tasks') {
      return location.pathname.startsWith('/tasks') && location.pathname !== '/tasks/create'
    }
    return location.pathname === path
  }

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <span className="sidebar-logo-icon">🌍</span>
        <span className="sidebar-logo-text">志愿随行</span>
      </div>

      <nav className="sidebar-nav">
        {navItems.map((group) => (
          <div key={group.group}>
            <div className="nav-group-title">{group.group}</div>
            {group.items.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={`nav-item ${isActive(item.path) ? 'active' : ''}`}
              >
                <span className="nav-item-icon">{item.icon}</span>
                <span>{item.label}</span>
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="org-info">
          <div className="org-logo">{org?.logo || '🏢'}</div>
          <div>
            <div className="org-name">{org?.name || '加载中...'}</div>
            <div className="org-role">管理员</div>
          </div>
        </div>
      </div>
    </aside>
  )
}
