<template>
  <div class="payment-container">
    <div class="payment-card">
      <div class="header-section">
        <div class="title-icon">{{ paymentComplete ? '✅' : '💳' }}</div>
        <h3>{{ paymentComplete ? '支付成功' : '结束充电并缴费' }}</h3>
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
        <div class="bill-details" v-if="!paymentComplete">
          <div class="bill-header">
            <div class="bill-icon">📄</div>
            <span class="bill-title">充电账单详情</span>
          </div>
          <div class="detail-grid">
            <div class="detail-item">
              <div class="label">账单流水号</div>
              <div class="value">{{ billId }}</div>
            </div>
            
            <div class="detail-item">
              <div class="label">车牌号</div>
              <div class="value">{{ carId }}</div>
            </div>
            
            <div class="detail-item">
              <div class="label">账单日期</div>
              <div class="value">{{ billDate }}</div>
            </div>
            
            <div class="detail-item">
              <div class="label">充电起始时间</div>
              <div class="value">{{ startTime }}</div>
            </div>
            
            <div class="detail-item">
              <div class="label">充电结束时间</div>
              <div class="value">{{ endTime }}</div>
            </div>
            
            <div class="detail-item highlight">
              <div class="label">
                <span class="label-icon">🔋</span>
                充电量
              </div>
              <div class="value">{{ chargeAmount }} 度</div>
            </div>
            
            <div class="detail-item">
              <div class="label">充电总时长</div>
              <div class="value">{{ chargeDuration }}</div>
            </div>
            
            <div class="detail-item">
              <div class="label">充电费用</div>
              <div class="value">{{ chargeFee }} 元</div>
            </div>
            
            <div class="detail-item">
              <div class="label">服务费用</div>
              <div class="value">{{ serviceFee }} 元</div>
            </div>
            
            <div class="detail-item total">
              <div class="label">总费用</div>
              <div class="value">{{ totalFee }} 元</div>
            </div>
          </div>
        </div>
        
        <div class="payment-success" v-if="paymentComplete">
          <div class="success-icon">
            <div class="success-checkmark">✓</div>
          </div>
          <h4>支付成功！</h4>
          <p>感谢您使用我们的充电服务</p>
          <div class="total-paid">
            <span class="paid-label">支付金额</span>
            <span class="paid-amount">{{ totalFee }} 元</span>
          </div>
        </div>
        
        <button v-if="!paymentComplete" @click="payBill" :disabled="isProcessing" class="primary-button">
          <span v-if="!isProcessing" class="button-content">
            <span class="button-icon">💳</span>
            确认支付
          </span>
          <span v-else class="button-content loading">
            <span class="spinner"></span>
            处理中...
          </span>
        </button>
        <button v-else @click="returnToHome" class="return-button">
          <span class="button-content">
            <span class="button-icon">🏠</span>
            返回大厅
          </span>
        </button>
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
  name: 'PaymentPage',
  mixins: [navigationUtils],
  data() {
    return {
      billId: '',
      carId: '',
      billDate: '',
      startTime: '',
      endTime: '',
      chargeAmount: 0,
      chargeDuration: '0时0分0秒',
      chargeFee: 0,
      serviceFee: 0,
      totalFee: 0,
      errorMessage: '',
      successMessage: '',
      currentTime: '',
      paymentComplete: false, // 标记支付是否已完成
      isProcessing: false     // 防止重复提交
    }
  },
  created() {
    console.log('PaymentPage页面已创建');
    
    // 使用统一方法检查用户是否已登录
    if (!this.checkUserLogin()) {
      return; // 如果未登录，checkUserLogin已经处理了重定向
    }
    
    // 获取充电状态
    this.getChargingState();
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
    // 新增：返回大厅方法
    returnToHome() {
      console.log('返回大厅');
      this.redirectToPage('/request');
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
    
    async getChargingState() {
      try {
        // 使用统一方法获取用户信息
        const { token, carId } = this.getUserInfo();
        
        if (!carId || !token) {
          console.log('缺少car_id或token，无法查询充电状态');
          return;
        }
        
        console.log('查询充电状态，car_id:', carId);
        const response = await api.post('/user/getChargingState', { car_id: carId }, token);
        
        if (response.code === 1) {
          this.billId = response.data.bill_id;
          this.carId = response.data.car_id || carId; // 使用响应中的car_id或从store获取的car_id
          this.billDate = response.data.bill_date;
          this.startTime = response.data.start_time;
          this.endTime = response.data.end_time;
          this.chargeAmount = response.data.charge_amount ? response.data.charge_amount.toFixed(2) : '0.00';
          
          // 计算时长
          if (response.data.charge_duration !== undefined) {
            const durationHours = response.data.charge_duration;
            const hours = Math.floor(durationHours/3600);
            const minutes = Math.floor((durationHours % 3600) / 60);
            const seconds = Math.floor(durationHours % 60);
            this.chargeDuration = `${hours}时${minutes}分${seconds}秒`;
          }
          
          this.chargeFee = response.data.total_charge_fee ? response.data.total_charge_fee.toFixed(2) : '0.00';
          this.serviceFee = response.data.total_service_fee ? response.data.total_service_fee.toFixed(2) : '0.00';
          this.totalFee = response.data.total_fee ? response.data.total_fee.toFixed(2) : '0.00';
          
          // 保存账单ID到store
          try {
            // 尝试保存到根状态
            this.$store.commit('setBillId', this.billId);
            
            // 如果有charging模块，也保存到charging模块
            if (this.$store.state.charging) {
              this.$store.commit('charging/setBillId', this.billId);
            }
          } catch (e) {
            console.error('保存账单ID到store失败:', e);
          }
        } else {
          console.log('获取充电状态失败:', response.message);
          // 如果是token无效导致的失败，重定向到登录页
          if (response.message && response.message.includes('token')) {
            this.redirectToLogin();
          }
        }
      } catch (error) {
        console.error('获取充电状态失败:', error);
        this.errorMessage = '获取账单信息失败，请稍后重试';
      }
    },
    
    async payBill() {
      // 防止重复提交
      if (this.isProcessing) {
        return;
      }
      
      this.isProcessing = true;
      this.errorMessage = '';
      this.successMessage = '正在处理支付...';
      
      try {
        // 使用统一方法获取用户信息
        const { token } = this.getUserInfo();
        
        if (!this.billId || !token) {
          this.errorMessage = '账单信息不完整，请稍后重试';
          this.successMessage = '';
          this.isProcessing = false;
          return;
        }
        
        console.log('发送支付请求, bill_id:', this.billId);
        const response = await api.post('/user/getPayBill', { bill_id: this.billId }, token);
        
        if (response.code === 1) {
          this.successMessage = '支付成功！充电完成，欢迎下次使用';
          this.paymentComplete = true; // 标记支付已完成
          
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
          
          // 不再自动跳转，等待用户点击"返回大厅"按钮
        } else {
          this.errorMessage = response.message || '支付失败';
          this.successMessage = '';
        }
      } catch (error) {
        this.errorMessage = '支付失败，请稍后重试';
        this.successMessage = '';
        console.error('支付失败:', error);
      } finally {
        this.isProcessing = false;
      }
    }
  }
}
</script>

<style scoped>
.payment-container {
  min-height: 100vh;
  background: linear-gradient(135deg, #f0f4ff 0%, #e8eaf6 100%);
  padding: 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 20px;
}

.payment-card {
  max-width: 600px;
  width: 100%;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
  border-radius: 20px;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
  overflow: hidden;
  transition: transform 0.3s ease;
}

.payment-card:hover {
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

.bill-details {
  background: linear-gradient(135deg, #f8f9ff 0%, #f0f4ff 100%);
  border-radius: 15px;
  padding: 25px;
  margin-bottom: 25px;
  border: 1px solid rgba(79, 172, 254, 0.1);
  box-shadow: 0 8px 25px rgba(79, 172, 254, 0.05);
}

.bill-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 20px;
  padding-bottom: 15px;
  border-bottom: 2px solid rgba(79, 172, 254, 0.1);
}

.bill-icon {
  font-size: 1.5rem;
  color: #4facfe;
}

.bill-title {
  font-size: 1.2rem;
  font-weight: 600;
  color: #2c3e50;
}

.detail-grid {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.detail-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 15px;
  background: white;
  border-radius: 10px;
  border: 1px solid rgba(79, 172, 254, 0.1);
  transition: all 0.3s ease;
}

.detail-item:hover {
  border-color: #4facfe;
  box-shadow: 0 4px 15px rgba(79, 172, 254, 0.1);
  transform: translateY(-2px);
}

.detail-item.highlight {
  background: linear-gradient(135deg, #e3f2fd 0%, #bbdefb 100%);
  border-color: #4facfe;
}

.detail-item.total {
  background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
  color: white;
  font-weight: 700;
  font-size: 1.1rem;
  margin-top: 10px;
  box-shadow: 0 8px 25px rgba(79, 172, 254, 0.3);
}

.label {
  font-weight: 500;
  color: #616161;
  display: flex;
  align-items: center;
  gap: 5px;
}

.label-icon {
  font-size: 1rem;
}

.value {
  font-weight: 600;
  color: #2c3e50;
}

.detail-item.total .label,
.detail-item.total .value {
  color: white;
}

.payment-success {
  background: linear-gradient(135deg, #e8f5e9 0%, #c8e6c9 100%);
  border-radius: 15px;
  padding: 30px;
  margin-bottom: 25px;
  text-align: center;
  border: 1px solid rgba(76, 175, 80, 0.2);
  box-shadow: 0 8px 25px rgba(76, 175, 80, 0.1);
}

.success-icon {
  margin: 0 auto 20px;
  width: 80px;
  height: 80px;
  background: linear-gradient(135deg, #4CAF50 0%, #66BB6A 100%);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8px 25px rgba(76, 175, 80, 0.3);
  animation: successPulse 2s infinite;
}

@keyframes successPulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.05); }
}

.success-checkmark {
  color: white;
  font-size: 2.5rem;
  font-weight: bold;
}

.payment-success h4 {
  color: #2E7D32;
  margin: 15px 0 10px;
  font-size: 1.5rem;
  font-weight: 600;
}

.payment-success p {
  color: #388E3C;
  margin: 8px 0;
  font-size: 1rem;
}

.total-paid {
  margin-top: 20px;
  padding: 15px;
  background: white;
  border-radius: 10px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border: 1px solid rgba(76, 175, 80, 0.2);
}

.paid-label {
  font-size: 1rem;
  color: #616161;
  font-weight: 500;
}

.paid-amount {
  font-weight: 700;
  color: #2E7D32;
  font-size: 1.3rem;
}

.primary-button, .return-button {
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
}

.primary-button {
  background: linear-gradient(135deg, #4CAF50 0%, #66BB6A 100%);
  color: white;
}

.primary-button::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
  transition: left 0.5s ease;
}

.primary-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 10px 30px rgba(76, 175, 80, 0.4);
}

.primary-button:hover::before {
  left: 100%;
}

.primary-button:disabled {
  background: linear-gradient(135deg, #bdc3c7 0%, #95a5a6 100%);
  cursor: not-allowed;
  transform: none;
  box-shadow: none;
}

.return-button {
  background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
  color: white;
}

.return-button::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
  transition: left 0.5s ease;
}

.return-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 10px 30px rgba(79, 172, 254, 0.4);
}

.return-button:hover::before {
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
  .payment-container {
    padding: 15px;
  }
  
  .content-section {
    padding: 25px 20px;
  }
  
  .bill-details {
    padding: 20px;
  }
  
  .detail-item {
    padding: 10px 12px;
    flex-direction: column;
    align-items: flex-start;
    gap: 5px;
  }
  
  .value {
    align-self: flex-end;
  }
  
  .header-section {
    padding: 25px 20px 35px;
  }
  
  .total-paid {
    flex-direction: column;
    gap: 8px;
    text-align: center;
  }
}
</style>