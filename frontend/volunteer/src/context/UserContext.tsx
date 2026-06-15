import { useState, createContext, useContext, ReactNode, useEffect } from 'react'
import api from '../services/api'
import { VolunteerProfile, DurationSummary, PointSummary } from '../types'

interface UserContextType {
  currentUser: VolunteerProfile | null
  durationSummary: DurationSummary | null
  pointSummary: PointSummary | null
  loading: boolean
  refreshUser: () => Promise<void>
  userId: string
}

const UserContext = createContext<UserContextType | undefined>(undefined)

const MOCK_USER_ID = 'vol-001'

export function UserProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<VolunteerProfile | null>(null)
  const [durationSummary, setDurationSummary] = useState<DurationSummary | null>(null)
  const [pointSummary, setPointSummary] = useState<PointSummary | null>(null)
  const [loading, setLoading] = useState(true)

  const refreshUser = async () => {
    try {
      const [profile, duration, points] = await Promise.all([
        api.get(`/profile/volunteers/${MOCK_USER_ID}`),
        api.get(`/duration/volunteer/${MOCK_USER_ID}/summary`),
        api.get(`/incentive/points/${MOCK_USER_ID}/summary`),
      ])
      setCurrentUser(profile)
      setDurationSummary(duration)
      setPointSummary(points)
    } catch (e) {
      console.error('Failed to load user data:', e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    refreshUser()
  }, [])

  return (
    <UserContext.Provider value={{
      currentUser,
      durationSummary,
      pointSummary,
      loading,
      refreshUser,
      userId: MOCK_USER_ID,
    }}>
      {children}
    </UserContext.Provider>
  )
}

export function useUser() {
  const context = useContext(UserContext)
  if (!context) {
    throw new Error('useUser must be used within a UserProvider')
  }
  return context
}
