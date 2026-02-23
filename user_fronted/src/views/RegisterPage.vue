
// 修复RegisterPage.vue
<template>
  <div class="register-container">
    <h2>智能充电桩充电系统 🎈</h2>
    <div class="divider"></div>
    <h3>用户注册</h3>
    
    <div v-if="errorMessage" class="error-message">{{ errorMessage }}</div>
    <div v-if="successMessage" class="success-message">{{ successMessage }}</div>
    
    <form @submit.prevent="register">
      <div class="form-group">
        <label>手机号</label>
        <input type="text" v-model="phone" placeholder="请输入手机号" />
      </div>
      
      <div class="form-group">
        <label>密码</label>
        <input type="password" v-model="password" placeholder="请输入密码" />
      </div>
      
      <div class="form-group">
        <label>车牌号</label>
        <input type="text" v-model="car" placeholder="请输入车牌号" />
      </div>
      
      <div class="form-group">
        <label>电车电池总容量 (度): {{ capacity }}</label>
        <input type="range" v-model.number="capacity" min="15.0" max="150.0" step="0.1" />
      </div>
      
      <div class="button-group">
        <button type="button" @click="goToLogin" :disabled="isSubmitting" class="secondary-button">登录</button>
        <button type="submit" :disabled="isSubmitting" class="primary-button">
          {{ isSubmitting ? '注册中...' : '注册' }}
        </button>
      </div>
    </form>
    
    <div class="time-display">
      当前时间：{{ currentTime }}
    </div>
  </div>
</template>

<script>
import api from '@/services/api';
import navigationUtils from '@/utils/navigation-utils';

export default {
  name: 'RegisterPage',
  mixins: [navigationUtils],
  data() {
    return {
      phone: '',
      password: '',
      car: '',
      capacity: 45.0,
      errorMessage: '',
      successMessage: '',
      currentTime: '',
      isSubmitting: false
    }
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
    
    validateForm() {
      if (!this.phone) {
        this.errorMessage = '手机号不能为空';
        return false;
      }
      if (this.phone.length !== 11 || !/^\d+$/.test(this.phone)) {
        this.errorMessage = '手机号格式不正确';
        return false;
      }
      if (!this.password) {
        this.errorMessage = '密码不能为空';
        return false;
      }
      if (!this.car) {
        this.errorMessage = '车牌号不能为空';
        return false;
      }
      if (this.capacity < 15.0) {
        this.errorMessage = '电车电池容量不能小于15.0度';
        return false;
      }
      return true;
    },
    
    async register() {
      // 防止重复提交
      if (this.isSubmitting) {
        return;
      }
      
      if (!this.validateForm()) return;
      
      this.isSubmitting = true;
      this.errorMessage = '';
      this.successMessage = '正在注册...';
      
      try {
        const response = await api.post('/user/register', {
          user_name: this.phone,
          password: this.password,
          car_id: this.car,
          car_capacity: this.capacity
        });
        
        if (response.code === 1) {
          this.successMessage = '注册成功，正在跳转...';
          
          // 保存用户信息到store - 分别保存到两个位置
          // 1. 保存到根状态
          this.$store.commit('setUser', {
            username: this.phone,
            token: response.data.token,
            car: this.car,
            capacity: this.capacity
          });
          
          // 2. 保存到user模块（如果存在）
          if (this.$store.state.user) {
            this.$store.commit('user/setUser', {
              username: this.phone,
              token: response.data.token,
              car: this.car,
              capacity: this.capacity
            });
          }
          
          // 设置延时，确保状态已更新
          setTimeout(() => {
            // 使用统一的页面跳转方法
            this.redirectToPage('/request');
          }, 1000);
        } else {
          this.errorMessage = response.message || '注册失败';
          this.successMessage = '';
        }
      } catch (error) {
        this.errorMessage = '注册失败，请稍后再试';
        this.successMessage = '';
        console.error('注册失败:', error);
      } finally {
        this.isSubmitting = false;
      }
    },
    
    goToLogin() {
      // 使用统一的页面跳转方法
      this.redirectToPage('/login');
    }
  }
}
</script>

<style scoped>
.register-container {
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