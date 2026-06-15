import { useState, useEffect } from 'react'
import api from '../services/api'
import { useUser } from '../context/UserContext'
import { CheckinRecord } from '../types'
import '../styles/checkin.css'

export default function CheckinPage() {
  const { userId } = useUser()
  const [mode, setMode] = useState<'scan' | 'location'>('scan')
  const [taskId, setTaskId] = useState('')
  const [checkinRecord, setCheckinRecord] = useState<CheckinRecord | null>(null)
  const [location, setLocation] = useState<{ latitude: number; longitude: number } | null>(null)
  const [scanning, setScanning] = useState(false)
  const [checkinTime, setCheckinTime] = useState<Date | null>(null)
  const [elapsedTime, setElapsedTime] = useState('00:00:00')

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLocation({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          })
        },
        (err) => {
          console.warn('获取位置失败:', err)
          setLocation({ latitude: 39.92, longitude: 116.46 })
        }
      )
    }
    loadCurrentCheckin()
  }, [])

  useEffect(() => {
    if (checkinRecord && checkinRecord.status === 'checked_in') {
      const startTime = new Date(checkinRecord.checkinTime!).getTime()
      const timer = setInterval(() => {
        const now = Date.now()
        const diff = now - startTime
        const hours = Math.floor(diff / 3600000)
        const minutes = Math.floor((diff % 3600000) / 60000)
        const seconds = Math.floor((diff % 60000) / 1000)
        setElapsedTime(
          `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
        )
      }, 1000)
      return () => clearInterval(timer)
    }
  }, [checkinRecord])

  const loadCurrentCheckin = async () => {
    try {
      if (!taskId) return
      const record = await api.get(`/checkin/volunteer/${userId}/task/${taskId}`)
      if (record) {
        setCheckinRecord(record)
      }
    } catch (e) {
      console.error('Failed to load checkin:', e)
    }
  }

  const handleScanCheckin = () => {
    setScanning(true)
    setTimeout(() => {
      simulateQRCode()
      setScanning(false)
    }, 2000)
  }

  const simulateQRCode = async () => {
    try {
      const tasksResult = await api.get('/tasks', {
        params: { status: 'in_progress', page: 1, pageSize: 5 },
      })
      if (tasksResult.list && tasksResult.list.length > 0) {
        const task = tasksResult.list[0]
        const qrCode = await api.post('/checkin/qrcode', {
          taskId: task.id,
          orgId: task.orgId,
        })

        const result = await api.post('/checkin/scan', {
          token: qrCode.token,
          volunteerId: userId,
          volunteerName: '李明',
          location: {
            address: '模拟签到地点',
            latitude: location?.latitude || 39.92,
            longitude: location?.longitude || 116.46,
          },
          deviceFingerprint: 'web-device-mock-fingerprint',
        })
        setCheckinRecord(result)
        setTaskId(task.id)
        alert('签到成功！')
      } else {
        alert('暂无进行中的任务可签到')
      }
    } catch (e: any) {
      alert(e.message || '签到失败')
    }
  }

  const handleLocationCheckin = async () => {
    if (!taskId) {
      alert('请先选择任务')
      return
    }
    if (!location) {
      alert('正在获取位置信息，请稍候...')
      return
    }
    try {
      const result = await api.post('/checkin/location', {
        taskId,
        volunteerId: userId,
        volunteerName: '李明',
        location: {
          address: '当前位置',
          latitude: location.latitude,
          longitude: location.longitude,
        },
        deviceFingerprint: 'web-device-mock-fingerprint',
      })
      setCheckinRecord(result)
      alert('签到成功！')
    } catch (e: any) {
      alert(e.message || '签到失败')
    }
  }

  const handleCheckout = async () => {
    if (!checkinRecord) return
    try {
      const result = await api.post('/checkin/checkout', {
        taskId: checkinRecord.taskId,
        volunteerId: userId,
        location: {
          address: '签退位置',
          latitude: location?.latitude || 39.92,
          longitude: location?.longitude || 116.46,
        },
      })
      setCheckinRecord(result)
      alert(`签退成功！本次服务时长：${result.actualDuration}分钟`)

      await api.post(`/duration/credit-from-checkin/${result.id}`)
      alert('时长已自动计入您的账户')
    } catch (e: any) {
      alert(e.message || '签退失败')
    }
  }

  return (
    <div className="checkin-page">
      <div className="page-header">
        <h1>签到签退</h1>
        <p>记录每一次志愿服务</p>
      </div>

      <div className="container">
        {checkinRecord && checkinRecord.status === 'checked_in' ? (
          <div className="checkin-active card">
            <div className="checkin-active-icon">✅</div>
            <h2>服务进行中</h2>
            <div className="timer-display">{elapsedTime}</div>
            <p className="checkin-time">
              签到时间：{new Date(checkinRecord.checkinTime!).toLocaleString('zh-CN')}
            </p>
            <button className="btn btn-danger btn-block" onClick={handleCheckout}>
              签退
            </button>
            <style>{`
              .btn-danger {
                background: linear-gradient(135deg, #E17055 0%, #D63031 100%);
                color: white;
              }
            `}</style>
          </div>
        ) : checkinRecord && checkinRecord.status === 'checked_out' ? (
          <div className="checkin-completed card">
            <div className="checkin-active-icon">🎉</div>
            <h2>服务完成</h2>
            <div className="duration-display">
              本次服务时长
              <span className="duration-value">{checkinRecord.actualDuration}分钟</span>
            </div>
            <p className="checkin-time">
              {new Date(checkinRecord.checkinTime!).toLocaleTimeString('zh-CN')} - {new Date(checkinRecord.checkoutTime!).toLocaleTimeString('zh-CN')}
            </p>
          </div>
        ) : (
          <>
            <div className="mode-tabs">
              <button
                className={`mode-tab ${mode === 'scan' ? 'active' : ''}`}
                onClick={() => setMode('scan')}
              >
                📷 扫码签到
              </button>
              <button
                className={`mode-tab ${mode === 'location' ? 'active' : ''}`}
                onClick={() => setMode('location')}
              >
                📍 定位签到
              </button>
            </div>

            {mode === 'scan' ? (
              <div className="scan-section card">
                <div className="scan-area">
                  {scanning ? (
                    <div className="scanning-animation">
                      <div className="scan-line"></div>
                      <p>正在扫描二维码...</p>
                    </div>
                  ) : (
                    <div className="scan-placeholder">
                      <div className="qr-icon">📷</div>
                      <p>将二维码放入框内</p>
                    </div>
                  )}
                </div>
                <button
                  className="btn btn-primary btn-block"
                  onClick={handleScanCheckin}
                  disabled={scanning}
                >
                  {scanning ? '扫描中...' : '开始扫码签到'}
                </button>
                <p className="scan-tip">💡 提示：二维码30秒内有效，请在服务地点扫码</p>
              </div>
            ) : (
              <div className="location-section card">
                <div className="location-info">
                  <div className="location-icon">📍</div>
                  <div>
                    <div className="location-title">当前位置</div>
                    <div className="location-coord">
                      {location ? `${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}` : '获取中...'}
                    </div>
                  </div>
                </div>
                <div className="task-select">
                  <label>选择任务</label>
                  <select
                    value={taskId}
                    onChange={(e) => setTaskId(e.target.value)}
                    className="task-select-input"
                  >
                    <option value="">请选择要签到的任务</option>
                    <option value="mock-task-1">社区爱心助老探访活动</option>
                    <option value="mock-task-2">城市公园环保清洁行动</option>
                  </select>
                </div>
                <button
                  className="btn btn-primary btn-block"
                  onClick={handleLocationCheckin}
                  disabled={!taskId || !location}
                >
                  定位签到
                </button>
                <p className="scan-tip">💡 请确保您在任务地点500米范围内</p>
              </div>
            )}

            <div className="anti-cheat-info">
              <h3>🔒 防作弊说明</h3>
              <ul>
                <li>二维码每30秒刷新一次，截图无效</li>
                <li>签到需在任务地点500米范围内</li>
                <li>同一设备不能多人签到</li>
                <li>签到时间需在任务开始前后30分钟内</li>
              </ul>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
