import { createStore } from 'vuex'
import user from './modules/user'
import charging from './modules/charging'

export default createStore({
  modules: {
    user,
    charging
  },
  // 以下为兼容性处理，确保访问根状态下也能访问到用户信息
  // 使用state函数形式，这样ESLint不会报错
  state() {
    return {
      lastError: null,
      isApiConnected: true,
      systemTime: null
    };
  },
  mutations: {
    // 直接设置用户信息到user模块，方便统一管理
    setUser(_, payload) {  // 使用下划线表示不使用state参数
      // 仅转发到user模块
      this.commit('user/setUser', payload);
    },
    setChargingInfo(_, payload) {  // 使用下划线表示不使用state参数
      // 仅转发到charging模块
      this.commit('charging/setChargingInfo', payload);
    },
    setCarState(_, payload) {  // 使用下划线表示不使用state参数
      // 仅转发到user模块
      this.commit('user/setCarState', payload);
    },
    clearChargingInfo() {  // 不需要state参数
      // 仅转发到charging模块
      this.commit('charging/clearChargingInfo');
    },
    // 清除所有状态的统一方法
    clearUserAndChargingInfo() {  // 不需要state参数
      this.commit('user/clearUser');
      this.commit('charging/clearChargingInfo');
    },
    setLastError(state, error) {
      state.lastError = error;
    },
    setApiConnectionStatus(state, status) {
      state.isApiConnected = status;
    },
    setSystemTime(state, time) {
      state.systemTime = time;
    }
  },
  actions: {
    // 异步操作放在actions中
    async checkApiConnection({ commit }) {
      try {
        const response = await fetch('http://localhost:8001/ping');
        commit('setApiConnectionStatus', response.ok);
        return response.ok;
      } catch (error) {
        commit('setApiConnectionStatus', false);
        commit('setLastError', '无法连接到服务器');
        return false;
      }
    },
    async updateSystemTime({ commit }) {
      try {
        const response = await fetch('http://localhost:8001/getTime');
        const data = await response.json();
        if (data.code === 1) {
          commit('setSystemTime', data.data.time);
        }
      } catch (error) {
        commit('setLastError', '获取系统时间失败');
      }
    }
  },
  getters: {
    // 提供一些方便的getter，从user模块和charging模块获取数据
    isLoggedIn(_, getters) {  // 使用下划线表示不使用state参数
      return getters['user/isLoggedIn'];
    },
    currentUser(state) {
      return state.user;
    },
    chargingInfo(state) {
      return state.charging;
    },
    isCharging(_, getters) {  // 使用下划线表示不使用state参数
      return getters['charging/getCurrentStatus'] === 'charging';
    }
  }
})