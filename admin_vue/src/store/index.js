import { createStore } from 'vuex'
import api from '@/utils/api'

export default createStore({
  state: {
    token: localStorage.getItem('admin_token') || '',
    pileData: JSON.parse(localStorage.getItem('pile_data') || '{}'),
    currentTime: '',
    refreshing: false
  },
  
  getters: {
    isAuthenticated: state => !!state.token,
    pileList: state => [...(state.pileData.fastPileIds || []), ...(state.pileData.slowPileIds || [])],
    pileLabels: state => {
      const fastPileIds = state.pileData.fastPileIds || []
      const slowPileIds = state.pileData.slowPileIds || []
      const labels = []
      const amount = fastPileIds.length + slowPileIds.length
      
      for (let i = 1; i <= amount; i++) {
        if (i <= fastPileIds.length) {
          labels.push('快充充电桩' + String.fromCharCode(64 + i))
        } else {
          labels.push('慢充充电桩' + String.fromCharCode(64 + i))
        }
      }
      return labels
    }
  },
  
  mutations: {
    SET_TOKEN(state, token) {
      state.token = token
      localStorage.setItem('admin_token', token)
    },
    
    SET_PILE_DATA(state, pileData) {
      state.pileData = pileData
      localStorage.setItem('pile_data', JSON.stringify(pileData))
    },
    
    SET_CURRENT_TIME(state, time) {
      state.currentTime = time
    },
    
    SET_REFRESHING(state, status) {
      state.refreshing = status
    },
    
    CLEAR_AUTH(state) {
      state.token = ''
      state.pileData = {}
      localStorage.removeItem('admin_token')
      localStorage.removeItem('pile_data')
    }
  },
  
  actions: {
    async login({ commit }, password) {
      try {
        const response = await api.post('/admin/login', { password })
        
        if (response.code === 1) {
          const token = response.data.token
          commit('SET_TOKEN', token)
          
          // 获取充电桩信息
          const pileResponse = await api.post('/admin/queryPileAmount', {}, token)
          if (pileResponse.code === 1) {
            const pileData = {
              amount: pileResponse.data.amount,
              fastPileIds: pileResponse.data.fast_pile_id.map(item => item.pile_id),
              slowPileIds: pileResponse.data.slow_pile_id.map(item => item.pile_id)
            }
            commit('SET_PILE_DATA', pileData)
            return { success: true }
          } else {
            throw new Error(pileResponse.message)
          }
        } else {
          throw new Error(response.message)
        }
      } catch (error) {
        return { success: false, message: error.message }
      }
    },
    
    async logout({ commit, state }) {
      try {
        await api.post('/admin/logout', {}, state.token)
      } catch (error) {
        console.error('Logout error:', error)
      } finally {
        commit('CLEAR_AUTH')
      }
    },
    
    async getCurrentTime({ commit, state }) {
      try {
        const response = await api.post('/getTime')
        if (response.code === 1) {
          commit('SET_CURRENT_TIME', response.data.time)
        }
        return response
      } catch (error) {
        console.error('Get time error:', error)
        return { code: 0, message: 'Failed to get time' }
      }
    }
  }
})