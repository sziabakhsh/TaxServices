import axios from 'axios'
import { authStorage } from '../../features/auth/auth.storage'

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ??
  'https://localhost:7226/api'

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use((config) => {
  // An expired token would only earn a 401: end the session now instead.
  if (authStorage.isExpired()) {
    authStorage.expire()
  }

  const token = authStorage.getToken()

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

api.interceptors.response.use(
  (response) => response,

  (error) => {
    // A request that carried a token and got 401: the session timed out.
    // Sign-in calls send no token, so a wrong password is not caught here.
    if (
      error.response?.status === 401 &&
      error.config?.headers?.Authorization
    ) {
      authStorage.expire()
    }

    return Promise.reject(error)
  }
)