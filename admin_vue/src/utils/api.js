import axios from 'axios'
import { ElMessage } from 'element-plus'

const baseURL = 'http://localhost:8001'

// 创建axios实例
const apiClient = axios.create({
  baseURL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// 请求拦截器
apiClient.interceptors.request.use(
  config => {
    return config
  },
  error => {
    return Promise.reject(error)
  }
)

// 响应拦截器
apiClient.interceptors.response.use(
  response => {
    return response.data
  },
  error => {
    console.error('API请求失败:', error)
    
    if (error.response) {
      ElMessage.error(`请求失败: ${error.response.status} - ${error.response.statusText}`)
    } else if (error.request) {
      ElMessage.error('网络请求超时，请检查网络连接')
    } else {
      ElMessage.error('请求配置错误')
    }
    
    return Promise.reject(error)
  }
)

const api = {
  // POST请求方法
  async post(url, data = {}, token = null) {
    try {
      const config = { url, method: 'POST', data }
      
      if (token) {
        config.headers = { Authorization: token }
      }
      
      return await apiClient(config)
    } catch (error) {
      return { code: 0, message: '网络请求失败' }
    }
  },

  // GET请求方法
  async get(url, params = {}, token = null) {
    try {
      const config = { url, method: 'GET', params }
      
      if (token) {
        config.headers = { Authorization: token }
      }
      
      return await apiClient(config)
    } catch (error) {
      return { code: 0, message: '网络请求失败' }
    }
  }
}

export default api