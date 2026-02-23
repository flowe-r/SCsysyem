<template>
  <div class="charge-container">
    <div class="main-card">
      <div class="header-section" :class="{ 'completed': chargingComplete }">
        <div class="title-icon">{{ chargingComplete ? '✅' : '⚡' }}</div>
        <h3>{{ chargingComplete ? '充电已完成' : '正在充电中' }}</h3>
        <div class="header-decoration"></div>
        <div v-if="!chargingComplete" class="charging-pulse"></div>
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
        
        <div class="status-card">
          <div class="status-header">
            <div class="status-icon">📊</div>
            <span class="status-title">充电状态</span>
          </div>
          <div class="status-grid">
            <div class="status-item">
              <div class="status-label">排队号</div>
              <div class="status-value queue-number">{{ queueNum }}</div>
            </div>
            <div class="status-item">
              <div class="status-label">充电桩号</div>
              <div class="status-value pile-number">{{ pileId }}</div>
            </div>
            <div v-if="!chargingComplete" class="status-item full-width">
              <div class="status-label">预计充电时间</div>
              <div class="status-value estimated-time">
                <span class="time-icon">⏱️</span>{{ estimatedDuration }}
              </div>
            </div>
            <div v-if="chargingComplete" class="status-item full-width">
              <div class="status-label">状态</div>
              <div class="status-value complete-badge">
                <div class="complete-indicator"></div>
                <span class="complete-text">充电已完成</span>
              </div>
            </div>
          </div>
        </div>
        
        <div class="charging-details-card">
          <div class="details-header">
            <div class="details-icon">💰</div>
            <h4>充电详情</h4>
          </div>
          <div class="details-content">
            <div class="detail-item">
              <div class="detail-label">
                <span class="detail-icon">🔋</span>充电量
              </div>
              <div class="detail-value energy-value">
                <span class="value-number">{{ chargeAmount }}</span>
                <span class="value-unit">度</span>
              </div>
            </div>
            <div class="detail-item">
              <div class="detail-label">
                <span class="detail-icon">⏰</span>充电总时长
              </div>
              <div class="detail-value duration-value">{{ chargeDuration }}</div>
            </div>
            <div class="detail-item">
              <div class="detail-label">
                <span class="detail-icon">💡</span>充电费用
              </div>
              <div class="detail-value fee-value">{{ chargeFee }} 元</div>
            </div>
            <div class="detail-item">
              <div class="detail-label">
                <span class="detail-icon">🛠️</span>服务费用
              </div>
              <div class="detail-value fee-value">{{ serviceFee }} 元</div>
            </div>
            <div class="detail-item total-item">
              <div class="detail-label total-label">
                <span class="detail-icon">💎</span>总费用
              </div>
              <div class="detail-value total-value">
                <span class="currency">¥</span>{{ totalFee }}
              </div>
            </div>
          </div>
        </div>
        
        <div class="action-section">
          <template v-if="!chargingComplete">
            <button @click="showEndConfirm = true" class="end-charging-button">
              <span class="button-icon">🛑</span>
              充电结束
            </button>
          </template>
          
          <template v-else>
            <button @click="goToPayment" class="payment-button">
              <span class="button-content">
                <span class="button-icon">💳</span>
                支付账单
              </span>
            </button>
          </template>
        </div>
      </div>
    </div>
    
    <!-- 结束确认对话框 -->
    <div v-if="showEndConfirm" class="modal-overlay" @click="showEndConfirm = false">
      <div class="modal-card" @click.stop>
        <div class="modal-header">
          <div class="modal-icon">⚠️</div>
          <h4>结束充电</h4>
        </div>
        <div class="modal-body">
          <p>是否确认结束充电？结束充电将按照实际充电量收取费用</p>
        </div>
        <div class="modal-actions">
          <button @click="endCharging" class="modal-confirm-button">
            <span class="button-icon">✅</span>
            确定结束
          </button>
          <button @click="showEndConfirm = false" class="modal-cancel-button">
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
  name: 'ChargePage',
  mixins: [navigationUtils],
  data() {
    return {
      queueNum: '',
      pileId: '',
      estimatedDuration: '未知',
      chargeAmount: 0,
      chargeDuration: '0时0分0秒',
      chargeFee: 0,
      serviceFee: 0,
      totalFee: 0,
      billId: '',
      errorMessage: '',
      successMessage: '',
      currentTime: '',
      showEndConfirm: false,
      forceStayInChargePage: false,  // 强制停留在充电页面的标记
      forceStayTimerSet: false,      // 标记是否已设置定时器
      chargingComplete: false,       // 标记充电是否已完成
    }
  },
  created() {
    console.log('ChargePage页面已创建');
    
    // 检查用户是否已登录
    if (!this.checkUserLogin()) {
      return; // 如果未登录，checkUserLogin已经处理了重定向
    }
    
    // 获取充电信息
    this.getChargingInfo();
    
    // 计算预计充电时间
    this.calculateEstimatedDuration();
    
    // 检查是否是从允许充电页面跳转过来的
    // 如果是，我们需要确保状态已经正确设置为"正在充电"
    const prevPage = this.$route.query.from;
    console.log('前一个页面:', prevPage);
    
    if (prevPage === 'allow-charge') {
      // 标记为充电中状态，防止立即被重定向回允许充电页面
      this.forceStayInChargePage = true;
      console.log('检测到来自允许充电页面的跳转，强制停留在充电页面');
      
      // 可选：再次调用开始充电API以确保状态更新
      this.ensureChargingStarted();
    }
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
    // 新增：确保充电已开始的方法
    async ensureChargingStarted() {
      try {
        const { token, carId } = this.getUserInfo();
        
        if (!carId || !token) {
          console.log('缺少car_id或token，无法确保充电已开始');
          return;
        }
        
        console.log('确保充电已开始，再次调用beginCharging, car_id:', carId);
        // 这里调用的API应与AllowChargePage中相同
        const response = await api.post('/user/beginCharging', { car_id: carId }, token);
        
        console.log('确保充电开始响应:', response);
        // 这里不需要处理响应，即使API返回错误也继续执行
      } catch (error) {
        console.error('确保充电开始失败:', error);
        // 这里不抛出错误，继续执行
      }
    },
    
    // 跳转到支付页面的方法
    goToPayment() {
      console.log('手动跳转到支付页面');
      this.redirectToPage('/payment');
    },
    
    async update() {
      await this.updateTime();
      await this.checkCarStateForCharge();
      await this.getChargingState();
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
      // 从store中获取信息
      this.queueNum = this.$store.state.queueNum || 
                     (this.$store.state.charging && this.$store.state.charging.queueNum) || '';
      
      try {
        // 使用getUserInfo获取用户信息
        const { token, carId } = this.getUserInfo();
        
        if (!carId || !token) {
          console.log('缺少car_id或token，无法查询充电信息');
          return;
        }
        
        console.log('查询车辆状态，car_id:', carId);
        const response = await api.post('/user/queryCarState', { car_id: carId }, token);
        
        if (response.code === 1) {
          this.queueNum = response.data.queue_num || this.queueNum;
          this.pileId = response.data.pile_id || '';
          
          // 检查是否充电已完成
          if (response.data.car_state === '充电结束') {
            this.chargingComplete = true;
          }
          
          // 更新store
          try {
            this.$store.commit('setChargingInfo', {
              queueNum: this.queueNum,
            });
            
            // 如果有charging模块，也更新charging模块
            if (this.$store.state.charging) {
              this.$store.commit('charging/setChargingInfo', {
                queueNum: this.queueNum,
              });
            }
          } catch (e) {
            console.error('保存充电信息到store失败:', e);
          }
        }
      } catch (error) {
        console.error('获取充电信息失败:', error);
      }
    },
    
    calculateEstimatedDuration() {
      // 尝试从两个位置获取chargeMode和chargeDegree
      const chargeMode = this.$store.state.chargeMode || 
                        (this.$store.state.charging && this.$store.state.charging.chargeMode) || 
                        (this.$store.state.user && this.$store.state.user.chargeMode) || 
                        '快充';
      const chargeDegree = this.$store.state.chargeDegree || 
                          (this.$store.state.charging && this.$store.state.charging.chargeDegree) || 
                          (this.$store.state.user && this.$store.state.user.chargeDegree) || 
                          0;
      
      const power = chargeMode === '快充' ? 30.0 : 7.0;
      const during = chargeDegree / power;
      
      const hour = Math.floor(during);
      const minute = Math.floor((during - hour) * 60);
      const second = Math.floor((during - hour - minute / 60) * 3600);
      
      this.estimatedDuration = `${hour}小时${minute}分钟${second}秒`;
      
      // 尝试保存到store
      try {
        this.$store.commit('setEstimatedDuration', this.estimatedDuration);
      } catch (e) {
        console.error('保存预计充电时间到store失败:', e);
      }
    },
    
    async getChargingState() {
      try {
        // 使用getUserInfo获取用户信息
        const { token, carId } = this.getUserInfo();
        
        if (!carId || !token) {
          console.log('缺少car_id或token，无法查询充电状态');
          return;
        }
        
        console.log('查询充电状态，car_id:', carId);
        const response = await api.post('/user/getChargingState', { car_id: carId }, token);
        
        if (response.code === 1) {
          this.billId = response.data.bill_id || this.billId;
          this.chargeAmount = response.data.charge_amount ? response.data.charge_amount.toFixed(2) : '0.00';
          
          // 计算时长
          if (response.data.charge_duration !== undefined) {
            const durationValue = response.data.charge_duration;
            let hours, minutes, seconds;
          
            //if (this.chargingComplete) {
              // 充电已完成：数据库返回小时数格式
              //console.log('充电已完成，使用小时数格式:', durationValue);
             // const durationHours = durationValue;
             // hours = Math.floor(durationSeconds / 3600);
              //minutes = Math.floor((durationHours - hours) * 60);
             // seconds = Math.floor(((durationHours - hours) * 60 - minutes) * 60);
            //} else {
              // 正在充电：实时计算返回秒数格式
              console.log('正在充电，使用秒数格式:', durationValue);
              const durationSeconds = Math.floor(durationValue);
              hours = Math.floor(durationSeconds / 3600);
              minutes = Math.floor((durationSeconds % 3600) / 60);
              seconds = durationSeconds % 60;
            //}
            
            this.chargeDuration = `${hours}时${minutes}分${seconds}秒`;
          }
          
          this.chargeFee = response.data.total_charge_fee ? response.data.total_charge_fee.toFixed(2) : '0.00';
          this.serviceFee = response.data.total_service_fee ? response.data.total_service_fee.toFixed(2) : '0.00';
          this.totalFee = response.data.total_fee ? response.data.total_fee.toFixed(2) : '0.00';
          
          // 更新store
          try {
            this.$store.commit('setBillId', this.billId);
            
            // 如果有charging模块，也更新charging模块
            if (this.$store.state.charging) {
              this.$store.commit('charging/setBillId', this.billId);
            }
          } catch (e) {
            console.error('保存账单ID到store失败:', e);
          }
        }
      } catch (error) {
        console.error('获取充电状态失败:', error);
      }
    },
    
    // 为充电页面特别定制的车辆状态检查方法
    async checkCarStateForCharge() {
      // 如果强制停留在充电页面的标记为true，则暂时跳过状态检查
      if (this.forceStayInChargePage) {
        console.log('强制停留在充电页面，跳过本次状态检查');
        // 设置一个定时器，一段时间后取消强制停留标记
        if (!this.forceStayTimerSet) {
          this.forceStayTimerSet = true;
          setTimeout(() => {
            this.forceStayInChargePage = false;
            console.log('取消强制停留在充电页面的标记');
          }, 10000); // 10秒后取消强制停留标记
        }
        return;
      }

      try {
        // 使用getUserInfo获取用户信息
        const { token, carId } = this.getUserInfo();
        
        if (!carId || !token) {
          console.log('缺少car_id或token，无法查询车辆状态');
          return;
        }
        
        console.log('查询车辆状态，car_id:', carId);
        const response = await api.post('/user/queryCarState', { car_id: carId }, token);
        
        if (response.code === 1) {
          const carState = response.data.car_state;
          console.log('当前车辆状态:', carState);
          
          // 检查充电是否已完成，但不自动跳转
          if (carState === '充电结束') {
            console.log('充电已完成，更新UI状态');
            this.chargingComplete = true;
            // 不再自动跳转
            // this.redirectToPage('/payment');
          } else if (carState === '空闲') {
            // 空闲状态则跳转到请求页
            this.redirectToPage('/request');
          } else if (carState === '处于等候区') {
            // 如果状态变为等候区，跳转到等候页
            this.redirectToPage('/wait');
          } else if (carState === '处于充电区') {
            // 如果状态变为充电区，跳转到充电区等待页
            this.redirectToPage('/wait-charge');
          } else if (carState === '允许充电') {
            // 如果状态变为允许充电，跳转到允许充电页
            this.redirectToPage('/allow-charge');
          }
          // 其他状态忽略，保持在充电页面
          else {
            console.log('保持在充电页面，当前状态:', carState);
            // 确保充电完成状态正确
            this.chargingComplete = (carState === '充电结束');
          }
        } else {
          console.log('查询车辆状态失败:', response.message);
          // 如果是token无效导致的失败，重定向到登录页
          if (response.message && response.message.includes('token')) {
            this.redirectToLogin();
          }
        }
      } catch (error) {
        console.error('获取车辆状态失败:', error);
      }
    },
    
    async endCharging() {
      try {
        // 使用getUserInfo获取用户信息
        const { token, carId } = this.getUserInfo();
        
        if (!carId || !token) {
          this.errorMessage = '用户信息不完整，请重新登录';
          setTimeout(() => {
            this.redirectToLogin();
          }, 2000);
          return;
        }
        
        console.log('结束充电请求, car_id:', carId);
        const response = await api.post('/user/endCharging', { car_id: carId }, token);
        
        if (response.code === 1) {
          this.successMessage = '结束充电成功';
          this.chargingComplete = true; // 标记充电已完成
          
          // 不再自动跳转到支付页，而是等待用户点击"支付账单"按钮
          // setTimeout(() => {
          //   this.redirectToPage('/payment');
          // }, 2000);
        } else {
          this.errorMessage = response.message || '结束充电失败';
        }
        
        this.showEndConfirm = false;
      } catch (error) {
        this.errorMessage = '结束充电失败，请稍后重试';
        console.error('结束充电失败:', error);
        this.showEndConfirm = false;
      }
    }
  }
}
</script>

<style scoped>
.charge-container {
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
  background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
  padding: 30px 30px 40px;
  text-align: center;
  position: relative;
  overflow: hidden;
  transition: background 0.5s ease;
}

.header-section.completed {
  background: linear-gradient(135deg, #51cf66 0%, #40c057 100%);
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

.charging-pulse {
  position: absolute;
  bottom: -20px;
  left: 50%;
  transform: translateX(-50%);
  width: 100px;
  height: 40px;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 50px 50px 0 0;
  animation: chargingPulse 2s infinite;
}

@keyframes chargingPulse {
  0%, 100% { opacity: 0.2; width: 100px; }
  50% { opacity: 0.6; width: 150px; }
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

.status-card {
  background: white;
  border-radius: 15px;
  padding: 25px;
  margin-bottom: 25px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
  border: 1px solid #f0f0f0;
}

.status-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 20px;
}

.status-icon {
  font-size: 1.3rem;
  color: #4facfe;
}

.status-title {
  font-size: 1.2rem;
  font-weight: 600;
  color: #2c3e50;
}

.status-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
}

.status-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.status-item.full-width {
  grid-column: 1 / -1;
}

.status-label {
  font-size: 0.9rem;
  color: #7f8c8d;
  font-weight: 500;
}

.status-value {
  font-weight: 600;
  color: #2c3e50;
}

.queue-number, .pile-number {
  font-size: 1.5rem;
  color: #4facfe;
  font-weight: 700;
}

.estimated-time {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #f39c12;
  font-weight: 600;
}

.time-icon {
  font-size: 1.2rem;
}

.complete-badge {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: linear-gradient(135deg, #e8f5e9 0%, #c8e6c9 100%);
  border-radius: 20px;
  width: fit-content;
}

.complete-indicator {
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

.complete-text {
  color: #4caf50;
  font-weight: 600;
}

.charging-details-card {
  background: white;
  border-radius: 15px;
  padding: 25px;
  margin-bottom: 25px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
  border: 1px solid #f0f0f0;
}

.details-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 20px;
  padding-bottom: 15px;
  border-bottom: 2px solid #f8f9fa;
}

.details-icon {
  font-size: 1.5rem;
  color: #f39c12;
}

.details-header h4 {
  margin: 0;
  font-size: 1.3rem;
  font-weight: 600;
  color: #2c3e50;
}

.details-content {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.detail-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px 0;
  border-bottom: 1px solid #f8f9fa;
  transition: background-color 0.3s ease;
}

.detail-item:hover {
  background-color: rgba(79, 172, 254, 0.05);
  border-radius: 8px;
  padding: 15px 10px;
}

.detail-item:last-child {
  border-bottom: none;
}

.detail-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 500;
  color: #5d6d7e;
}

.detail-icon {
  font-size: 1.1rem;
}

.detail-value {
  font-weight: 600;
  color: #2c3e50;
}

.energy-value {
  display: flex;
  align-items: baseline;
  gap: 4px;
}

.value-number {
  font-size: 1.3rem;
  color: #4facfe;
}

.value-unit {
  font-size: 0.9rem;
  color: #7f8c8d;
}

.duration-value {
  color: #8e44ad;
  font-weight: 600;
}

.fee-value {
  color: #e67e22;
  font-weight: 600;
}

.total-item {
  background: linear-gradient(135deg, #f8f9fd 0%, #e3f2fd 100%);
  border-radius: 12px;
  padding: 20px 15px !important;
  border: 2px solid #4facfe;
  box-shadow: 0 4px 15px rgba(79, 172, 254, 0.1);
}

.total-label {
  font-size: 1.1rem;
  font-weight: 600;
  color: #1976d2;
}

.total-value {
  display: flex;
  align-items: baseline;
  gap: 4px;
  font-size: 1.5rem;
  font-weight: 700;
  color: #1976d2;
}

.currency {
  font-size: 1.2rem;
}

.action-section {
  margin-top: 30px;
}

.end-charging-button, .payment-button {
  width: 100%;
  padding: 18px;
  border: none;
  border-radius: 15px;
  cursor: pointer;
  font-size: 1.1rem;
  font-weight: 600;
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.end-charging-button {
  background: linear-gradient(135deg, #ff6b6b 0%, #ee5a52 100%);
  color: white;
  box-shadow: 0 4px 15px rgba(255, 107, 107, 0.3);
}

.payment-button {
  background: linear-gradient(135deg, #51cf66 0%, #40c057 100%);
  color: white;
  box-shadow: 0 4px 15px rgba(81, 207, 102, 0.3);
}

.end-charging-button::before, .payment-button::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
  transition: left 0.5s ease;
}

.end-charging-button:hover, .payment-button:hover {
  transform: translateY(-2px);
}

.end-charging-button:hover {
  box-shadow: 0 8px 25px rgba(255, 107, 107, 0.4);
}

.payment-button:hover {
  box-shadow: 0 8px 25px rgba(81, 207, 102, 0.4);
}

.end-charging-button:hover::before, .payment-button:hover::before {
  left: 100%;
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
  .charge-container {
    padding: 15px;
  }
  
  .content-section {
    padding: 25px 20px;
  }
  
  .header-section {
    padding: 25px 20px 35px;
  }
  
  .status-grid {
    grid-template-columns: 1fr;
    gap: 15px;
  }
  
  .modal-actions {
    flex-direction: column;
  }
  
  .modal-card {
    padding: 25px 20px;
  }
  
  .detail-item {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
  
  .detail-value {
    align-self: flex-end;
  }
}
</style>