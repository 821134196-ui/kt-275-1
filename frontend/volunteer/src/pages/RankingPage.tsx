import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import { RankingItem } from '../types'
import '../styles/ranking.css'

export default function RankingPage() {
  const navigate = useNavigate()
  const [ranking, setRanking] = useState<RankingItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadRanking()
  }, [])

  const loadRanking = async () => {
    try {
      const data = await api.get('/incentive/ranking', { params: { limit: 50 } })
      setRanking(data || [])
    } catch (e) {
      console.error('Failed to load ranking:', e)
    } finally {
      setLoading(false)
    }
  }

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    if (hours > 0) {
      return `${hours}小时${mins > 0 ? mins + '分' : ''}`
    }
    return `${mins}分钟`
  }

  const getRankStyle = (rank: number) => {
    if (rank === 1) return 'rank-gold'
    if (rank === 2) return 'rank-silver'
    if (rank === 3) return 'rank-bronze'
    return ''
  }

  const getRankIcon = (rank: number) => {
    if (rank === 1) return '🥇'
    if (rank === 2) return '🥈'
    if (rank === 3) return '🥉'
    return null
  }

  return (
    <div className="ranking-page">
      <div className="page-header">
        <button className="back-btn" onClick={() => navigate(-1)}>← 返回</button>
        <h1>志愿之星</h1>
        <p>用爱心点亮城市</p>
      </div>

      <div className="container">
        <div className="ranking-podium">
          {ranking.slice(0, 3).map((item, index) => {
            const positions = [1, 0, 2]
            const pos = positions[index]
            return (
              <div key={item.volunteerId} className={`podium-item podium-${pos + 1}`}>
                <div className="podium-rank">{getRankIcon(item.rank)}</div>
                <img src={item.avatar} alt="" className="podium-avatar" />
                <div className="podium-name">{item.volunteerName}</div>
                <div className="podium-duration">{formatDuration(item.totalDuration)}</div>
              </div>
            )
          })}
        </div>

        <div className="ranking-list card">
          {ranking.slice(3).map((item) => (
            <div key={item.volunteerId} className="ranking-row">
              <div className={`ranking-num ${getRankStyle(item.rank)}`}>
                {item.rank}
              </div>
              <img src={item.avatar} alt="" className="ranking-avatar" />
              <div className="ranking-info">
                <div className="ranking-name">{item.volunteerName}</div>
                <div className="ranking-tasks">{item.taskCount} 次任务</div>
              </div>
              <div className="ranking-duration">
                {formatDuration(item.totalDuration)}
              </div>
            </div>
          ))}
          {ranking.length <= 3 && (
            <div className="empty-state">
              <div className="empty-state-icon">🏆</div>
              <p>暂无更多排名数据</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
