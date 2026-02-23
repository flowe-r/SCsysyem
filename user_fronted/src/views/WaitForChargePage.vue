<template>
  <div class="wait-charge-container">
    <div class="wait-charge-card">
      <div class="header-section">
        <div class="title-icon">🔌</div>
        <h3>正在充电区等候</h3>
        <div class="header-decoration"></div>
      </div>
      
      <div v-if="errorMessage" class="message error-message">
        <div class="message-icon">❌</div>
        <span>{{ errorMessage }}</span>
      </div>
      <div v-if="successMessage" class="message success-message">
        <div class="message-icon">✅</div>
        <span>{{ successMessage }}</span>
      </div>
      
      <div class="content-section">
        <div class="info-card">
          <div class="info-header">
            <div class="info-icon">📋</div>
            <span class="info-title">充电信息</span>
            <div class="status-badge charging">充电区</div>
          </div>
          <div class="info-grid">
            <div class="info-item">
              <div class="info-label">
                <span class="label-icon">🎯</span>
                排队号
              </div>
              <div class="info-value queue-number">{{ queueNum }}</div>
            </div>
            <div class="info-item">
              <div class="info-label">
                <span class="label-icon">⚡</span>
                充电模式
              </div>
              <div class="info-value">{{ chargeMode }}</div>
            </div>
            <div class="info-item">
              <div class="info-label">
                <span class="label-icon">🔋</span>
                请求充电量
              </div>
              <div class="info-value">{{ chargeDegree }} 度</div>
            </div>
            <div v-if="pileId" class="info-item highlight">
              <div class="info-label">
                <span class="label-icon">🔌</span>
                充电桩号
              </div>
              <div class="info-value pile-id">{{ pileId }}</div>
            </div>
            <div class="info-item status">
              <div class="info-label">
                <span class="label-icon">📊</span>
                状态
              </div>
              <div class="info-value">{{ debugState }}</div>
            </div>
          </div>
        </div>
        
        <div class="progress-section">
          <div class="progress-header">
            <div class="progress-icon">📈</div>
            <h4>等待进度</h4>
          </div>
          <div class="progress-card">
            <div class="progress-bar">
              <div class="progress-fill" :style="{ width: progressPercent + '%' }"></div>
              <div class="progress-text">{{ Math.round(progressPercent) }}%</div>
            </div>
            <div class="progress-info">
              <span class="progress-label">前车等待数量:</span>
              <span class="progress-value">{{ frontCarCount }}</span>
            </div>
          </div>
        </div>
        
        <div class="action-section">
          <div class="action-header">
            <div class="action-icon">⚠️</div>
            <span class="action-title">取消充电</span>
          </div>
          <div class="cancel-info">
            <p>如果您需要取消本次充电，点击下方按钮</p>
            <p class="warning-text">注意：取消后排队号将作废</p>
          </div>
          <button @click="showCancelConfirm = true" class="cancel-button">
            <span class="button-icon">❌</span>
            取消充电
          </button>
        </div>
      </div>
    </div>
    
    <!-- 取消确认对话框 -->
    <div v-if="showCancelConfirm" class="modal">
      <div class="modal-backdrop" @click="showCancelConfirm = false"></div>
      <div class="modal-content">
        <div class="modal-header">
          <h4>取消充电</h4>
          <button @click="showCancelConfirm = false" class="close-button">×</button>
        </div>
        <div class="modal-body">
          <div class="confirm-card">
            <div class="confirm-icon">⚠️</div>
            <div class="confirm-text">
              <p>是否确认取消充电请求？</p>
              <p class="confirm-warning">取消充电请求本次排队作废</p>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button @click="cancelCharging" class="danger-button">
            <span class="button-icon">🗑️</span>
            确定取消
          </button>
          <button @click="showCancelConfirm = false" class="secondary-button">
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
  name: 'WaitForChargePage',
  mixins: [navigationUtils],
  data() {
    return {
      queueNum: '',
      chargeMode: '',
      chargeDegree: 0,
      pileId: null,
      frontCarCount: 0,
      initialQueueLen: 0,
      errorMessage: '',
      successMessage: '',
      currentTime: '',
      showCancelConfirm: false,
      progressPercent: 0,
      debugState: '正在加载...' // 用于调试的状态显示
    }
  },
  created() {
    console.log('WaitForCharge页面已创建');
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
      await this.updateQueueInfo();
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
      
      // 立即从API获取最新信息
      await this.updateQueueInfo();
    },
    
    async updateQueueInfo() {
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
          
          // 获取前车数量，如果数据中存在car_position
          if (response.data.car_position !== undefined) {
            const frontCars = response.data.car_position - 1;
            this.frontCarCount = frontCars > 0 ? frontCars : 0;
            
            // 计算进度
            if (this.initialQueueLen === 0 && this.frontCarCount > 0) {
              this.initialQueueLen = this.frontCarCount;
            }
            
            if (this.initialQueueLen > 0) {
              this.progressPercent = ((this.initialQueueLen - this.frontCarCount) / this.initialQueueLen) * 100;
              this.progressPercent = Math.min(99, this.progressPercent); // 确保不超过99%
            } else {
              this.progressPercent = 99; // 如果队列为空或只有当前车辆，显示接近完成
            }
          } else {
            // 如果响应中没有car_position，使用默认值
            console.log('响应中没有car_position数据，使用默认值');
            this.frontCarCount = 0;
            this.progressPercent = 90; // 默认显示90%进度
          }
          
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
          console.log('队列信息:', this.frontCarCount, '前车，进度:', this.progressPercent, '%');
        } else {
          console.log('查询车辆状态失败:', response.message);
          this.debugState = '查询失败: ' + response.message;
          
          // 如果是token无效导致的失败，重定向到登录页
          if (response.message && response.message.includes('token')) {
            this.redirectToLogin();
          }
        }
      } catch (error) {
        console.error('获取队列信息失败:', error);
        this.debugState = '查询异常: ' + (error.message || '未知错误');
      }
    },
    
    async cancelCharging() {
      console.log('取消充电');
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
      }
    }
  }
}
</script>

<style scoped>
.wait-charge-container {
  min-height: 100vh;
  background: linear-gradient(135deg, #f0f4ff 0%, #e8eaf6 100%);
  padding: 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  gap: 20px;
}

.wait-charge-card {
  max-width: 700px;
  width: 100%;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
  border-radius: 20px;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
  overflow: hidden;
  transition: transform 0.3s ease;
}

.wait-charge-card:hover {
  transform: translateY(-5px);
}

.header-section {
  background: linear-gradient(135deg, #ff9800 0%, #f57c00 100%);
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
  display: flex;
  flex-direction: column;
  gap: 25px;
}

.info-card, .progress-section, .action-section {
  background: linear-gradient(135deg, #f8f9ff 0%, #f0f4ff 100%);
  border-radius: 15px;
  padding: 25px;
  border: 1px solid rgba(79, 172, 254, 0.1);
  box-shadow: 0 8px 25px rgba(79, 172, 254, 0.05);
  transition: all 0.3s ease;
}

.info-card:hover, .progress-section:hover, .action-section:hover {
  border-color: #4facfe;
  box-shadow: 0 12px 35px rgba(79, 172, 254, 0.15);
  transform: translateY(-2px);
}

.info-header, .progress-header, .action-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 20px;
  padding-bottom: 15px;
  border-bottom: 2px solid rgba(79, 172, 254, 0.1);
  position: relative;
}

.info-icon, .progress-icon, .action-icon {
  font-size: 1.5rem;
  color: #4facfe;
}

.action-icon {
  color: #ff9800;
}

.info-title, .action-title {
  font-size: 1.2rem;
  font-weight: 600;
  color: #2c3e50;
}

.status-badge {
  position: absolute;
  right: 0;
  top: 50%;
  transform: translateY(-50%);
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 0.8rem;
  font-weight: 600;
}

.status-badge.charging {
  background: linear-gradient(135deg, #ff9800 0%, #f57c00 100%);
  color: white;
  box-shadow: 0 4px 15px rgba(255, 152, 0, 0.3);
}

.progress-header h4 {
  margin: 0;
  font-size: 1.2rem;
  font-weight: 600;
  color: #2c3e50;
}

.info-grid {
  display: grid;
  gap: 15px;
}

.info-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px;
  background: white;
  border-radius: 12px;
  border: 1px solid rgba(79, 172, 254, 0.1);
  transition: all 0.3s ease;
}

.info-item:hover {
  border-color: #4facfe;
  box-shadow: 0 4px 15px rgba(79, 172, 254, 0.1);
  transform: translateY(-1px);
}

.info-item.highlight {
  background: linear-gradient(135deg, #fff3e0 0%, #ffe0b2 100%);
  border-color: #ff9800;
}

.info-item.status {
  background: linear-gradient(135deg, #e3f2fd 0%, #bbdefb 100%);
  border-color: #4facfe;
}

.info-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 500;
  color: #616161;
}

.label-icon {
  font-size: 1.1rem;
  color: #4facfe;
}

.info-value {
  font-weight: 600;
  color: #2c3e50;
  font-size: 1rem;
}

.queue-number {
  font-size: 1.3rem;
  color: #4facfe;
  font-weight: 700;
}

.pile-id {
  font-size: 1.2rem;
  color: #ff9800;
  font-weight: 700;
}

.progress-card {
  background: white;
  border-radius: 12px;
  padding: 20px;
  border: 1px solid rgba(79, 172, 254, 0.1);
}

.progress-bar {
  position: relative;
  height: 30px;
  background: linear-gradient(135deg, #e3f2fd 0%, #f0f4ff 100%);
  border-radius: 15px;
  overflow: hidden;
  margin-bottom: 15px;
  border: 2px solid rgba(79, 172, 254, 0.2);
}

.progress-fill {
  height: 100%;
  background: linear-gradient(135deg, #4CAF50 0%, #66BB6A 100%);
  transition: width 0.8s ease;
  position: relative;
  border-radius: 13px;
}

.progress-text {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  color: white;
  font-weight: 600;
  font-size: 0.9rem;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
}

.progress-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: #2c3e50;
}

.progress-label {
  font-weight: 500;
  color: #616161;
}

.progress-value {
  font-weight: 700;
  color: #4CAF50;
  font-size: 1.2rem;
}

.cancel-info {
  background: white;
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 20px;
  border: 1px solid rgba(255, 152, 0, 0.2);
  border-left: 4px solid #ff9800;
}

.cancel-info p {
  margin: 0 0 10px 0;
  color: #2c3e50;
  font-weight: 500;
}

.cancel-info p:last-child {
  margin-bottom: 0;
}

.warning-text {
  color: #e65100;
  font-size: 0.9rem;
  font-weight: 600;
}

.cancel-button {
  width: 100%;
  padding: 18px;
  background: linear-gradient(135deg, #ff6b6b 0%, #ee5a52 100%);
  color: white;
  border: none;
  border-radius: 15px;
  cursor: pointer;
  font-size: 1.1rem;
  font-weight: 600;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  position: relative;
  overflow: hidden;
}

.cancel-button::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
  transition: left 0.5s ease;
}

.cancel-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 10px 30px rgba(255, 107, 107, 0.4);
}

.cancel-button:hover::before {
  left: 100%;
}

.button-icon {
  font-size: 1.2rem;
}

/* 模态框样式 */
.modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
}

.modal-backdrop {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(5px);
}

.modal-content {
  background: white;
  border-radius: 20px;
  width: 100%;
  max-width: 500px;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.2);
  position: relative;
  z-index: 1001;
  animation: modalSlideIn 0.3s ease;
}

@keyframes modalSlideIn {
  from {
    opacity: 0;
    transform: translateY(-50px) scale(0.9);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.modal-header {
  background: linear-gradient(135deg, #ff6b6b 0%, #ee5a52 100%);
  padding: 20px 25px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-radius: 20px 20px 0 0;
}

.modal-header h4 {
  margin: 0;
  color: white;
  font-size: 1.3rem;
  font-weight: 600;
}

.close-button {
  background: none;
  border: none;
  color: white;
  font-size: 1.5rem;
  cursor: pointer;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s ease;
}

.close-button:hover {
  background: rgba(255, 255, 255, 0.2);
  transform: rotate(90deg);
}

.modal-body {
  padding: 25px;
}

.modal-footer {
  padding: 20px 25px;
  border-top: 1px solid rgba(79, 172, 254, 0.1);
  display: flex;
  gap: 15px;
  justify-content: flex-end;
}

.confirm-card {
  background: linear-gradient(135deg, #ffebee 0%, #ffcdd2 100%);
  border: 1px solid rgba(244, 67, 54, 0.3);
  border-radius: 12px;
  padding: 20px;
  display: flex;
  align-items: flex-start;
  gap: 15px;
}

.confirm-icon {
  font-size: 2rem;
  color: #f44336;
  margin-top: 5px;
}

.confirm-text p {
  margin: 0 0 10px 0;
  color: #2c3e50;
  font-weight: 500;
}

.confirm-warning {
  color: #d32f2f;
  font-size: 0.9rem;
  font-weight: 600;
}

.danger-button, .secondary-button {
  padding: 12px 20px;
  border: none;
  border-radius: 10px;
  cursor: pointer;
  font-size: 0.95rem;
  font-weight: 600;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 120px;
  justify-content: center;
}

.danger-button {
  background: linear-gradient(135deg, #ff6b6b 0%, #ee5a52 100%);
  color: white;
}

.secondary-button {
  background: linear-gradient(135deg, #f5f5f5 0%, #e0e0e0 100%);
  color: #2c3e50;
  border: 1px solid rgba(79, 172, 254, 0.2);
}

.danger-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(255, 107, 107, 0.4);
}

.secondary-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.1);
  border-color: #4facfe;
}

.message {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 15px 20px;
  margin: 20px 30px;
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
  .wait-charge-container {
    padding: 15px;
  }
  
  .content-section {
    padding: 25px 20px;
  }
  
  .info-item {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
  
  .info-value {
    align-self: flex-end;
  }
  
  .status-badge {
    position: static;
    transform: none;
    margin-top: 10px;
    align-self: flex-start;
  }
  
  .info-header {
    flex-wrap: wrap;
  }
  
  .modal-footer {
    flex-direction: column-reverse;
  }
  
  .danger-button, .secondary-button {
    width: 100%;
  }
  
  .header-section {
    padding: 25px 20px 35px;
  }
  
  .progress-text {
    font-size: 0.8rem;
  }
  
  .cancel-info {
    padding: 15px;
  }
}
</style>
  