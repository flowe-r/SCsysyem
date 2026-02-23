<template>
  <div class="bill-list-container">
    <div class="bill-list-card">
      <div class="header-section">
        <div class="title-icon">📊</div>
        <h3>电车充电账单信息</h3>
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
        <div class="filter-section">
          <div class="filter-card">
            <div class="filter-title">
              <span class="filter-icon">🔍</span>
              筛选选项
            </div>
            <div class="filter-options">
              <label class="checkbox-container">
                <input type="checkbox" v-model="showAllBills" class="custom-checkbox" />
                <span class="checkbox-label">显示所有账单</span>
              </label>
              
              <div v-if="!showAllBills" class="date-picker">
                <label class="date-label">
                  <span class="label-icon">📅</span>
                  选择日期
                </label>
                <input type="date" v-model="selectedDate" class="date-input" />
              </div>
            </div>
          </div>
        </div>
        
        <div v-if="isLoading" class="loading-card">
          <div class="spinner-large"></div>
          <span>加载账单中...</span>
        </div>
        
        <div v-else-if="bills.length === 0" class="no-data-card">
          <div class="no-data-icon">📋</div>
          <span>没有查到账单信息</span>
        </div>
        
        <div v-else class="bills-grid">
          <div v-for="bill in bills" :key="bill.bill_id" class="bill-card">
            <div class="bill-header">
              <div class="bill-id">
                <span class="bill-icon">🧾</span>
                账单ID: {{ bill.bill_id }}
              </div>
              <div class="bill-status" :class="{ paid: bill.pay_state === 1 }">
                {{ bill.pay_state === 1 ? '已支付' : '未支付' }}
              </div>
            </div>
            <div class="bill-content">
              <div class="bill-info-grid">
                <div class="info-item">
                  <div class="info-label">
                    <span class="info-icon">🚗</span>
                    车牌号
                  </div>
                  <div class="info-value">{{ bill.car_id }}</div>
                </div>
                <div class="info-item">
                  <div class="info-label">
                    <span class="info-icon">📅</span>
                    账单日期
                  </div>
                  <div class="info-value">{{ bill.bill_date }}</div>
                </div>
                <div class="info-item">
                  <div class="info-label">
                    <span class="info-icon">⏰</span>
                    开始时间
                  </div>
                  <div class="info-value">{{ bill.start_time }}</div>
                </div>
                <div class="info-item">
                  <div class="info-label">
                    <span class="info-icon">⏰</span>
                    结束时间
                  </div>
                  <div class="info-value">{{ bill.end_time }}</div>
                </div>
                <div class="info-item total-fee">
                  <div class="info-label">
                    <span class="info-icon">💰</span>
                    总费用
                  </div>
                  <div class="info-value">{{ bill.total_fee.toFixed(2) }} 元</div>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <div v-if="bills.length > 0" class="bill-detail-section">
          <div class="detail-header">
            <div class="detail-title">
              <span class="detail-icon">📋</span>
              账单详情
            </div>
          </div>
          
          <div class="select-card">
            <label class="select-label">选择账单ID:</label>
            <select v-model="selectedBillId" class="bill-select">
              <option v-for="bill in bills" :key="bill.bill_id" :value="bill.bill_id">
                {{ bill.bill_id }}
              </option>
            </select>
          </div>
          
          <div v-if="isLoadingDetails" class="loading-card">
            <div class="spinner-large"></div>
            <span>加载账单详情中...</span>
          </div>
          
          <div v-else-if="billDetails" class="bill-details-card">
            <div class="details-grid">
              <div class="detail-item">
                <div class="detail-label">账单流水号</div>
                <div class="detail-value">{{ billDetails.bill_id }}</div>
              </div>
              
              <div class="detail-item">
                <div class="detail-label">车牌号</div>
                <div class="detail-value">{{ billDetails.car_id }}</div>
              </div>
              
              <div class="detail-item">
                <div class="detail-label">账单日期</div>
                <div class="detail-value">{{ billDetails.bill_date }}</div>
              </div>
              
              <div class="detail-item">
                <div class="detail-label">充电起始时间</div>
                <div class="detail-value">{{ billDetails.start_time }}</div>
              </div>
              
              <div class="detail-item">
                <div class="detail-label">充电结束时间</div>
                <div class="detail-value">{{ billDetails.end_time }}</div>
              </div>
              
              <div class="detail-item highlight">
                <div class="detail-label">
                  <span class="label-icon">🔋</span>
                  充电量
                </div>
                <div class="detail-value">{{ billDetails.charge_amount.toFixed(2) }} 度</div>
              </div>
              
              <div class="detail-item">
                <div class="detail-label">充电总时长</div>
                <div class="detail-value">{{ formatDuration(billDetails.charge_duration) }}</div>
              </div>
              
              <div class="detail-item">
                <div class="detail-label">充电费用</div>
                <div class="detail-value">{{ billDetails.total_charge_fee.toFixed(2) }} 元</div>
              </div>
              
              <div class="detail-item">
                <div class="detail-label">服务费用</div>
                <div class="detail-value">{{ billDetails.total_service_fee.toFixed(2) }} 元</div>
              </div>
              
              <div class="detail-item total">
                <div class="detail-label">总费用</div>
                <div class="detail-value">{{ billDetails.total_fee.toFixed(2) }} 元</div>
              </div>
              
              <div class="detail-item">
                <div class="detail-label">支付状态</div>
                <div class="detail-value" :class="{ paid: billDetails.pay_state === 1 }">
                  {{ billDetails.pay_state === 1 ? '已支付' : '未支付' }}
                </div>
              </div>
            </div>
            
            <button 
              v-if="billDetails.pay_state === 0" 
              @click="payBill(billDetails.bill_id)" 
              class="pay-button"
            >
              <span class="button-content">
                <span class="button-icon">💳</span>
                立即支付
              </span>
            </button>
          </div>
          
          <div v-else class="no-data-card">
            <div class="no-data-icon">📋</div>
            <span>没有找到账单详情信息</span>
          </div>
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
  name: 'BillListPage',
  mixins: [navigationUtils],
  data() {
    return {
      bills: [],
      showAllBills: true,
      selectedDate: new Date().toISOString().slice(0, 10),
      selectedBillId: '',
      billDetails: null,
      errorMessage: '',
      successMessage: '',
      isLoading: false,
      isLoadingDetails: false,
      currentTime: ''
    }
  },
  created() {
    console.log('BillListPage页面已创建');
    
    // 检查用户是否已登录
    if (!this.checkUserLogin()) {
      return;
    }
    
    // 获取账单列表
    this.getBills();
    
    // 开始定时更新时间
    this.updateTime();
  },
  mounted() {
    // 设置定时更新
    this.updateInterval = setInterval(this.updateTime, 10000);
  },
  beforeUnmount() {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
    }
  },
  watch: {
    showAllBills() {
      this.getBills();
    },
    selectedDate() {
      if (!this.showAllBills) {
        this.getBills();
      }
    },
    selectedBillId() {
      this.getBillDetails();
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
    
    async getBills() {
      this.isLoading = true;
      this.errorMessage = '';
      
      try {
        // 获取用户信息
        const { token, carId } = this.getUserInfo();
        
        if (!carId || !token) {
          console.log('缺少car_id或token，无法查询账单');
          this.isLoading = false;
          return;
        }
        
        const data = {
          car_id: carId,
          bill_date: this.showAllBills ? null : this.selectedDate
        };
        
        console.log('查询账单，参数:', data);
        const response = await api.post('/user/getTotalBill', data, token);
        
        console.log('账单查询响应:', response);
        
        if (response.code === 1 && response.data && response.data.bill_list) {
          this.bills = response.data.bill_list;
          
          if (this.bills.length > 0) {
            this.selectedBillId = this.bills[0].bill_id;
          } else {
            this.billDetails = null;
          }
        } else {
          this.bills = [];
          this.billDetails = null;
          this.errorMessage = response.message || '获取账单失败';
        }
      } catch (error) {
        console.error('获取账单列表失败:', error);
        this.errorMessage = '获取账单列表失败，请稍后重试';
      } finally {
        this.isLoading = false;
      }
    },
    
    async getBillDetails() {
      if (!this.selectedBillId) {
        this.billDetails = null;
        return;
      }
      
      this.isLoadingDetails = true;
      this.errorMessage = '';
      
      try {
        // 获取用户信息
        const { token } = this.getUserInfo();
        
        if (!token) {
          console.log('缺少token，无法查询账单详情');
          this.isLoadingDetails = false;
          return;
        }
        
        console.log('查询账单详情，bill_id:', this.selectedBillId);
        const response = await api.post('/user/getDetailBill', { bill_id: this.selectedBillId }, token);
        
        console.log('账单详情响应:', response);
        
        if (response.code === 1 && response.data) {
          this.billDetails = response.data;
        } else {
          this.billDetails = null;
          this.errorMessage = response.message || '获取账单详情失败';
        }
      } catch (error) {
        console.error('获取账单详情失败:', error);
        this.errorMessage = '获取账单详情失败，请稍后重试';
      } finally {
        this.isLoadingDetails = false;
      }
    },
    
    async payBill(billId) {
      this.errorMessage = '';
      this.successMessage = '正在处理支付...';
      
      try {
        // 获取用户信息
        const { token } = this.getUserInfo();
        
        if (!token) {
          this.errorMessage = '用户信息不完整，请重新登录';
          this.successMessage = '';
          setTimeout(() => {
            this.redirectToLogin();
          }, 2000);
          return;
        }
        
        console.log('发送支付请求，bill_id:', billId);
        const response = await api.post('/user/getPayBill', { bill_id: billId }, token);
        
        console.log('支付响应:', response);
        
        if (response.code === 1) {
          this.successMessage = '支付成功';
          
          // 重新获取账单和详情
          setTimeout(() => {
            this.getBills();
            this.successMessage = '';
          }, 2000);
        } else {
          this.errorMessage = response.message || '支付失败';
          this.successMessage = '';
        }
      } catch (error) {
        console.error('支付失败:', error);
        this.errorMessage = '支付失败，请稍后重试';
        this.successMessage = '';
      }
    },
    
    formatDuration(hours) {
      const hour = Math.floor(hours/3600);
      const minute = Math.floor((hours % 3600) / 60);
      const second = Math.floor(hours % 60);
      return `${hour}时${minute}分${second}秒`;
    }
  }
}
</script>

<style scoped>
.bill-list-container {
  min-height: 100vh;
  background: linear-gradient(135deg, #f0f4ff 0%, #e8eaf6 100%);
  padding: 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  gap: 20px;
}

.bill-list-card {
  max-width: 900px;
  width: 100%;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
  border-radius: 20px;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
  overflow: hidden;
  transition: transform 0.3s ease;
}

.bill-list-card:hover {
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

.filter-section {
  margin-bottom: 30px;
}

.filter-card {
  background: linear-gradient(135deg, #f8f9ff 0%, #f0f4ff 100%);
  border-radius: 15px;
  padding: 20px;
  border: 1px solid rgba(79, 172, 254, 0.1);
  box-shadow: 0 8px 25px rgba(79, 172, 254, 0.05);
}

.filter-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 1.1rem;
  font-weight: 600;
  color: #2c3e50;
  margin-bottom: 15px;
}

.filter-icon {
  font-size: 1.2rem;
  color: #4facfe;
}

.filter-options {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
  align-items: center;
}

.checkbox-container {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}

.custom-checkbox {
  width: 18px;
  height: 18px;
  accent-color: #4facfe;
}

.checkbox-label {
  font-weight: 500;
  color: #2c3e50;
}

.date-picker {
  display: flex;
  align-items: center;
  gap: 10px;
}

.date-label {
  display: flex;
  align-items: center;
  gap: 5px;
  font-weight: 500;
  color: #2c3e50;
}

.label-icon {
  font-size: 1rem;
  color: #4facfe;
}

.date-input {
  padding: 8px 12px;
  border: 2px solid rgba(79, 172, 254, 0.2);
  border-radius: 8px;
  background: white;
  font-size: 0.9rem;
  transition: all 0.3s ease;
}

.date-input:focus {
  border-color: #4facfe;
  outline: none;
  box-shadow: 0 0 0 3px rgba(79, 172, 254, 0.1);
}

.loading-card, .no-data-card {
  background: linear-gradient(135deg, #f8f9ff 0%, #f0f4ff 100%);
  border-radius: 15px;
  padding: 30px;
  text-align: center;
  border: 1px solid rgba(79, 172, 254, 0.1);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 15px;
  font-weight: 500;
  color: #2c3e50;
}

.spinner-large {
  width: 40px;
  height: 40px;
  border: 4px solid rgba(79, 172, 254, 0.2);
  border-top: 4px solid #4facfe;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.no-data-icon {
  font-size: 3rem;
  color: #4facfe;
}

.bills-grid {
  display: grid;
  gap: 20px;
  margin-bottom: 30px;
}

.bill-card {
  background: white;
  border-radius: 15px;
  border: 1px solid rgba(79, 172, 254, 0.1);
  overflow: hidden;
  transition: all 0.3s ease;
  box-shadow: 0 8px 25px rgba(79, 172, 254, 0.05);
}

.bill-card:hover {
  border-color: #4facfe;
  transform: translateY(-2px);
  box-shadow: 0 12px 35px rgba(79, 172, 254, 0.15);
}

.bill-header {
  background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
  padding: 15px 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: white;
}

.bill-id {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  font-size: 1.1rem;
}

.bill-icon {
  font-size: 1.2rem;
}

.bill-status {
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 0.85rem;
  font-weight: 600;
  background: rgba(255, 255, 255, 0.2);
}

.bill-status.paid {
  background: rgba(76, 175, 80, 0.9);
}

.bill-content {
  padding: 20px;
}

.bill-info-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 15px;
}

.info-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 15px;
  background: linear-gradient(135deg, #f8f9ff 0%, #f0f4ff 100%);
  border-radius: 10px;
  border: 1px solid rgba(79, 172, 254, 0.1);
  transition: all 0.3s ease;
}

.info-item:hover {
  border-color: #4facfe;
  transform: translateY(-1px);
}

.info-item.total-fee {
  background: linear-gradient(135deg, #f8f9ff 0%, #f0f4ff 100%);
  color: white;
  font-weight: 600;
}

.info-label {
  display: flex;
  align-items: center;
  gap: 5px;
  font-weight: 500;
  color: #616161;
}

.info-item.total-fee .info-label {
  color: black;
}

.info-icon {
  font-size: 1rem;
}

.info-value {
  font-weight: 600;
  color: #2c3e50;
}

.info-item.total-fee .info-value {
  color: black;
}

.bill-detail-section {
  border-top: 2px solid rgba(79, 172, 254, 0.1);
  padding-top: 30px;
}

.detail-header {
  margin-bottom: 20px;
}

.detail-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 1.3rem;
  font-weight: 600;
  color: #2c3e50;
}

.detail-icon {
  font-size: 1.4rem;
  color: #4facfe;
}

.select-card {
  background: linear-gradient(135deg, #f8f9ff 0%, #f0f4ff 100%);
  border-radius: 15px;
  padding: 20px;
  margin-bottom: 20px;
  border: 1px solid rgba(79, 172, 254, 0.1);
}

.select-label {
  display: block;
  font-weight: 600;
  color: #2c3e50;
  margin-bottom: 10px;
}

.bill-select {
  width: 100%;
  padding: 12px 15px;
  border: 2px solid rgba(79, 172, 254, 0.2);
  border-radius: 10px;
  background: white;
  font-size: 1rem;
  transition: all 0.3s ease;
}

.bill-select:focus {
  border-color: #4facfe;
  outline: none;
  box-shadow: 0 0 0 3px rgba(79, 172, 254, 0.1);
}

.bill-details-card {
  background: linear-gradient(135deg, #f8f9ff 0%, #f0f4ff 100%);
  border-radius: 15px;
  padding: 25px;
  border: 1px solid rgba(79, 172, 254, 0.1);
  box-shadow: 0 8px 25px rgba(79, 172, 254, 0.05);
}

.details-grid {
  display: flex;
  flex-direction: column;
  gap: 15px;
  margin-bottom: 25px;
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
  box-shadow: 0 8px 25px rgba(79, 172, 254, 0.3);
}

.detail-label {
  font-weight: 500;
  color: #616161;
  display: flex;
  align-items: center;
  gap: 5px;
}

.detail-item.total .detail-label {
  color: white;
}

.detail-value {
  font-weight: 600;
  color: #2c3e50;
}

.detail-item.total .detail-value {
  color: white;
}

.detail-value.paid {
  color: #4CAF50;
  font-weight: 600;
}

.pay-button {
  width: 100%;
  padding: 18px;
  background: linear-gradient(135deg, #4CAF50 0%, #66BB6A 100%);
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

.pay-button::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
  transition: left 0.5s ease;
}

.pay-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 10px 30px rgba(76, 175, 80, 0.4);
}

.pay-button:hover::before {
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
  .bill-list-container {
    padding: 15px;
  }
  
  .content-section {
    padding: 25px 20px;
  }
  
  .filter-options {
    flex-direction: column;
    align-items: flex-start;
    gap: 15px;
  }
  
  .bill-info-grid {
    grid-template-columns: 1fr;
  }
  
  .info-item,
  .detail-item {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
  
  .info-value,
  .detail-value {
    align-self: flex-end;
  }
  
  .header-section {
    padding: 25px 20px 35px;
  }
  
  .bill-header {
    flex-direction: column;
    gap: 10px;
    text-align: center;
  }
  
  .bills-grid {
    gap: 15px;
  }
  
  .detail-title {
    font-size: 1.1rem;
  }
}
</style>