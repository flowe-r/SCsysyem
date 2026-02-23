// 用于生成唯一的会话ID，用于区分不同的登录会话
const generateSessionId = () => {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 10);
};

export default {
  namespaced: true,
  state: {
    userId: null,
    username: '',
    token: null,
    car: null,
    capacity: 45.0,
    sessionId: null, // 用于追踪当前会话
    lastLoginTime: null,
    lastActivity: null,
    carState: '',
    chargeMode: '',
    chargeDegree: 0,
    queueNum: '',
    pileId: null,
    // 新增字段，用于更好地追踪用户状态
    loginIp: null,
    deviceInfo: null,
    tokenExpiry: null,
    isApiError: false,
    lastApiErrorTime: null,
    lastApiErrorMessage: ''
  },
  mutations: {
    setUser(state, payload) {
      console.log('设置用户信息', payload);
      
      state.userId = payload.userId;
      state.username = payload.username;
      state.token = payload.token;
      state.car = payload.car;
      state.capacity = payload.capacity || 45.0;
      state.lastLoginTime = new Date().toISOString();
      state.lastActivity = new Date().toISOString();
      state.sessionId = generateSessionId();
      
      // 获取设备信息
      try {
        state.deviceInfo = {
          userAgent: navigator.userAgent,
          screenSize: `${window.screen.width}x${window.screen.height}`,
          language: navigator.language
        };
      } catch (e) {
        console.error('获取设备信息失败', e);
      }
      
      // 设置token过期时间（24小时后）
      const expiry = new Date();
      expiry.setHours(expiry.getHours() + 24);
      state.tokenExpiry = expiry.toISOString();
      
      // 重置错误状态
      state.isApiError = false;
      state.lastApiErrorTime = null;
      state.lastApiErrorMessage = '';
      
      // 保存到localStorage作为备份（如果可用）
      try {
        localStorage.setItem('userId', state.userId);
        localStorage.setItem('username', state.username);
        localStorage.setItem('token', state.token);
        localStorage.setItem('car', state.car);
        localStorage.setItem('capacity', state.capacity);
        localStorage.setItem('sessionId', state.sessionId);
        localStorage.setItem('tokenExpiry', state.tokenExpiry);
      } catch (e) {
        console.error('保存用户信息到localStorage失败', e);
      }
    },
    clearUser(state) {
      console.log('清除用户信息');
      
      // 记录最后的会话ID，用于潜在的审计
      const lastSessionId = state.sessionId;
      
      // 清空用户信息
      state.userId = null;
      state.username = '';
      state.token = null;
      state.car = null;
      state.capacity = 45.0;
      state.lastLoginTime = null;
      state.lastActivity = null;
      state.sessionId = null;
      state.loginIp = null;
      state.deviceInfo = null;
      state.tokenExpiry = null;
      
      // 清空充电相关信息
      state.carState = '';
      state.chargeMode = '';
      state.chargeDegree = 0;
      state.queueNum = '';
      state.pileId = null;
      
      // 重置错误状态
      state.isApiError = false;
      state.lastApiErrorTime = null;
      state.lastApiErrorMessage = '';
      
      // 清除localStorage
      try {
        localStorage.removeItem('userId');
        localStorage.removeItem('username');
        localStorage.removeItem('token');
        localStorage.removeItem('car');
        localStorage.removeItem('capacity');
        localStorage.removeItem('sessionId');
        localStorage.removeItem('tokenExpiry');
      } catch (e) {
        console.error('从localStorage清除用户信息失败', e);
      }
      
      console.log('用户会话已结束', lastSessionId);
    },
    updateActivity(state) {
      state.lastActivity = new Date().toISOString();
    },
    setCarState(state, payload) {
      console.log('设置车辆状态', payload);
      
      if (payload && payload.carState) {
        state.carState = payload.carState;
        
        // 更新最后活动时间
        state.lastActivity = new Date().toISOString();
        
        // 保存到localStorage
        try {
          localStorage.setItem('carState', state.carState);
        } catch (e) {
          console.error('保存车辆状态到localStorage失败', e);
        }
      }
    },
    setChargingInfo(state, payload) {
      console.log('设置充电信息', payload);
      
      if (payload) {
        // 只更新提供的字段
        if (payload.chargeMode !== undefined) state.chargeMode = payload.chargeMode;
        if (payload.chargeDegree !== undefined) state.chargeDegree = payload.chargeDegree;
        if (payload.queueNum !== undefined) state.queueNum = payload.queueNum;
        if (payload.pileId !== undefined) state.pileId = payload.pileId;
        
        // 更新最后活动时间
        state.lastActivity = new Date().toISOString();
        
        // 保存到localStorage
        try {
          if (payload.chargeMode !== undefined) localStorage.setItem('chargeMode', state.chargeMode);
          if (payload.chargeDegree !== undefined) localStorage.setItem('chargeDegree', state.chargeDegree);
          if (payload.queueNum !== undefined) localStorage.setItem('queueNum', state.queueNum);
          if (payload.pileId !== undefined) localStorage.setItem('pileId', state.pileId);
        } catch (e) {
          console.error('保存充电信息到localStorage失败', e);
        }
      }
    },
    clearChargingInfo(state) {
      console.log('清除充电信息');
      
      state.carState = '';
      state.chargeMode = '';
      state.chargeDegree = 0;
      state.queueNum = '';
      state.pileId = null;
      
      // 清除localStorage中的充电信息
      try {
        localStorage.removeItem('carState');
        localStorage.removeItem('chargeMode');
        localStorage.removeItem('chargeDegree');
        localStorage.removeItem('queueNum');
        localStorage.removeItem('pileId');
      } catch (e) {
        console.error('从localStorage清除充电信息失败', e);
      }
    },
    setApiError(state, { error, message }) {
      state.isApiError = error;
      if (error) {
        state.lastApiErrorTime = new Date().toISOString();
        state.lastApiErrorMessage = message || 'API请求错误';
      } else {
        state.lastApiErrorMessage = '';
      }
    },
    // 通过IP地址设置用户的位置信息
    setLoginIp(state, ip) {
      state.loginIp = ip;
    }
  },
  actions: {
    // 异步验证token是否有效
    async validateToken({ state, commit }) {
      // 如果没有token则直接返回false
      if (!state.token) return false;
      
      // 检查token是否过期
      if (state.tokenExpiry) {
        const expiryDate = new Date(state.tokenExpiry);
        if (expiryDate < new Date()) {
          console.log('Token已过期', state.tokenExpiry);
          commit('clearUser');
          return false;
        }
      }
      
      // 检查最后活动时间是否超过4小时
      if (state.lastActivity) {
        const lastActivity = new Date(state.lastActivity);
        const now = new Date();
        const diffHours = (now - lastActivity) / (1000 * 60 * 60);
        
        if (diffHours > 4) {
          console.log('用户闲置时间过长', diffHours.toFixed(2), '小时');
          commit('clearUser');
          return false;
        }
      }
      
      // 如果一切检查都通过，更新活动时间并返回true
      commit('updateActivity');
      return true;
    },
    
    // 尝试从localStorage恢复用户会话
    tryRestoreSession({ commit }) {
      try {
        // 从localStorage获取用户信息
        const userId = localStorage.getItem('userId');
        const username = localStorage.getItem('username');
        const token = localStorage.getItem('token');
        const car = localStorage.getItem('car');
        const capacity = localStorage.getItem('capacity');
        const sessionId = localStorage.getItem('sessionId');
        const tokenExpiry = localStorage.getItem('tokenExpiry');
        
        // 检查是否有足够的信息恢复会话
        if (userId && username && token && car) {
          // 检查token是否过期
          if (tokenExpiry) {
            const expiryDate = new Date(tokenExpiry);
            if (expiryDate < new Date()) {
              console.log('存储的Token已过期', tokenExpiry);
              commit('clearUser');
              return false;
            }
          }
          
          // 恢复用户信息
          commit('setUser', {
            userId,
            username,
            token,
            car,
            capacity: capacity ? parseFloat(capacity) : 45.0
          });
          
          // 恢复充电信息
          const carState = localStorage.getItem('carState');
          const chargeMode = localStorage.getItem('chargeMode');
          const chargeDegree = localStorage.getItem('chargeDegree');
          const queueNum = localStorage.getItem('queueNum');
          const pileId = localStorage.getItem('pileId');
          
          if (carState) commit('setCarState', { carState });
          if (chargeMode || chargeDegree || queueNum || pileId) {
            commit('setChargingInfo', {
              chargeMode,
              chargeDegree: chargeDegree ? parseFloat(chargeDegree) : 0,
              queueNum,
              pileId
            });
          }
          
          console.log('成功恢复用户会话', sessionId);
          return true;
        }
      } catch (e) {
        console.error('恢复用户会话失败', e);
      }
      
      return false;
    }
  },
  getters: {
    isLoggedIn(state) {
      return !!state.token;
    },
    isSessionExpired(state) {
      if (!state.tokenExpiry) return true;
      
      const expiryDate = new Date(state.tokenExpiry);
      return expiryDate < new Date();
    },
    isIdle(state) {
      if (!state.lastActivity) return false;
      
      const lastActivity = new Date(state.lastActivity);
      const now = new Date();
      const diffMinutes = (now - lastActivity) / (1000 * 60);
      
      // 30分钟无活动视为闲置
      return diffMinutes > 30;
    },
    sessionDuration(state) {
      if (!state.lastLoginTime) return 0;
      
      const loginTime = new Date(state.lastLoginTime);
      const now = new Date();
      return (now - loginTime) / 1000; // 以秒为单位
    },
    currentCar(state) {
      return state.car;
    },
    userInfo(state) {
      return {
        userId: state.userId,
        username: state.username,
        car: state.car,
        capacity: state.capacity
      };
    },
    chargingState(state) {
      return {
        carState: state.carState,
        chargeMode: state.chargeMode,
        chargeDegree: state.chargeDegree,
        queueNum: state.queueNum,
        pileId: state.pileId
      };
    }
  }
};