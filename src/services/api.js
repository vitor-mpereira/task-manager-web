import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json'
  }
})


// Interceptor para adicionar o token dinamicamente
api.interceptors.request.use(config => {
  const token = localStorage.getItem('auth')
  if (token && config.url !== '/login') {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(response => response, error => {
  const token = localStorage.getItem('auth')
  if (error.response?.status === 401 && token &&
      error.config?.headers?.Authorization === `Bearer ${token}`) {
    localStorage.removeItem('auth')
    window.location.assign('/login')
  }
  return Promise.reject(error)
})

export default api

export const logout = () => api.post('/logout')

export const login = async (credentials) => {
  const response = await api.post('/login', credentials)
  return response.data
}

export const getTasks = async () => {
  const response = await api.get('/tasks')
  return response.data
}

export const getTaskReport = async (from, to) => {
  const response = await api.get('/reports/tasks', { params: { from, to } })
  return response.data
}

export const createTask = async (task) => {
  const response = await api.post('/tasks', task)
  return response.data
}

export const updateTask = async (taskId, task) => {
  const response = await api.put(`/tasks/${taskId}`, task)
  return response.data
}

export const deleteTask = async (taskId) => {
  const response = await api.delete(`/tasks/${taskId}`)
  return response.data
}
