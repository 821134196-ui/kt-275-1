import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import { Badge } from '../types'
import { useUser } from '../context/UserContext'
import '../styles/badge.css'

export default function BadgePage() {
  const navigate = useNavigate()
  const { userId } = useUser()
  const [allBadges, setAllBadges] = useState<Badge[]>([])
  const [earnedBadges, setEarnedBadges] = useState<(Badge & { earnedAt: string })[]>([])
  const [activeTab, setActiveTab] = useState('all')

  useEffect(() => {
    loadBadges()
  }, [])

  const loadBadges = async () => {
    try {
      const [all, earned] = await Promise.all([
        api.get('/incentive/badges'),
        api.get(`/incentive/volunteer/${userId}/badges`),
      ])
      setAllBadges(all || [])
      setEarnedBadges(earned || [])
    } catch (e) {
      console.error('Failed to load badges:', e)
    }
  }

  const isEarned = (badgeId: string) => {
    return earnedBadges.some((b) => b.id === badgeId)
  }

  const getEarnedInfo = (badgeId: string) => {
    return earnedBadges.find((b) => b.id === badgeId)
  }

  const displayBadges = activeTab === 'all'
    ? allBadges
    : allBadges.filter((b) => isEarned(b.id))

  return (
    <div className="badge-page">
      <div className="page-header">
        <button className="back-btn" onClick={() => navigate(-1)}>← 返回</button>
        <h1>我的勋章</h1>
        <p>每一枚勋章都是爱的见证</p>
      </div>

      <div className="container">
        <div className="badge-summary card">
          <div className="summary-icon">🏅</div>
          <div className="summary-info">
            <div className="summary-count">
              {earnedBadges.length} <span>/ {allBadges.length}</span>
            </div>
            <div className="summary-label">已获得勋章</div>
          </div>
        </div>

        <div className="badge-tabs">
          <button
            className={`badge-tab ${activeTab === 'all' ? 'active' : ''}`}
            onClick={() => setActiveTab('all')}
          >
            全部勋章
          </button>
          <button
            className={`badge-tab ${activeTab === 'earned' ? 'active' : ''}`}
            onClick={() => setActiveTab('earned')}
          >
            已获得
          </button>
        </div>

        <div className="badge-grid">
          {displayBadges.map((badge) => {
            const earned = isEarned(badge.id)
            const earnedInfo = getEarnedInfo(badge.id)
            return (
              <div key={badge.id} className={`badge-card ${earned ? 'earned' : 'locked'}`}>
                <div className="badge-icon">{badge.icon}</div>
                <div className="badge-name">{badge.name}</div>
                <div className="badge-desc">{badge.description}</div>
                {earned ? (
                  <div className="badge-earned-date">
                    获得于 {new Date(earnedInfo!.earnedAt).toLocaleDateString('zh-CN')}
                  </div>
                ) : (
                  <div className="badge-progress">
                    未解锁
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
