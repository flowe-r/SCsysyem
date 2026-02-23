<template>
  <div class="allow-charge-container">
    <div class="main-card">
      <div class="header-section">
        <div class="title-icon">🔋</div>
        <h3>允许充电</h3>
        <div class="header-decoration"></div>
      </div>
      
      <div class="content-section">
        <div v-if="errorMessage" class="message error-message">
          <div class="message-icon">❌</div>
          <span>{{ errorMessage }}</span>
        </div>
        <div v-if="successMessage" class="message success-message">
          <div class="message-icon">✅</div>
          <span>{{ successMessage }}</span>
        </div>
        
        <div class="welcome-card">
          <div class="welcome-icon">🎉</div>
          <div class="welcome-content">
            <h4>您已经可以开始充电了！</h4>
            <p>是否开始充电？</p>
          </div>
        </div>
        
        <div class="info-card">
          <div class="info-header">
            <div class="info-title-icon">📋</div>
            <span class="info-title">充电详情</span>
          </div>
          <div class="info-grid">
            <div class="info-item">
              <div class="info-label">排队号</div>
              <div class="info-value queue-number">{{ queueNum }}</div>
            </div>
            <div class="info-item">
              <div class="info-label">充电模式</div>
              <div class="info-value mode-badge" :class="chargeMode === '快充' ? 'fast-mode' : 'slow-mode'">
                <span class="mode-icon">{{ chargeMode === '快充' ? '🚀' : '🐌' }}</span>
                {{ chargeMode }}
              </div>
            </div>
            <div class="info-item">
              <div class="info-label">请求充电量</div>
              <div class="info-value charge-amount">
                <span class="amount-number">{{ chargeDegree }}</span>
                <span class="amount-unit">度</span>
              </div>
            </div>
            <div v-if="pileId" class="info-item">
              <div class="info-label">充电桩号</div>
              <div class="info-value pile-id">{{ pileId }}</div>
            </div>
            <div class="info-item full-width">
              <div class="info-label">状态</div>
              <div class="info-value status-badge">
                <div class="status-indicator"></div>
                {{ debugState }}
              </div>
            </div>
          </div>
        </div>
        
        <div class="action-section">
          <button @click="beginCharging" :disabled="isProcessing" class="primary-action-button">
            <span v-if="!isProcessing" class="button-content">
              <span class="button-icon">⚡</span>
              开始充电
            </span>
            <span v-else class="button-content loading">
              <span class="spinner"></span>
              处理中...
            </span>
          </button>
          <button @click="showCancelConfirm = true" :disabled="isProcessing" class="cancel-action-button">
            <span class="button-icon">🛑</span>
            取消充电
          </button>
        </div>
      </div>
    </div>
    
    <!-- 取消确认对话框 -->
    <div v-if="showCancelConfirm" class="modal-overlay" @click="showCancelConfirm = false">
      <div class="modal-card" @click.stop>
        <div class="modal-header">
          <div class="modal-icon">⚠️</div>
          <h4>取消充电</h4>
        </div>
        <div class="modal-body">
          <p>是否确认取消充电请求？取消充电请求本次排队作废</p>
        </div>
        <div class="modal-actions">
          <button @click="cancelCharging" class="modal-confirm-button">
            <span class="button-icon">✅</span>
            确定取消
          </button>
          <button @click="showCancelConfirm = false" class="modal-cancel-button">
            <span class="button-icon">↩️</span>
            返回
          </button>
        </div>
      </div>
    </div>
    
    <div class="time-card">
      <div class="time-icon">🕐</div>
      <div class="time-text">
        <span class="time-label">当前时间</span>
        <span class="time-value">{{ currentTime }}</span>
      </div>
    </div>
  </div>
</template>

<script>
import api from '@/services/api';
import navigationUtils from '@/utils/navigation-utils';

export default {
  name: 'AllowChargePage',
  mixins: [navigationUtils],
  data() {
    return {
      queueNum: '',
      chargeMode: '',
      chargeDegree: 0,
      pileId: null,
      errorMessage: '',
      successMessage: '',
      currentTime: '',
      showCancelConfirm: false,
      debugState: '正在加载...', // 用于调试的状态显示
      isProcessing: false // 防止重复操作
    }
  },
  created() {
    console.log('AllowCharge页面已创建');
    console.log('Store状态:', this.$store.state);
    
    // 使用统一的登录检查方法
    if (!this.checkUserLogin()) {
      return;
    }
    
    // 获取充电信息
    this.getChargingInfo();
  },
  mounted() {
    // 开始定时更新
    this.updateInterval = setInterval(this.update, 2000);
  },
  beforeUnmount() {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
    }
  },
  methods: {
    async update() {
      await this.updateTime();
      // 使用统一的车辆状态检查方法
      await this.checkCarState();
    },
    
    async updateTime() {
      try {
        const response = await api.getTime();
        if (response.code === 1) {
          this.currentTime = response.data.time;
        }
      } catch (error) {
        console.error('获取时间失败:', error);
      }
    },
    
    async getChargingInfo() {
      console.log('获取充电信息');
      
      // 从store中获取信息
      try {
        // 尝试从根状态获取
        if (this.$store.state.chargeMode) {
          this.chargeMode = this.$store.state.chargeMode;
          this.chargeDegree = this.$store.state.chargeDegree || 0;
          this.queueNum = this.$store.state.queueNum || '';
          console.log('从根状态获取到充电信息:', this.chargeMode, this.chargeDegree, this.queueNum);
        } 
        // 尝试从charging模块获取
        else if (this.$store.state.charging && this.$store.state.charging.chargeMode) {
          this.chargeMode = this.$store.state.charging.chargeMode;
          this.chargeDegree = this.$store.state.charging.chargeDegree || 0;
          this.queueNum = this.$store.state.charging.queueNum || '';
          console.log('从charging模块获取到充电信息:', this.chargeMode, this.chargeDegree, this.queueNum);
        }
        // 尝试从user模块获取
        else if (this.$store.state.user && this.$store.state.user.chargeMode) {
          this.chargeMode = this.$store.state.user.chargeMode;
          this.chargeDegree = this.$store.state.user.chargeDegree || 0;
          this.queueNum = this.$store.state.user.queueNum || '';
          console.log('从user模块获取到充电信息:', this.chargeMode, this.chargeDegree, this.queueNum);
        }
      } catch (e) {
        console.error('从store获取充电信息失败:', e);
      }
      
      // 从API获取最新信息
      try {
        // 使用统一方法获取用户信息
        const { token, carId } = this.getUserInfo();
        
        if (!carId || !token) {
          console.log('缺少car_id或token，无法查询充电信息');
          this.debugState = '未找到用户信息';
          return;
        }
        
        console.log('查询车辆状态，car_id:', carId);
        const response = await api.post('/user/queryCarState', { car_id: carId }, token);
        
        console.log('查询车辆状态响应:', response);
        
        if (response.code === 1) {
          // 更新充电信息
          this.queueNum = response.data.queue_num || this.queueNum;
          this.chargeMode = response.data.request_mode === 'F' ? '快充' : (response.data.request_mode === 'T' ? '慢充' : this.chargeMode);
          this.chargeDegree = response.data.request_amount || this.chargeDegree;
          this.pileId = response.data.pile_id || null;
          this.debugState = response.data.car_state || '未知状态';
          
          // 更新store
          try {
            // 尝试保存到根状态
            this.$store.commit('setChargingInfo', {
              queueNum: this.queueNum,
              chargeMode: this.chargeMode,
              chargeDegree: this.chargeDegree
            });
            
            // 如果有charging模块，也保存到charging模块
            if (this.$store.state.charging) {
              this.$store.commit('charging/setChargingInfo', {
                queueNum: this.queueNum,
                chargeMode: this.chargeMode,
                chargeDegree: this.chargeDegree
              });
            }
            
            // 如果有user模块，也保存到user模块
            if (this.$store.state.user) {
              this.$store.commit('user/setChargingInfo', {
                queueNum: this.queueNum,
                chargeMode: this.chargeMode,
                chargeDegree: this.chargeDegree
              });
            }
          } catch (e) {
            console.error('保存充电信息到store失败:', e);
          }
          
          console.log('更新后的充电信息:', this.chargeMode, this.chargeDegree, this.queueNum, this.pileId);
        } else {
          console.log('查询车辆状态失败:', response.message);
          this.debugState = '查询失败: ' + response.message;
          
          // 如果是token无效导致的失败，重定向到登录页
          if (response.message && response.message.includes('token')) {
            this.redirectToLogin();
          }
        }
      } catch (error) {
        console.error('获取充电信息失败:', error);
        this.debugState = '查询异常: ' + (error.message || '未知错误');
      }
    },
    
    async beginCharging() {
      // 防止重复提交
      if (this.isProcessing) {
        return;
      }
      
      console.log('开始充电');
      this.isProcessing = true;
      this.errorMessage = '';
      this.successMessage = '正在处理...';
      
      try {
        // 使用统一方法获取用户信息
        const { token, carId } = this.getUserInfo();
        
        if (!carId || !token) {
          this.errorMessage = '用户信息不完整，请重新登录';
          this.successMessage = '';
          setTimeout(() => {
            this.redirectToLogin();
          }, 2000);
          return;
        }
        
        console.log('发送开始充电请求, car_id:', carId);
        const response = await api.post('/user/beginCharging', { car_id: carId }, token);
        
        console.log('开始充电响应:', response);
        
        if (response.code === 1) {
          this.successMessage = '开始充电成功';
          
          // 计算预计充电时间
          const mode = this.chargeMode;
          const degree = this.chargeDegree;
          const power = mode === '快充' ? 30.0 : 7.0;
          const during = degree / power;
          const hour = Math.floor(during);
          const minute = Math.floor((during - hour) * 60);
          const second = Math.floor((during - hour - minute / 60) * 3600);
          const duration = `${hour}小时${minute}分钟${second}秒`;
          
          console.log('计算的预计充电时间:', duration);
          
          // 保存到store
          try {
            // 尝试保存到根状态
            this.$store.commit('setEstimatedDuration', duration);
            
            // 如果有charging模块，也保存到charging模块
            if (this.$store.state.charging) {
              this.$store.commit('charging/setEstimatedDuration', duration);
            }
            
            // 如果有user模块，也保存到user模块
            if (this.$store.state.user) {
              this.$store.commit('user/setEstimatedDuration', duration);
            }
          } catch (e) {
            console.error('保存预计充电时间到store失败:', e);
          }
          
          // 跳转到充电页
          setTimeout(() => {
            this.redirectToPage('/charge', { from: 'allow-charge' });
          }, 2000);
        } else {
          this.errorMessage = response.message || '开始充电失败';
          this.successMessage = '';
        }
      } catch (error) {
        this.errorMessage = '开始充电失败，请稍后重试';
        this.successMessage = '';
        console.error('开始充电失败:', error);
      } finally {
        this.isProcessing = false;
      }
    },
    
    async cancelCharging() {
      // 防止重复提交
      if (this.isProcessing) {
        return;
      }
      
      console.log('取消充电');
      this.isProcessing = true;
      this.errorMessage = '';
      this.successMessage = '正在处理...';
      
      try {
        // 使用统一方法获取用户信息
        const { token, carId } = this.getUserInfo();
        
        if (!carId || !token) {
          this.errorMessage = '用户信息不完整，请重新登录';
          this.successMessage = '';
          setTimeout(() => {
            this.redirectToLogin();
          }, 2000);
          return;
        }
        
        console.log('发送取消充电请求, car_id:', carId);
        const response = await api.post('/user/endCharging', { car_id: carId }, token);
        
        console.log('取消充电响应:', response);
        
        if (response.code === 1) {
          this.successMessage = '取消充电请求成功';
          
          // 清除充电信息
          try {
            // 尝试清除根状态
            this.$store.commit('clearChargingInfo');
            
            // 如果有charging模块，也清除charging模块
            if (this.$store.state.charging) {
              this.$store.commit('charging/clearChargingInfo');
            }
            
            // 如果有user模块，也清除user模块
            if (this.$store.state.user) {
              this.$store.commit('user/clearChargingInfo');
            }
          } catch (e) {
            console.error('清除充电信息失败:', e);
          }
          
          // 跳转到请求页
          setTimeout(() => {
            this.redirectToPage('/request');
          }, 2000);
        } else {
          this.errorMessage = response.message || '取消充电请求失败';
          this.successMessage = '';
        }
        
        this.showCancelConfirm = false;
      } catch (error) {
        this.errorMessage = '取消充电请求失败，请稍后重试';
        this.successMessage = '';
        console.error('取消充电请求失败:', error);
        this.showCancelConfirm = false;
      } finally {
        this.isProcessing = false;
      }
    }
  }
}
</script>

<style scoped>
.allow-charge-container {
  min-height: 100vh;
  background: linear-gradient(135deg, #f0f4ff 0%, #e8eaf6 100%);
  padding: 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 20px;
}

.main-card {
  max-width: 500px;
  width: 100%;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
  border-radius: 20px;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
  overflow: hidden;
  transition: transform 0.3s ease;
}

.main-card:hover {
  transform: translateY(-5px);
}

.header-section {
  background: linear-gradient(135deg, #51cf66 0%, #40c057 100%);
  padding: 30px 30px 40px;
  text-align: center;
  position: relative;
  overflow: hidden;
}

.header-section::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: url('data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="25" cy="25" r="2" fill="rgba(255,255,255,0.1)"/><circle cx="75" cy="75" r="3" fill="rgba(255,255,255,0.1)"/><circle cx="50" cy="10" r="1" fill="rgba(255,255,255,0.2)"/></svg>');
  animation: float 6s ease-in-out infinite;
}

@keyframes float {
  0%, 100% { transform: translateY(0) rotate(0deg); }
  50% { transform: translateY(-10px) rotate(5deg); }
}

.title-icon {
  font-size: 3rem;
  margin-bottom: 10px;
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.1); }
}

.header-section h3 {
  color: white;
  font-size: 1.8rem;
  font-weight: 600;
  margin: 0;
  position: relative;
  z-index: 1;
}

.header-decoration {
  width: 60px;
  height: 4px;
  background: rgba(255, 255, 255, 0.5);
  margin: 15px auto 0;
  border-radius: 2px;
}

.content-section {
  padding: 30px;
}

.message {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 15px 20px;
  margin-bottom: 20px;
  border-radius: 12px;
  font-weight: 500;
  animation: slideIn 0.3s ease;
}

@keyframes slideIn {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.error-message {
  background: linear-gradient(135deg, #ff6b6b 0%, #ee5a52 100%);
  color: white;
  box-shadow: 0 4px 15px rgba(255, 107, 107, 0.3);
}

.success-message {
  background: linear-gradient(135deg, #51cf66 0%, #40c057 100%);
  color: white;
  box-shadow: 0 4px 15px rgba(81, 207, 102, 0.3);
}

.message-icon {
  font-size: 1.2rem;
}

.welcome-card {
  background: linear-gradient(135deg, #e3f2fd 0%, #bbdefb 100%);
  border-radius: 15px;
  padding: 25px;
  margin-bottom: 25px;
  display: flex;
  align-items: center;
  gap: 20px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
  transition: transform 0.3s ease;
}

.welcome-card:hover {
  transform: translateY(-2px);
}

.welcome-icon {
  font-size: 2.5rem;
  animation: bounce 2s infinite;
}

@keyframes bounce {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-5px); }
}

.welcome-content h4 {
  color: #1976d2;
  margin: 0 0 8px 0;
  font-size: 1.3rem;
  font-weight: 600;
}

.welcome-content p {
  color: #1565c0;
  margin: 0;
  font-size: 1rem;
}

.info-card {
  background: white;
  border-radius: 15px;
  padding: 25px;
  margin-bottom: 25px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
  border: 1px solid #f0f0f0;
}

.info-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 20px;
}

.info-title-icon {
  font-size: 1.3rem;
  color: #4facfe;
}

.info-title {
  font-size: 1.2rem;
  font-weight: 600;
  color: #2c3e50;
}

.info-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.info-item.full-width {
  grid-column: 1 / -1;
}

.info-label {
  font-size: 0.9rem;
  color: #7f8c8d;
  font-weight: 500;
}

.info-value {
  font-weight: 600;
  color: #2c3e50;
}

.queue-number {
  font-size: 1.5rem;
  color: #4facfe;
  font-weight: 700;
}

.mode-badge {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  border-radius: 20px;
  font-size: 0.9rem;
  width: fit-content;
}

.mode-badge.fast-mode {
  background: linear-gradient(135deg, #ff6b6b 0%, #ee5a52 100%);
  color: white;
}

.mode-badge.slow-mode {
  background: linear-gradient(135deg, #4ecdc4 0%, #44a08d 100%);
  color: white;
}

.charge-amount {
  display: flex;
  align-items: baseline;
  gap: 4px;
}

.amount-number {
  font-size: 1.3rem;
  color: #4facfe;
  font-weight: 700;
}

.amount-unit {
  font-size: 0.9rem;
  color: #7f8c8d;
}

.pile-id {
  font-size: 1.2rem;
  color: #f39c12;
  font-weight: 700;
}

.status-badge {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: linear-gradient(135deg, #e8f5e9 0%, #c8e6c9 100%);
  border-radius: 20px;
  width: fit-content;
}

.status-indicator {
  width: 8px;
  height: 8px;
  background: #4caf50;
  border-radius: 50%;
  animation: pulse-dot 2s infinite;
}

@keyframes pulse-dot {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}

.action-section {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.primary-action-button, .cancel-action-button {
  padding: 18px;
  border: none;
  border-radius: 15px;
  cursor: pointer;
  font-size: 1.1rem;
  font-weight: 600;
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
}

.primary-action-button {
  background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
  color: white;
  box-shadow: 0 4px 15px rgba(79, 172, 254, 0.3);
}

.primary-action-button::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
  transition: left 0.5s ease;
}

.primary-action-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 25px rgba(79, 172, 254, 0.4);
}

.primary-action-button:hover::before {
  left: 100%;
}

.primary-action-button:disabled {
  background: linear-gradient(135deg, #bdc3c7 0%, #95a5a6 100%);
  cursor: not-allowed;
  transform: none;
  box-shadow: none;
}

.cancel-action-button {
  background: linear-gradient(135deg, #ff6b6b 0%, #ee5a52 100%);
  color: white;
  box-shadow: 0 4px 15px rgba(255, 107, 107, 0.3);
}

.cancel-action-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 25px rgba(255, 107, 107, 0.4);
}

.cancel-action-button:disabled {
  background: linear-gradient(135deg, #bdc3c7 0%, #95a5a6 100%);
  cursor: not-allowed;
  transform: none;
  box-shadow: none;
}

.button-content {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.button-icon {
  font-size: 1.2rem;
}

.spinner {
  width: 18px;
  height: 18px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top: 2px solid white;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  animation: fadeIn 0.3s ease;
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.modal-card {
  background: white;
  border-radius: 20px;
  padding: 30px;
  width: 90%;
  max-width: 400px;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.2);
  animation: scaleIn 0.3s ease;
}

@keyframes scaleIn {
  from {
    opacity: 0;
    transform: scale(0.9);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

.modal-header {
  display: flex;
  align-items: center;
  gap: 15px;
  margin-bottom: 20px;
}

.modal-icon {
  font-size: 2rem;
  color: #ff9800;
}

.modal-header h4 {
  color: #2c3e50;
  margin: 0;
  font-size: 1.3rem;
  font-weight: 600;
}

.modal-body {
  margin-bottom: 25px;
}

.modal-body p {
  color: #5d6d7e;
  line-height: 1.6;
  margin: 0;
}

.modal-actions {
  display: flex;
  gap: 15px;
}

.modal-confirm-button, .modal-cancel-button {
  flex: 1;
  padding: 12px 20px;
  border: none;
  border-radius: 10px;
  cursor: pointer;
  font-weight: 600;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.modal-confirm-button {
  background: linear-gradient(135deg, #ff6b6b 0%, #ee5a52 100%);
  color: white;
  box-shadow: 0 4px 15px rgba(255, 107, 107, 0.3);
}

.modal-confirm-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(255, 107, 107, 0.4);
}

.modal-cancel-button {
  background: #f8f9fa;
  color: #5d6d7e;
  border: 1px solid #e9ecef;
}

.modal-cancel-button:hover {
  background: #e9ecef;
  transform: translateY(-2px);
}

.time-card {
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
  border-radius: 15px;
  padding: 20px 25px;
  display: flex;
  align-items: center;
  gap: 15px;
  box-shadow: 0 8px 25px rgba(0, 0, 0, 0.1);
  transition: transform 0.3s ease;
}

.time-card:hover {
  transform: translateY(-2px);
}

.time-icon {
  font-size: 1.8rem;
  color: #4facfe;
}

.time-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.time-label {
  font-size: 0.9rem;
  color: #7f8c8d;
  font-weight: 500;
}

.time-value {
  font-size: 1.1rem;
  color: #2c3e50;
  font-weight: 600;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .allow-charge-container {
    padding: 15px;
  }
  
  .content-section {
    padding: 25px 20px;
  }
  
  .header-section {
    padding: 25px 20px 35px;
  }
  
  .info-grid {
    grid-template-columns: 1fr;
    gap: 15px;
  }
  
  .welcome-card {
    flex-direction: column;
    text-align: center;
    gap: 15px;
  }
  
  .modal-actions {
    flex-direction: column;
  }
  
  .modal-card {
    padding: 25px 20px;
  }
}
</style>