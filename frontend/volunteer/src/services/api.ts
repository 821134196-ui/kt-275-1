import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
})

api.interceptors.response.use(
  (response) => {
    if (response.data.code === 0) {
      return response.data.data
    }
    return Promise.reject(response.data)
  },
  (error) => {
    return Promise.reject(error)
  }
)

export default api
