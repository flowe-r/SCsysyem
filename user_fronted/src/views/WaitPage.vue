<template>
  <div class="wait-container">
    <div class="wait-card">
      <div class="header-section">
        <div class="title-icon">⏳</div>
        <h3>等待叫号</h3>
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
            <div v-if="pileId" class="info-item">
              <div class="info-label">
                <span class="label-icon">🔌</span>
                充电桩号
              </div>
              <div class="info-value">{{ pileId }}</div>
            </div>
            <div class="info-item status">
              <div class="info-label">
                <span class="label-icon">📊</span>
                状态
              </div>
              <div class="info-value">{{ debugState || '等候区等待中' }}</div>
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
            <div class="action-icon">🛠️</div>
            <span class="action-title">操作选项</span>
          </div>
          <div class="button-grid">
            <button @click="showChangeMode = true" class="action-button">
              <span class="button-icon">🔄</span>
              修改充电模式
            </button>
            <button @click="showChangeAmount = true" class="action-button">
              <span class="button-icon">⚖️</span>
              修改充电量
            </button>
            <button @click="showCancelConfirm = true" class="danger-button">
              <span class="button-icon">❌</span>
              取消本次充电
            </button>
          </div>
        </div>
      </div>
    </div>
    
    <!-- 修改充电模式对话框 -->
    <div v-if="showChangeMode" class="modal">
      <div class="modal-backdrop" @click="showChangeMode = false"></div>
      <div class="modal-content">
        <div class="modal-header">
          <h4>修改充电模式</h4>
          <button @click="showChangeMode = false" class="close-button">×</button>
        </div>
        <div class="modal-body">
          <div class="mode-options">
            <label class="mode-option" :class="{ active: newChargeMode === '快充' }">
              <input type="radio" v-model="newChargeMode" value="快充" />
              <div class="mode-card">
                <div class="mode-icon fast">🚀</div>
                <div class="mode-info">
                  <div class="mode-title">快充模式</div>
                  <div class="mode-desc">30 度/小时</div>
                </div>
              </div>
            </label>
            <label class="mode-option" :class="{ active: newChargeMode === '慢充' }">
              <input type="radio" v-model="newChargeMode" value="慢充" />
              <div class="mode-card">
                <div class="mode-icon slow">🐌</div>
                <div class="mode-info">
                  <div class="mode-title">慢充模式</div>
                  <div class="mode-desc">7 度/小时</div>
                </div>
              </div>
            </label>
          </div>
          <div class="warning-card">
            <div class="warning-icon">⚠️</div>
            <span class="warning-text">修改充电模式将重新生成排队号，并排到队列末尾</span>
          </div>
        </div>
        <div class="modal-footer">
          <button @click="changeChargingMode" class="primary-button">
            <span class="button-icon">✅</span>
            确定修改
          </button>
          <button @click="showChangeMode = false" class="secondary-button">
            <span class="button-icon">↩️</span>
            返回
          </button>
        </div>
      </div>
    </div>
    
    <!-- 修改充电量对话框 -->
    <div v-if="showChangeAmount" class="modal">
      <div class="modal-backdrop" @click="showChangeAmount = false"></div>
      <div class="modal-content">
        <div class="modal-header">
          <h4>修改充电量</h4>
          <button @click="showChangeAmount = false" class="close-button">×</button>
        </div>
        <div class="modal-body">
          <div class="form-group slider-group">
            <div class="label-container">
              <label class="form-label">
                <span class="label-icon">🔋</span>
                请求充电量
              </label>
              <div class="charge-display">
                <span class="charge-value">{{ newChargeDegree }}</span>
                <span class="charge-unit">度</span>
              </div>
            </div>
            <div class="slider-container">
              <input 
                type="range" 
                v-model.number="newChargeDegree" 
                min="0" 
                :max="capacity" 
                step="0.1" 
                class="charge-slider"
              />
              <div class="slider-track-info">
                <span class="track-label">0</span>
                <span class="track-label">{{ capacity }}</span>
              </div>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button @click="changeChargingAmount" class="primary-button">
            <span class="button-icon">✅</span>
            确定修改
          </button>
          <button @click="showChangeAmount = false" class="secondary-button">
            <span class="button-icon">↩️</span>
            返回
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
              <p class="confirm-warning">取消充电请求本次排队号作废</p>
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
  name: 'WaitPage',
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
      showChangeMode: false,
      showChangeAmount: false,
      progressPercent: 0,
      capacity: 45.0,
      newChargeMode: '快充',
      newChargeDegree: 0,
      debugState: ''
    }
  },
  created() {
    console.log('WaitPage页面已创建');
    
    // 检查用户是否已登录
    if (!this.checkUserLogin()) {
      return;
    }
    
    // 获取充电信息
    this.getChargingInfo();
    
    // 获取用户信息中的电池容量
    const { capacity } = this.getUserInfo();
    this.capacity = capacity;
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
      
      // 初始化修改对话框中的值
      this.newChargeMode = this.chargeMode;
      this.newChargeDegree = this.chargeDegree;
      
      // 立即从API获取最新信息
      await this.updateQueueInfo();
    },
    
    async updateQueueInfo() {
      try {
        // 获取用户信息
        const { token, carId } = this.getUserInfo();
        
        if (!carId || !token) {
          console.log('缺少car_id或token，无法查询充电信息');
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
          this.debugState = response.data.car_state || '等候区等待中';
          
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
          // 如果是token无效导致的失败，重定向到登录页
          if (response.message && response.message.includes('token')) {
            this.redirectToLogin();
          }
        }
      } catch (error) {
        console.error('获取队列信息失败:', error);
      }
    },
    
    async changeChargingMode() {
      try {
        // 获取用户信息
        const { token, carId } = this.getUserInfo();
        
        if (!carId || !token) {
          this.errorMessage = '用户信息不完整，请重新登录';
          setTimeout(() => {
            this.redirectToLogin();
          }, 2000);
          return;
        }
        
        console.log('发送修改充电模式请求, car_id:', carId, '新模式:', this.newChargeMode);
        const response = await api.post('/user/changeChargingMode', {
          car_id: carId,
          request_mode: this.newChargeMode === '快充' ? 'F' : 'T'
        }, token);
        
        console.log('修改充电模式响应:', response);
        
        if (response.code === 1) {
          this.successMessage = '修改充电模式成功';
          this.chargeMode = this.newChargeMode;
          
          // 更新store
          try {
            // 尝试保存到根状态
            this.$store.commit('setChargingInfo', {
              chargeMode: this.chargeMode
            });
            
            // 如果有user模块，也保存到user模块
            if (this.$store.state.user) {
              this.$store.commit('user/setChargingInfo', {
                chargeMode: this.chargeMode
              });
            }
          } catch (e) {
            console.error('保存充电信息到store失败:', e);
          }
          
          // 立即更新队列信息
          await this.updateQueueInfo();
        } else {
          this.errorMessage = response.message || '修改充电模式失败';
        }
        
        this.showChangeMode = false;
      } catch (error) {
        this.errorMessage = '修改充电模式失败，请稍后重试';
        console.error('修改充电模式失败:', error);
        this.showChangeMode = false;
      }
    },
    
    async changeChargingAmount() {
      try {
        // 获取用户信息
        const { token, carId } = this.getUserInfo();
        
        if (!carId || !token) {
          this.errorMessage = '用户信息不完整，请重新登录';
          setTimeout(() => {
            this.redirectToLogin();
          }, 2000);
          return;
        }
        
        console.log('发送修改充电量请求, car_id:', carId, '新充电量:', this.newChargeDegree);
        const response = await api.post('/user/changeChargingAmount', {
          car_id: carId,
          request_amount: this.newChargeDegree
        }, token);
        
        console.log('修改充电量响应:', response);
        
        if (response.code === 1) {
          this.successMessage = '修改充电量成功';
          this.chargeDegree = this.newChargeDegree;
          
          // 更新store
          try {
            // 尝试保存到根状态
            this.$store.commit('setChargingInfo', {
              chargeDegree: this.chargeDegree
            });
            
            // 如果有user模块，也保存到user模块
            if (this.$store.state.user) {
              this.$store.commit('user/setChargingInfo', {
                chargeDegree: this.chargeDegree
              });
            }
          } catch (e) {
            console.error('保存充电信息到store失败:', e);
          }
        } else {
          this.errorMessage = response.message || '修改充电量失败';
        }
        
        this.showChangeAmount = false;
      } catch (error) {
        this.errorMessage = '修改充电量失败，请稍后重试';
        console.error('修改充电量失败:', error);
        this.showChangeAmount = false;
      }
    },
    
    async cancelCharging() {
      try {
        // 获取用户信息
        const { token, carId } = this.getUserInfo();
        
        if (!carId || !token) {
          this.errorMessage = '用户信息不完整，请重新登录';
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
        }
        
        this.showCancelConfirm = false;
      } catch (error) {
        this.errorMessage = '取消充电请求失败，请稍后重试';
        console.error('取消充电请求失败:', error);
        this.showCancelConfirm = false;
      }
    }
  }
}
</script>

<style scoped>
.wait-container {
  min-height: 100vh;
  background: linear-gradient(135deg, #f0f4ff 0%, #e8eaf6 100%);
  padding: 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  gap: 20px;
}

.wait-card {
  max-width: 700px;
  width: 100%;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
  border-radius: 20px;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
  overflow: hidden;
  transition: transform 0.3s ease;
}

.wait-card:hover {
  transform: translateY(-5px);
}

.header-section {
  background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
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
}

.info-icon, .progress-icon, .action-icon {
  font-size: 1.5rem;
  color: #4facfe;
}

.info-title, .action-title {
  font-size: 1.2rem;
  font-weight: 600;
  color: #2c3e50;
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
  background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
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
  color: #4facfe;
  font-size: 1.2rem;
}

.button-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 15px;
}

.action-button, .danger-button {
  padding: 15px 20px;
  border: none;
  border-radius: 12px;
  cursor: pointer;
  font-size: 1rem;
  font-weight: 600;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  position: relative;
  overflow: hidden;
}

.action-button {
  background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
  color: white;
}

.danger-button {
  background: linear-gradient(135deg, #ff6b6b 0%, #ee5a52 100%);
  color: white;
}

.action-button::before, .danger-button::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
  transition: left 0.5s ease;
}

.action-button:hover, .danger-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 25px rgba(79, 172, 254, 0.4);
}

.danger-button:hover {
  box-shadow: 0 8px 25px rgba(255, 107, 107, 0.4);
}

.action-button:hover::before, .danger-button:hover::before {
  left: 100%;
}

.button-icon {
  font-size: 1.1rem;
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
  background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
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

.mode-options {
  display: grid;
  gap: 15px;
  margin-bottom: 20px;
}

.mode-option {
  cursor: pointer;
  display: block;
}

.mode-option input[type="radio"] {
  display: none;
}

.mode-card {
  background: linear-gradient(135deg, #f8f9ff 0%, #f0f4ff 100%);
  border: 2px solid rgba(79, 172, 254, 0.2);
  border-radius: 15px;
  padding: 20px;
  display: flex;
  align-items: center;
  gap: 15px;
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
}

.mode-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(79, 172, 254, 0.1), transparent);
  transition: left 0.5s ease;
}

.mode-option:hover .mode-card {
  border-color: #4facfe;
  transform: translateY(-2px);
  box-shadow: 0 8px 25px rgba(79, 172, 254, 0.15);
}

.mode-option:hover .mode-card::before {
  left: 100%;
}

.mode-option.active .mode-card {
  border-color: #4facfe;
  background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
  color: white;
  box-shadow: 0 8px 25px rgba(79, 172, 254, 0.3);
}

.mode-icon {
  font-size: 2rem;
  display: flex;
  align-items: center;
  justify-content: center;
}

.mode-info {
  flex: 1;
}

.mode-title {
  font-weight: 600;
  font-size: 1.1rem;
  margin-bottom: 5px;
}

.mode-desc {
  font-size: 0.9rem;
  opacity: 0.8;
}

.warning-card {
  background: linear-gradient(135deg, #fff3e0 0%, #ffe0b2 100%);
  border: 1px solid rgba(255, 152, 0, 0.3);
  border-radius: 12px;
  padding: 15px;
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 20px;
}

.warning-icon {
  font-size: 1.3rem;
  color: #ff9800;
}

.warning-text {
  color: #e65100;
  font-size: 0.9rem;
  font-weight: 500;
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

.primary-button, .secondary-button {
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

.primary-button {
  background: linear-gradient(135deg, #4CAF50 0%, #66BB6A 100%);
  color: white;
}

.secondary-button {
  background: linear-gradient(135deg, #f5f5f5 0%, #e0e0e0 100%);
  color: #2c3e50;
  border: 1px solid rgba(79, 172, 254, 0.2);
}

.primary-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(76, 175, 80, 0.4);
}

.secondary-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.1);
  border-color: #4facfe;
}

/* 滑块样式 */
.form-group {
  margin-bottom: 20px;
}

.label-container {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 15px;
}

.form-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  color: #2c3e50;
  font-size: 1rem;
}

.charge-display {
  text-align: right;
}

.charge-value {
  font-size: 2rem;
  font-weight: 700;
  color: #4facfe;
}

.charge-unit {
  font-size: 1rem;
  color: #7f8c8d;
  margin-left: 4px;
}

.slider-container {
  position: relative;
}

.charge-slider {
  width: 100%;
  height: 8px;
  border-radius: 5px;
  background: linear-gradient(to right, #e3f2fd 0%, #4facfe 100%);
  outline: none;
  -webkit-appearance: none;
  cursor: pointer;
  transition: all 0.3s ease;
}

.charge-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
  cursor: pointer;
  box-shadow: 0 4px 12px rgba(79, 172, 254, 0.4);
  transition: all 0.3s ease;
}

.charge-slider::-webkit-slider-thumb:hover {
  transform: scale(1.2);
  box-shadow: 0 6px 16px rgba(79, 172, 254, 0.6);
}

.charge-slider::-moz-range-thumb {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
  cursor: pointer;
  border: none;
  box-shadow: 0 4px 12px rgba(79, 172, 254, 0.4);
}

.slider-track-info {
  display: flex;
  justify-content: space-between;
  margin-top: 8px;
  font-size: 0.9rem;
  color: #7f8c8d;
}

.track-label {
  font-weight: 500;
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
  .wait-container {
    padding: 15px;
  }
  
  .content-section {
    padding: 25px 20px;
  }
  
  .button-grid {
    grid-template-columns: 1fr;
  }
  
  .info-item {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
  
  .info-value {
    align-self: flex-end;
  }
  
  .label-container {
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
  }
  
  .charge-display {
    text-align: left;
  }
  
  .modal-footer {
    flex-direction: column-reverse;
  }
  
  .primary-button, .secondary-button {
    width: 100%;
  }
  
  .header-section {
    padding: 25px 20px 35px;
  }
  
  .progress-text {
    font-size: 0.8rem;
  }
}
</style>