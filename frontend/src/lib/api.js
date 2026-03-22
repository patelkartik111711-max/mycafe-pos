import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 15000,
})

// Attach token from localStorage
api.interceptors.request.use(config => {
  const token = localStorage.getItem('cafe_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Handle 401 globally
api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('cafe_token')
      localStorage.removeItem('cafe_user')
      window.location.href = '/'
    }
    return Promise.reject(err)
  }
)

export default api
