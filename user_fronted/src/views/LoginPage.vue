<template>
  <div class="login-container">
    <h2>智能充电桩充电系统 🎈</h2>
    <div class="divider"></div>
    <h3>用户登录</h3>
    
    <div v-if="errorMessage" class="error-message">{{ errorMessage }}</div>
    <div v-if="successMessage" class="success-message">{{ successMessage }}</div>
    
    <div class="form-group">
      <label>手机号</label>
      <input type="text" v-model="phone" placeholder="请输入手机号" />
    </div>
    
    <div class="form-group">
      <label>密码</label>
      <input type="password" v-model="password" placeholder="请输入密码" />
    </div>
    
    <div class="button-group">
      <button @click="login" :disabled="isLoading" class="primary-button">
        {{ isLoading ? '登录中...' : '登录' }}
      </button>
      <button @click="goToRegister" :disabled="isLoading" class="secondary-button">注册</button>
    </div>
    
    <div class="time-display">
      当前时间：{{ currentTime }}
    </div>
  </div>
</template>

<script>
import api from '@/services/api';

export default {
  name: 'LoginPage',
  data() {
    return {
      phone: '',
      password: '',
      errorMessage: '',
      successMessage: '',
      currentTime: '',
      isLoading: false,
      getTimeInterval: null
    }
  },
  mounted() {
    this.getTimeInterval = setInterval(this.updateTime, 2000);
    console.log('LoginPage mounted');
  },
  beforeUnmount() {
    if (this.getTimeInterval) {
      clearInterval(this.getTimeInterval);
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
    
    validatePhone() {
      if (!this.phone) {
        this.errorMessage = '手机号不能为空';
        return false;
      }
      if (this.phone.length !== 11 || !/^\d+$/.test(this.phone)) {
        this.errorMessage = '手机号格式不正确';
        return false;
      }
      return true;
    },
    
    async login() {
      if (this.isLoading) return;
      
      if (!this.validatePhone()) return;
      if (!this.password) {
        this.errorMessage = '密码不能为空';
        return;
      }
      
      this.isLoading = true;
      this.errorMessage = '';
      this.successMessage = '正在登录...';
      
      try {
        console.log('尝试登录:', this.phone);
        
        const response = await api.post('/user/login', {
          user_name: this.phone,
          password: this.password
        });
        
        console.log('登录响应:', response);
        
        if (response.code === 1) {
          this.successMessage = '登录成功，正在跳转...';
          
          // 保存用户信息到store - 使用命名空间
          this.$store.commit('user/setUser', {
            username: this.phone,
            token: response.data.token,
            car: response.data.car_id,
            capacity: response.data.car_capacity
          });
          
          // 同时在根状态中也保存一份，以确保所有页面可以访问
          this.$store.commit('setUser', {
            username: this.phone,
            token: response.data.token,
            car: response.data.car_id,
            capacity: response.data.car_capacity
          });
          
          console.log('用户信息已保存，准备跳转...');
          
          // 使用定时器确保状态更新后再跳转
          setTimeout(() => {
            this.$router.push('/request').catch(err => {
              console.log('路由跳转失败，使用location.href', err);
              window.location.href = '/#/request';
            });
          }, 500);
        } else {
          this.errorMessage = response.message || '登录失败';
          this.successMessage = '';
        }
      } catch (error) {
        this.errorMessage = '登录失败，请稍后再试';
        this.successMessage = '';
        console.error('登录失败:', error);
      } finally {
        this.isLoading = false;
      }
    },
    
    goToRegister() {
      this.$router.push('/register').catch(err => {
        console.log('路由跳转失败，使用location.href', err);
        window.location.href = '/#/register';
      });
    }
  }
}
</script>

<style scoped>
.login-container {
  max-width: 500px;
  margin: 0 auto;
  padding: 20px;
}

.divider {
  border-bottom: 1px solid #e0e0e0;
  margin: 20px 0;
}

.form-group {
  margin-bottom: 15px;
}

.form-group label {
  display: block;
  margin-bottom: 5px;
  font-weight: 500;
}

.form-group input {
  width: 100%;
  padding: 10px;
  border: 1px solid #ddd;
  border-radius: 4px;
}

.button-group {
  display: flex;
  gap: 10px;
  margin-top: 20px;
}

.primary-button, .secondary-button {
  flex: 1;
  padding: 10px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.primary-button {
  background-color: #4CAF50;
  color: white;
}

.primary-button:disabled {
  background-color: #a5d6a7;
  cursor: not-allowed;
}

.secondary-button {
  background-color: #f5f5f5;
  border: 1px solid #ddd;
}

.secondary-button:disabled {
  background-color: #f5f5f5;
  border: 1px solid #eeeeee;
  color: #bbbbbb;
  cursor: not-allowed;
}

.error-message {
  color: #f44336;
  padding: 10px;
  margin-bottom: 15px;
  background-color: #ffebee;
  border-radius: 4px;
}

.success-message {
  color: #388e3c;
  padding: 10px;
  margin-bottom: 15px;
  background-color: #e8f5e9;
  border-radius: 4px;
}

.time-display {
  margin-top: 20px;
  color: #757575;
  font-size: 0.9em;
  text-align: right;
}
</style>