import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'

interface TaskCreatePageProps {
  orgId: string
}

const skillOptions = [
  '陪伴', '沟通', '教育', '辅导', '医疗', '急救',
  '驾驶', '翻译', '设计', '编程', 'IT支持', '新媒体运营',
  '环保', '体力劳动', '爱心', '动物保护', '文化传播', '书法',
]

export default function TaskCreatePage({ orgId }: TaskCreatePageProps) {
  const navigate = useNavigate()
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    address: '',
    latitude: 39.92,
    longitude: 116.46,
    startTime: '',
    endTime: '',
    skillTags: [] as string[],
    maxVolunteers: 10,
    estimatedDuration: 120,
    priority: 'normal',
    cycle: 'none',
  })
  const [submitting, setSubmitting] = useState(false)

  const handleChange = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const toggleSkill = (skill: string) => {
    setFormData((prev) => ({
      ...prev,
      skillTags: prev.skillTags.includes(skill)
        ? prev.skillTags.filter((s) => s !== skill)
        : [...prev.skillTags, skill],
    }))
  }

  const handleSubmit = async () => {
    if (!formData.title.trim()) {
      alert('请输入任务名称')
      return
    }
    if (!formData.startTime || !formData.endTime) {
      alert('请选择任务时间')
      return
    }
    if (!formData.address.trim()) {
      alert('请输入服务地点')
      return
    }
    if (formData.skillTags.length === 0) {
      alert('请至少选择一个技能标签')
      return
    }

    setSubmitting(true)
    try {
      await api.post('/tasks', {
        orgId,
        orgName: '阳光公益基金会',
        title: formData.title,
        description: formData.description,
        location: {
          address: formData.address,
          latitude: formData.latitude,
          longitude: formData.longitude,
        },
        startTime: new Date(formData.startTime).toISOString(),
        endTime: new Date(formData.endTime).toISOString(),
        skillTags: formData.skillTags,
        maxVolunteers: formData.maxVolunteers,
        estimatedDuration: formData.estimatedDuration,
        priority: formData.priority,
        cycle: formData.cycle,
      })
      alert('任务发布成功！')
      navigate('/tasks')
    } catch (e: any) {
      alert(e.message || '发布失败')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="task-create-page">
      <div className="page-header">
        <div className="page-header-left">
          <h1>发布任务</h1>
          <p>创建一个新的志愿服务任务</p>
        </div>
      </div>

      <div className="create-form card">
        <div className="form-row">
          <div className="form-item" style={{ flex: 2 }}>
            <label className="form-label">任务名称 *</label>
            <input
              type="text"
              className="form-input"
              placeholder="请输入任务名称"
              value={formData.title}
              onChange={(e) => handleChange('title', e.target.value)}
            />
          </div>
          <div className="form-item" style={{ flex: 1 }}>
            <label className="form-label">任务优先级</label>
            <select
              className="form-select"
              value={formData.priority}
              onChange={(e) => handleChange('priority', e.target.value)}
            >
              <option value="normal">普通任务</option>
              <option value="urgent">紧急招募</option>
            </select>
          </div>
        </div>

        <div className="form-row">
          <div className="form-item">
            <label className="form-label">开始时间 *</label>
            <input
              type="datetime-local"
              className="form-input"
              value={formData.startTime}
              onChange={(e) => handleChange('startTime', e.target.value)}
            />
          </div>
          <div className="form-item">
            <label className="form-label">结束时间 *</label>
            <input
              type="datetime-local"
              className="form-input"
              value={formData.endTime}
              onChange={(e) => handleChange('endTime', e.target.value)}
            />
          </div>
        </div>

        <div className="form-item">
          <label className="form-label">服务地点 *</label>
          <input
            type="text"
            className="form-input"
            placeholder="请输入详细地址"
            value={formData.address}
            onChange={(e) => handleChange('address', e.target.value)}
          />
          <div className="coord-inputs">
            <input
              type="number"
              step="0.0001"
              className="form-input"
              placeholder="纬度"
              value={formData.latitude}
              onChange={(e) => handleChange('latitude', parseFloat(e.target.value))}
            />
            <input
              type="number"
              step="0.0001"
              className="form-input"
              placeholder="经度"
              value={formData.longitude}
              onChange={(e) => handleChange('longitude', parseFloat(e.target.value))}
            />
          </div>
        </div>

        <div className="form-row">
          <div className="form-item">
            <label className="form-label">招募人数</label>
            <input
              type="number"
              className="form-input"
              min="1"
              value={formData.maxVolunteers}
              onChange={(e) => handleChange('maxVolunteers', parseInt(e.target.value) || 1)}
            />
          </div>
          <div className="form-item">
            <label className="form-label">预计时长（分钟）</label>
            <input
              type="number"
              className="form-input"
              min="1"
              value={formData.estimatedDuration}
              onChange={(e) => handleChange('estimatedDuration', parseInt(e.target.value) || 60)}
            />
          </div>
          <div className="form-item">
            <label className="form-label">周期类型</label>
            <select
              className="form-select"
              value={formData.cycle}
              onChange={(e) => handleChange('cycle', e.target.value)}
            >
              <option value="none">单次任务</option>
              <option value="daily">每日</option>
              <option value="weekly">每周</option>
              <option value="monthly">每月</option>
            </select>
          </div>
        </div>

        <div className="form-item">
          <label className="form-label">技能标签 *</label>
          <div className="skill-selector">
            {skillOptions.map((skill) => (
              <button
                key={skill}
                className={`skill-tag ${formData.skillTags.includes(skill) ? 'selected' : ''}`}
                onClick={() => toggleSkill(skill)}
                type="button"
              >
                {skill}
              </button>
            ))}
          </div>
        </div>

        <div className="form-item">
          <label className="form-label">任务详情</label>
          <textarea
            className="form-textarea"
            rows={6}
            placeholder="请详细描述任务内容、要求、注意事项等..."
            value={formData.description}
            onChange={(e) => handleChange('description', e.target.value)}
          />
        </div>

        <div className="form-actions">
          <button
            className="btn btn-outline"
            onClick={() => navigate(-1)}
          >
            取消
          </button>
          <button
            className="btn btn-accent"
            onClick={handleSubmit}
            disabled={submitting}
          >
            {submitting ? '发布中...' : '发布任务'}
          </button>
        </div>
      </div>

      <style>{`
        .create-form {
          padding: 28px;
          max-width: 800px;
        }
        .form-row {
          display: flex;
          gap: 20px;
        }
        .form-row .form-item {
          flex: 1;
        }
        .coord-inputs {
          display: flex;
          gap: 12px;
          margin-top: 8px;
        }
        .coord-inputs .form-input {
          flex: 1;
        }
        .skill-selector {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
        }
        .skill-tag {
          padding: 8px 16px;
          border: 1px solid var(--border);
          border-radius: 20px;
          font-size: 13px;
          color: var(--text-secondary);
          background: white;
          transition: all 0.2s ease;
        }
        .skill-tag.selected {
          background: rgba(46, 196, 182, 0.1);
          color: var(--primary-dark);
          border-color: var(--primary);
        }
        .form-actions {
          display: flex;
          justify-content: flex-end;
          gap: 12px;
          margin-top: 32px;
          padding-top: 20px;
          border-top: 1px solid var(--border);
        }
      `}</style>
    </div>
  )
}
