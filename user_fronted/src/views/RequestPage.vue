<template>
  <div class="request-container">
    <div class="request-card">
      <div class="header-section">
        <div class="title-icon">⚡</div>
        <h3>提交充电请求</h3>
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
      
      <form @submit.prevent="submitRequest" class="request-form">
        <div class="form-section">
          <div class="form-group slider-group">
            <div class="label-container">
              <label class="form-label">
                <span class="label-icon">🔋</span>
                请求充电量
              </label>
              <div class="charge-display">
                <span class="charge-value">{{ chargeDegree }}</span>
                <span class="charge-unit">度</span>
              </div>
            </div>
            <div class="slider-container">
              <input 
                type="range" 
                v-model.number="chargeDegree" 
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
          
          <div class="form-group mode-group">
            <label class="form-label">
              <span class="label-icon">⚡</span>
              充电模式
            </label>
            <div class="mode-options">
              <label class="mode-option" :class="{ active: chargeMode === '快充' }">
                <input type="radio" v-model="chargeMode" value="快充" />
                <div class="mode-card">
                  <div class="mode-icon fast">🚀</div>
                  <div class="mode-info">
                    <div class="mode-title">快充模式</div>
                    <div class="mode-desc">30 度/小时</div>
                  </div>
                </div>
              </label>
              <label class="mode-option" :class="{ active: chargeMode === '慢充' }">
                <input type="radio" v-model="chargeMode" value="慢充" />
                <div class="mode-card">
                  <div class="mode-icon slow">🐌</div>
                  <div class="mode-info">
                    <div class="mode-title">慢充模式</div>
                    <div class="mode-desc">7 度/小时</div>
                  </div>
                </div>
              </label>
            </div>
          </div>
        </div>
        
        <button type="submit" :disabled="isSubmitting" class="submit-button">
          <span v-if="!isSubmitting" class="button-content">
            <span class="button-icon">⚡</span>
            提交充电请求
          </span>
          <span v-else class="button-content loading">
            <span class="spinner"></span>
            提交中...
          </span>
        </button>
      </form>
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
  name: 'RequestPage',
  mixins: [navigationUtils],
  data() {
    return {
      chargeDegree: 0,
      chargeMode: '快充',
      errorMessage: '',
      successMessage: '',
      currentTime: '',
      capacity: 45.0, // 默认值，会从store中获取
      isSubmitting: false // 防止重复提交
    }
  },
  created() {
    console.log('Request页面已创建');
    
    // 检查用户是否已登录
    if (!this.checkUserLogin()) {
      return;
    }
    
    // 获取用户信息并设置车辆容量
    const { capacity } = this.getUserInfo();
    if (capacity) {
      this.capacity = capacity;
    }
    
    // 获取车辆状态，如果已经在充电流程中，跳转到对应页面
    this.checkCarState();
  },
  mounted() {
    this.updateInterval = setInterval(this.updateTime, 2000);
  },
  beforeUnmount() {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
    }
  },
  methods: {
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
    
    async submitRequest() {
      // 防止重复提交
      if (this.isSubmitting) {
        console.log('请求已在处理中，请勿重复提交');
        return;
      }
      
      if (this.chargeDegree === 0) {
        this.errorMessage = '不能提交0度的充电请求';
        return;
      }
      
      this.isSubmitting = true;
      this.errorMessage = '';
      this.successMessage = '正在提交请求...';
      
      try {
        // 使用统一方法获取用户信息
        const { token, carId } = this.getUserInfo();
        
        if (!carId || !token) {
          this.errorMessage = '用户信息不完整，请重新登录';
          this.successMessage = '';
          console.log('缺少用户信息，即将跳转到登录页');
          setTimeout(() => {
            this.redirectToLogin();
          }, 2000);
          return;
        }
        
        console.log('提交充电请求:', {
          car_id: carId,
          request_amount: this.chargeDegree,
          request_mode: this.chargeMode === '快充' ? 'F' : 'T'
        });
        
        const response = await api.post('/user/chargingRequest', {
          car_id: carId,
          request_amount: this.chargeDegree,
          request_mode: this.chargeMode === '快充' ? 'F' : 'T'
        }, token);
        
        console.log('充电请求响应:', response);
        
        if (response.code === 1) {
          this.successMessage = '充电请求已提交';
          
          // 保存充电信息到store
          try {
            // 尝试保存到根状态
            this.$store.commit('setChargingInfo', {
              chargeDegree: this.chargeDegree,
              chargeMode: this.chargeMode,
              queueNum: response.data.queue_num
            });
            
            // 如果有charging模块，也保存到charging模块
            if (this.$store.state.charging) {
              this.$store.commit('charging/setChargingInfo', {
                chargeDegree: this.chargeDegree,
                chargeMode: this.chargeMode,
                queueNum: response.data.queue_num
              });
            }
            
            // 如果有user模块，也保存到user模块
            if (this.$store.state.user) {
              this.$store.commit('user/setChargingInfo', {
                chargeDegree: this.chargeDegree,
                chargeMode: this.chargeMode,
                queueNum: response.data.queue_num
              });
            }
          } catch (e) {
            console.error('保存充电信息到store失败:', e);
          }
          
          // 根据车辆状态跳转
          if (response.data && response.data.car_state) {
            const carState = response.data.car_state;
            console.log('请求后车辆状态:', carState);
            
            // 使用统一处理方法
            this.handleCarState(carState);
          } else {
            console.error('响应中没有车辆状态信息');
            // 可以尝试重新查询车辆状态
            setTimeout(() => {
              this.checkCarState();
            }, 1000);
          }
        } else {
          this.errorMessage = response.message || '提交请求失败';
          this.successMessage = '';
          
          // 如果是token无效，跳转到登录页
          if (response.message && response.message.includes('token')) {
            setTimeout(() => {
              this.redirectToLogin();
            }, 2000);
          }
        }
      } catch (error) {
        this.errorMessage = '提交充电请求失败，请稍后重试';
        this.successMessage = '';
        console.error('提交充电请求失败:', error);
      } finally {
        this.isSubmitting = false;
      }
    }
  }
}
</script>

<style scoped>
.request-container {
  min-height: 100vh;
  background: linear-gradient(135deg, #f0f4ff 0%, #e8eaf6 100%);
  padding: 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 20px;
}

.request-card {
  max-width: 500px;
  width: 100%;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
  border-radius: 20px;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
  overflow: hidden;
  transition: transform 0.3s ease;
}

.request-card:hover {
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

.request-form {
  padding: 30px;
}

.form-section {
  margin-bottom: 30px;
}

.form-group {
  margin-bottom: 25px;
}

.form-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  color: #2c3e50;
  margin-bottom: 15px;
  font-size: 1.1rem;
}

.label-icon {
  font-size: 1.2rem;
}

.slider-group .label-container {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 15px;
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

.mode-options {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 15px;
}

.mode-option {
  cursor: pointer;
  display: block;
}

.mode-option input[type="radio"] {
  display: none;
}

.mode-card {
  background: white;
  border: 2px solid #e3f2fd;
  border-radius: 15px;
  padding: 20px;
  display: flex;
  align-items: center;
  gap: 12px;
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
  font-size: 1.8rem;
  display: flex;
  align-items: center;
  justify-content: center;
}

.mode-info {
  flex: 1;
}

.mode-title {
  font-weight: 600;
  font-size: 1rem;
  margin-bottom: 4px;
}

.mode-desc {
  font-size: 0.85rem;
  opacity: 0.8;
}

.submit-button {
  width: 100%;
  padding: 18px;
  background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
  color: white;
  border: none;
  border-radius: 15px;
  cursor: pointer;
  font-size: 1.1rem;
  font-weight: 600;
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
}

.submit-button::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
  transition: left 0.5s ease;
}

.submit-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 10px 30px rgba(79, 172, 254, 0.4);
}

.submit-button:hover::before {
  left: 100%;
}

.submit-button:disabled {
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
  .request-container {
    padding: 15px;
  }
  
  .mode-options {
    grid-template-columns: 1fr;
  }
  
  .mode-card {
    padding: 15px;
  }
  
  .header-section {
    padding: 25px 20px 35px;
  }
  
  .request-form {
    padding: 25px 20px;
  }
  
  .charge-value {
    font-size: 1.5rem;
  }
}
</style>