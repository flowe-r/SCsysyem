import store from '@/store';

const API_URL = 'http://localhost:8001'; // 直接连接到FastAPI后端
const REQUEST_TIMEOUT = 15000; // 请求超时时间 (15秒)

// 生成一个请求ID，用于跟踪请求
const generateRequestId = () => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
};

// 跟踪当前进行中的请求
const pendingRequests = new Map();

// 创建带有超时功能的fetch请求
const timeoutFetch = (url, options, timeout = REQUEST_TIMEOUT) => {
  return Promise.race([
    fetch(url, options),
    new Promise((_, reject) => 
      setTimeout(() => reject(new Error('请求超时')), timeout)
    )
  ]);
};

export default {
  async post(path, data, token = null) {
    const headers = {
      'Content-Type': 'application/json'
    };
    
    if (token) {
      headers['Authorization'] = token;
    }

    // 生成请求ID
    const requestId = generateRequestId();
    console.log(`[API][${requestId}] POST请求: ${path}`, data);
    
    try {
      // 记录请求
      pendingRequests.set(requestId, { path, method: 'POST', startTime: new Date() });
      
      const response = await timeoutFetch(`${API_URL}${path}`, {
        method: 'POST',
        headers,
        body: JSON.stringify(data),
        credentials: 'include' // 如果需要发送cookies
      });
      
      // 标记API连接状态为正常
      store.commit('setApiConnectionStatus', true);
      
      // 解析JSON响应
      const jsonResponse = await response.json();
      
      // 完成请求，移除记录
      pendingRequests.delete(requestId);
      
      console.log(`[API][${requestId}] 响应:`, jsonResponse);
      
      // 检查通用错误码
      if (jsonResponse.code === 0) {
        // 如果是token相关错误，可以在这里直接处理
        if (jsonResponse.message && typeof jsonResponse.message === 'string' && 
            (jsonResponse.message.includes('token') || jsonResponse.message.includes('认证') || 
             jsonResponse.message.includes('登录') || jsonResponse.message.includes('授权'))) {
          console.warn('API请求返回token错误，可能需要重新登录');
          // 存储最后的错误
          store.commit('setLastError', jsonResponse.message);
        }
      }
      
      return jsonResponse;
    } catch (error) {
      // 完成请求，移除记录
      pendingRequests.delete(requestId);
      
      console.error(`[API][${requestId}] 错误:`, error);
      
      // 检查是否是网络错误（离线状态）
      if (!navigator.onLine || error.name === 'TypeError') {
        // 标记API连接状态为断开
        store.commit('setApiConnectionStatus', false);
        store.commit('setLastError', '网络连接断开');
        return { code: 0, message: '网络连接断开，请检查您的网络' };
      }
      
      // 请求超时错误
      if (error.message === '请求超时') {
        store.commit('setLastError', '请求超时');
        return { code: 0, message: '请求超时，服务器响应时间过长' };
      }
      
      // 一般性错误
      store.commit('setLastError', error.message);
      return { code: 0, message: `请求错误: ${error.message}` };
    }
  },
  
  async get(path, token = null) {
    const headers = {};
    
    if (token) {
      headers['Authorization'] = token;
    }

    // 生成请求ID
    const requestId = generateRequestId();
    console.log(`[API][${requestId}] GET请求: ${path}`);
    
    try {
      // 记录请求
      pendingRequests.set(requestId, { path, method: 'GET', startTime: new Date() });
      
      const response = await timeoutFetch(`${API_URL}${path}`, {
        method: 'GET',
        headers,
        credentials: 'include' // 如果需要发送cookies
      });
      
      // 标记API连接状态为正常
      store.commit('setApiConnectionStatus', true);
      
      // 解析JSON响应
      const jsonResponse = await response.json();
      
      // 完成请求，移除记录
      pendingRequests.delete(requestId);
      
      console.log(`[API][${requestId}] 响应:`, jsonResponse);
      
      return jsonResponse;
    } catch (error) {
      // 完成请求，移除记录
      pendingRequests.delete(requestId);
      
      console.error(`[API][${requestId}] 错误:`, error);
      
      // 检查是否是网络错误（离线状态）
      if (!navigator.onLine || error.name === 'TypeError') {
        // 标记API连接状态为断开
        store.commit('setApiConnectionStatus', false);
        store.commit('setLastError', '网络连接断开');
        return { code: 0, message: '网络连接断开，请检查您的网络' };
      }
      
      // 请求超时错误
      if (error.message === '请求超时') {
        store.commit('setLastError', '请求超时');
        return { code: 0, message: '请求超时，服务器响应时间过长' };
      }
      
      // 一般性错误
      store.commit('setLastError', error.message);
      return { code: 0, message: `请求错误: ${error.message}` };
    }
  },
  
  // 取消所有进行中的请求（在用户登出时使用）
  cancelAllRequests() {
    console.log(`取消所有进行中的请求: ${pendingRequests.size}个`);
    pendingRequests.clear();
  },
  
  // 新增测试连接方法
  async testConnection() {
    try {
      const response = await timeoutFetch(`${API_URL}/`, {
        method: 'GET',
      }, 5000); // 缩短超时时间
      
      const connected = response.ok;
      store.commit('setApiConnectionStatus', connected);
      return { code: connected ? 1 : 0, message: connected ? '连接成功' : '连接失败' };
    } catch (error) {
      store.commit('setApiConnectionStatus', false);
      console.error('API连接测试失败:', error);
      return { code: 0, message: '无法连接到服务器' };
    }
  },
  
  // 新增获取时间方法
  async getTime() {
    try {
      const response = await this.post('/getTime');
      if (response.code === 1 && response.data && response.data.time) {
        // 保存系统时间到store
        store.commit('setSystemTime', response.data.time);
      }
      return response;
    } catch (error) {
      console.error('获取系统时间失败:', error);
      return { code: 0, message: '获取系统时间失败' };
    }
  }
}