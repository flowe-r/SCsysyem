<template>
  <div class="settings-container">
    <div class="settings-card">
      <div class="header-section">
        <div class="title-icon">⚙️</div>
        <h3>更改车辆信息</h3>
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
        <form @submit.prevent="updateCapacity" class="settings-form">
          <div class="form-section">
            <div class="section-header">
              <div class="section-icon">🔋</div>
              <h4>电池容量设置</h4>
            </div>
            
            <div class="form-group slider-group">
              <div class="label-container">
                <label class="form-label">
                  <span class="label-icon">⚡</span>
                  电车总容量
                </label>
                <div class="capacity-display">
                  <span class="capacity-value">{{ capacity }}</span>
                  <span class="capacity-unit">度</span>
                </div>
              </div>
              
              <div class="slider-container">
                <input 
                  type="range" 
                  v-model.number="capacity" 
                  min="15.0" 
                  max="150.0" 
                  step="0.1" 
                  class="capacity-slider"
                />
                <div class="slider-track-info">
                  <span class="track-label">15.0</span>
                  <span class="track-label">150.0</span>
                </div>
              </div>
              
              <div class="capacity-info">
                <div class="info-item">
                  <span class="info-label">最小容量:</span>
                  <span class="info-value">15.0 度</span>
                </div>
                <div class="info-item">
                  <span class="info-label">最大容量:</span>
                  <span class="info-value">150.0 度</span>
                </div>
                <div class="info-item highlight">
                  <span class="info-label">当前设置:</span>
                  <span class="info-value">{{ capacity }} 度</span>
                </div>
              </div>
            </div>
            
            <button type="submit" :disabled="isUpdating" class="update-button">
              <span v-if="!isUpdating" class="button-content">
                <span class="button-icon">🔄</span>
                更改容量
              </span>
              <span v-else class="button-content loading">
                <span class="spinner"></span>
                更新中...
              </span>
            </button>
          </div>
        </form>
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
  name: 'CarSettingsPage',
  mixins: [navigationUtils],
  data() {
    return {
      capacity: 45.0,
      errorMessage: '',
      successMessage: '',
      currentTime: '',
      isUpdating: false
    }
  },
  created() {
    console.log('CarSettingsPage页面已创建');
    
    // 使用统一方法检查用户是否已登录
    if (!this.checkUserLogin()) {
      return; // 如果未登录，checkUserLogin已经处理了重定向
    }
    
    // 获取当前车辆容量
    this.getCarCapacity();
    
    // 开始更新时间
    this.updateTime();
  },
  mounted() {
    this.updateInterval = setInterval(this.updateTime, 10000);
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
    
    getCarCapacity() {
      // 使用统一方法获取用户信息
      const { capacity } = this.getUserInfo();
      
      // 设置当前容量
      if (capacity) {
        this.capacity = capacity;
        console.log('获取到车辆容量:', this.capacity);
      } else {
        console.log('未找到车辆容量信息，使用默认值');
      }
    },
    
    async updateCapacity() {
      // 防止重复提交
      if (this.isUpdating) {
        return;
      }
      
      // 验证容量
      if (this.capacity < 15.0) {
        this.errorMessage = '电车电池容量不能小于15.0度';
        return;
      }
      
      this.isUpdating = true;
      this.errorMessage = '';
      this.successMessage = '正在更新...';
      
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
        
        console.log('更新车辆容量:', {
          car_id: carId,
          capacity: this.capacity
        });
        
        const response = await api.post('/user/changeCapacity', {
          car_id: carId,
          capacity: this.capacity
        }, token);
        
        if (response.code === 1) {
          this.successMessage = '修改成功';
          
          // 更新store中的容量
          try {
            // 1. 更新根状态
            this.$store.commit('setCapacity', this.capacity);
            
            // 2. 如果有user模块，也更新user模块
            if (this.$store.state.user) {
              this.$store.commit('user/setCapacity', this.capacity);
            }
          } catch (e) {
            console.error('更新store中的容量失败:', e);
          }
        } else {
          this.errorMessage = response.message || '修改失败';
          this.successMessage = '';
          
          // 如果是token无效，跳转到登录页
          if (response.message && response.message.includes('token')) {
            setTimeout(() => {
              this.redirectToLogin();
            }, 2000);
          }
        }
      } catch (error) {
        this.errorMessage = '修改失败，请稍后重试';
        this.successMessage = '';
        console.error('修改车辆容量失败:', error);
      } finally {
        this.isUpdating = false;
      }
    }
  }
}
</script>

<style scoped>
.settings-container {
  min-height: 100vh;
  background: linear-gradient(135deg, #f0f4ff 0%, #e8eaf6 100%);
  padding: 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 20px;
}

.settings-card {
  max-width: 600px;
  width: 100%;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
  border-radius: 20px;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
  overflow: hidden;
  transition: transform 0.3s ease;
}

.settings-card:hover {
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
}

.settings-form {
  width: 100%;
}

.form-section {
  background: linear-gradient(135deg, #f8f9ff 0%, #f0f4ff 100%);
  border-radius: 15px;
  padding: 25px;
  border: 1px solid rgba(79, 172, 254, 0.1);
  box-shadow: 0 8px 25px rgba(79, 172, 254, 0.05);
}

.section-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 25px;
  padding-bottom: 15px;
  border-bottom: 2px solid rgba(79, 172, 254, 0.1);
}

.section-icon {
  font-size: 1.5rem;
  color: #4facfe;
}

.section-header h4 {
  margin: 0;
  font-size: 1.3rem;
  font-weight: 600;
  color: #2c3e50;
}

.form-group {
  margin-bottom: 30px;
}

.label-container {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 20px;
}

.form-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  color: #2c3e50;
  font-size: 1.1rem;
}

.label-icon {
  font-size: 1.2rem;
  color: #4facfe;
}

.capacity-display {
  text-align: right;
}

.capacity-value {
  font-size: 2.5rem;
  font-weight: 700;
  color: #4facfe;
}

.capacity-unit {
  font-size: 1.2rem;
  color: #7f8c8d;
  margin-left: 5px;
}

.slider-container {
  position: relative;
  margin-bottom: 25px;
}

.capacity-slider {
  width: 100%;
  height: 10px;
  border-radius: 5px;
  background: linear-gradient(to right, #e3f2fd 0%, #4facfe 100%);
  outline: none;
  -webkit-appearance: none;
  cursor: pointer;
  transition: all 0.3s ease;
}

.capacity-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
  cursor: pointer;
  box-shadow: 0 6px 15px rgba(79, 172, 254, 0.4);
  transition: all 0.3s ease;
}

.capacity-slider::-webkit-slider-thumb:hover {
  transform: scale(1.2);
  box-shadow: 0 8px 20px rgba(79, 172, 254, 0.6);
}

.capacity-slider::-moz-range-thumb {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
  cursor: pointer;
  border: none;
  box-shadow: 0 6px 15px rgba(79, 172, 254, 0.4);
}

.slider-track-info {
  display: flex;
  justify-content: space-between;
  margin-top: 10px;
  font-size: 0.9rem;
  color: #7f8c8d;
  font-weight: 500;
}

.capacity-info {
  background: white;
  border-radius: 12px;
  padding: 20px;
  border: 1px solid rgba(79, 172, 254, 0.1);
  box-shadow: 0 4px 15px rgba(79, 172, 254, 0.05);
}

.info-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid rgba(79, 172, 254, 0.1);
}

.info-item:last-child {
  border-bottom: none;
}

.info-item.highlight {
  background: linear-gradient(135deg, #e3f2fd 0%, #bbdefb 100%);
  margin: 10px -15px -15px;
  padding: 15px;
  border-radius: 0 0 12px 12px;
  font-weight: 600;
  color: #1976d2;
}

.info-label {
  font-weight: 500;
  color: #616161;
}

.info-value {
  font-weight: 600;
  color: #2c3e50;
}

.info-item.highlight .info-label,
.info-item.highlight .info-value {
  color: #1976d2;
}

.update-button {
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
  margin-top: 20px;
}

.update-button::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
  transition: left 0.5s ease;
}

.update-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 10px 30px rgba(79, 172, 254, 0.4);
}

.update-button:hover::before {
  left: 100%;
}

.update-button:disabled {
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
  .settings-container {
    padding: 15px;
  }
  
  .content-section {
    padding: 25px 20px;
  }
  
  .form-section {
    padding: 20px;
  }
  
  .label-container {
    flex-direction: column;
    align-items: flex-start;
    gap: 15px;
  }
  
  .capacity-display {
    text-align: left;
  }
  
  .capacity-value {
    font-size: 2rem;
  }
  
  .header-section {
    padding: 25px 20px 35px;
  }
  
  .info-item {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
  
  .info-value {
    align-self: flex-end;
  }
}
</style>